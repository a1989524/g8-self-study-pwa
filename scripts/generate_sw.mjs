import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST_DIR = join(process.cwd(), 'dist');
const EXCLUDED_FILES = new Set(['sw.js', '_redirects', '_headers']);
const MEDIA_CACHE_NAME = 'g8-media-v2';

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || EXCLUDED_FILES.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...walk(full));
    } else {
      const rel = './' + relative(DIST_DIR, full).replace(/\\/g, '/');
      out.push({ rel, full, size: st.size });
    }
  }
  return out;
}

function normalizeLocalRel(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || /^(?:https?:)?\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return null;
  }
  const clean = trimmed.split('#')[0].split('?')[0];
  if (!clean) return null;
  if (clean.startsWith('./')) return clean;
  if (clean.startsWith('/')) return '.' + clean;
  return './' + clean;
}

/**
 * Parse dist/index.html to collect every boot-critical local script, modulepreload, and
 * stylesheet asset so offline cold-start / SW upgrade hits 100% of static entry chunks in SHELL_CACHE.
 */
function extractHtmlCoreAssets(html) {
  const urls = new Set();

  const scriptTagRe = /<script\b[^>]*>/gi;
  for (const match of html.matchAll(scriptTagRe)) {
    const tag = match[0];
    const srcMatch = /\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(tag);
    const rawSrc = srcMatch?.[1] ?? srcMatch?.[2];
    const rel = normalizeLocalRel(rawSrc);
    if (rel) urls.add(rel);
  }

  const linkTagRe = /<link\b[^>]*>/gi;
  for (const match of html.matchAll(linkTagRe)) {
    const tag = match[0];
    const relMatch = /\brel\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(tag);
    const hrefMatch = /\bhref\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(tag);
    const relTokens = (relMatch?.[1] ?? relMatch?.[2] ?? '')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (relTokens.includes('modulepreload') || relTokens.includes('stylesheet')) {
      const rawHref = hrefMatch?.[1] ?? hrefMatch?.[2];
      const rel = normalizeLocalRel(rawHref);
      if (rel) urls.add(rel);
    }
  }

  return urls;
}

const indexHtmlPath = join(DIST_DIR, 'index.html');
const htmlCoreAssetSet = extractHtmlCoreAssets(readFileSync(indexHtmlPath, 'utf-8'));

/**
 * Heavy media directories (fairytale maps, doll layers, 600-item shop art) MUST stay out of
 * install-time SHELL_CACHE and even skip eager activate warmup: they are cached on-demand
 * into persistent MEDIA_CACHE (g8-media-v1) on first fetch to keep iPadOS Safari fast and
 * well within offline storage quotas.
 */
const ON_DEMAND_MEDIA_DIR_RE = /^\.\/art\/(?:maps|dolls|shop|cabin-v6)\//i;
const NEVER_SHELL_MEDIA_RE =
  /^(?:\.\/art\/|\.\/math-figs\/)|^\.\/[^/]+\.(?:webp|png|jpe?g|avif|gif|ico)$/i;

const isOnDemandMediaAsset = (rel) => ON_DEMAND_MEDIA_DIR_RE.test(rel);

/**
 * Core app shell + all boot-critical scripts, modulepreload static chunks, and stylesheets
 * referenced by dist/index.html belong in the install-time SHELL_CACHE so offline cold-start
 * never hits 503 on static imports. Lazy views, deep subject chunks, KaTeX, fonts, and all
 * art/images (including public/art/maps/*, dolls/*, shop/* WebPs) live in MEDIA_CACHE.
 */
const isCoreShellAsset = (rel) => {
  if (NEVER_SHELL_MEDIA_RE.test(rel)) return false;
  return (
    rel === './index.html' ||
    rel === './manifest.webmanifest' ||
    htmlCoreAssetSet.has(rel) ||
    /^\.\/assets\/index-[^/]+\.(?:js|css)$/.test(rel) ||
    /^\.\/assets\/vendor-react-[^/]+\.js$/.test(rel)
  );
};

const files = walk(DIST_DIR).sort((a, b) => a.rel.localeCompare(b.rel));
const coreShellFiles = files.filter((f) => isCoreShellAsset(f.rel));
const nonShellFiles = files.filter((f) => !isCoreShellAsset(f.rel));
const onDemandMediaFiles = nonShellFiles.filter((f) => isOnDemandMediaAsset(f.rel));
const backgroundFiles = nonShellFiles.filter((f) => !isOnDemandMediaAsset(f.rel));

const shellHash = createHash('sha256');
for (const f of coreShellFiles) {
  shellHash.update(f.rel);
  shellHash.update(readFileSync(f.full));
}
const shellCacheName = `g8-shell-${shellHash.digest('hex').slice(0, 10)}`;

const corePrecacheUrls = ['./', ...coreShellFiles.map((f) => f.rel)];
const backgroundPrecacheUrls = backgroundFiles.map((f) => f.rel);
const onDemandMediaUrls = onDemandMediaFiles.map((f) => f.rel);
const validMediaUrls = nonShellFiles.map((f) => f.rel);

const swSource = `/* Auto-generated dual-bucket tiered offline-first Service Worker */
const SHELL_CACHE = '${shellCacheName}';
const MEDIA_CACHE = '${MEDIA_CACHE_NAME}';
const CORE_PRECACHE_URLS = ${JSON.stringify(corePrecacheUrls, null, 2)};
const VALID_MEDIA_URLS = ${JSON.stringify(validMediaUrls, null, 2)};
const BACKGROUND_PRECACHE_URLS = ${JSON.stringify(backgroundPrecacheUrls, null, 2)};
const ON_DEMAND_MEDIA_PREFIXES = ['./art/maps/', './art/dolls/', './art/shop/', './art/cabin-v6/'];
const NAV_TIMEOUT_MS = 3500;
const WARM_BATCH_SIZE = 6;

let warmRunning = false;
let cachedCoreUrlSet = null;

function getScopeBase() {
  return self.registration ? self.registration.scope : self.location.href;
}

function buildAbsoluteUrlSet(relUrls) {
  const base = getScopeBase();
  return new Set(relUrls.map((rel) => new URL(rel, base).href));
}

function getCoreUrlSet() {
  if (!cachedCoreUrlSet) {
    cachedCoreUrlSet = buildAbsoluteUrlSet(CORE_PRECACHE_URLS);
  }
  return cachedCoreUrlSet;
}

async function pruneObsoleteMediaEntries() {
  try {
    const validMediaSet = buildAbsoluteUrlSet(VALID_MEDIA_URLS);
    const mediaCache = await caches.open(MEDIA_CACHE);
    const existingRequests = await mediaCache.keys();
    await Promise.all(
      existingRequests
        .filter((req) => !validMediaSet.has(req.url))
        .map((req) => mediaCache.delete(req))
    );
  } catch (err) {
    return err;
  }
}

async function warmMediaUrls(urls) {
  if (!Array.isArray(urls) || urls.length === 0) return;
  try {
    const mediaCache = await caches.open(MEDIA_CACHE);
    for (let i = 0; i < urls.length; i += WARM_BATCH_SIZE) {
      const batch = urls.slice(i, i + WARM_BATCH_SIZE);
      await Promise.all(
        batch.map(async (url) => {
          if (typeof url !== 'string' || !url) return;
          try {
            const existing = await mediaCache.match(url);
            if (existing) return;
            const res = await fetch(url);
            if (res && res.status === 200 && res.type === 'basic') {
              await mediaCache.put(url, res);
            }
          } catch (err) {
            return err;
          }
        })
      );
    }
  } catch (err) {
    return err;
  }
}

async function warmBackgroundAssets() {
  if (warmRunning) return;
  warmRunning = true;
  try {
    await warmMediaUrls(BACKGROUND_PRECACHE_URLS);
  } finally {
    warmRunning = false;
  }
}

function isOnDemandMediaUrl(absUrl) {
  const base = getScopeBase();
  return ON_DEMAND_MEDIA_PREFIXES.some((prefix) => absUrl.startsWith(new URL(prefix, base).href));
}

async function matchFromActiveBuckets(request) {
  const shellCache = await caches.open(SHELL_CACHE);
  const shellHit = await shellCache.match(request);
  if (shellHit) return shellHit;
  const mediaCache = await caches.open(MEDIA_CACHE);
  const mediaHit = await mediaCache.match(request);
  if (mediaHit) return mediaHit;
  return null;
}

function fetchWithTimeout(request, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('network_timeout')), timeoutMs);
    fetch(request)
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.all(
          CORE_PRECACHE_URLS.map((url) =>
            fetch(new Request(url, { cache: 'no-cache' })).then((res) => {
              if (!res || !res.ok) throw new Error('core_fetch_failed:' + url);
              return cache.put(url, res);
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== SHELL_CACHE && k !== MEDIA_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => pruneObsoleteMediaEntries())
      .then(() => self.clients.claim())
  );
  // Kick off incremental background asset warmup into MEDIA_CACHE without delaying activation
  warmBackgroundAssets();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'WARM_CACHE') {
    event.waitUntil(warmBackgroundAssets());
  } else if (event.data && event.data.type === 'WARM_URLS' && Array.isArray(event.data.urls)) {
    event.waitUntil(warmMediaUrls(event.data.urls));
  } else if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  const isNavigation =
    event.request.mode === 'navigate' ||
    reqUrl.pathname.endsWith('/') ||
    reqUrl.pathname.endsWith('/index.html');

  if (isNavigation) {
    // Network-First for HTML navigation (3.5s timeout + no-cache); instant offline shell fallback
    event.respondWith(
      fetchWithTimeout(new Request(event.request.url, { cache: 'no-cache' }), NAV_TIMEOUT_MS)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copyForReq = res.clone();
            const copyForIndex = res.clone();
            event.waitUntil(
              caches
                .open(SHELL_CACHE)
                .then((c) => Promise.all([c.put(event.request, copyForReq), c.put('./index.html', copyForIndex)]))
                .catch((err) => err)
            );
          }
          return res;
        })
        .catch(() =>
          caches
            .open(SHELL_CACHE)
            .then((shellCache) =>
              shellCache
                .match(event.request)
                .then((h) => h || shellCache.match('./index.html'))
                .then((h) => h || shellCache.match('./'))
            )
            .then(
              (fallback) =>
                fallback || new Response('Offline page unavailable', { status: 503, statusText: 'Offline' })
            )
        )
    );
    return;
  }

  // Cache-First across SHELL_CACHE and persistent MEDIA_CACHE with on-demand write-through
  event.respondWith(
    matchFromActiveBuckets(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            const targetBucket =
              !isOnDemandMediaUrl(event.request.url) && getCoreUrlSet().has(event.request.url)
                ? SHELL_CACHE
                : MEDIA_CACHE;
            event.waitUntil(
              caches
                .open(targetBucket)
                .then((c) => c.put(event.request, copy))
                .catch((err) => err)
            );
          }
          return res;
        })
        .catch(() => new Response('Offline asset unavailable', { status: 503, statusText: 'Offline' }));
    })
  );
});
`;

writeFileSync(join(DIST_DIR, 'sw.js'), swSource, 'utf-8');
const coreKb = (coreShellFiles.reduce((sum, f) => sum + f.size, 0) / 1024).toFixed(1);
const warmKb = (backgroundFiles.reduce((sum, f) => sum + f.size, 0) / 1024).toFixed(1);
const onDemandKb = (onDemandMediaFiles.reduce((sum, f) => sum + f.size, 0) / 1024).toFixed(1);
console.log(
  `SW_GENERATED: ${shellCacheName} core=${corePrecacheUrls.length} background=${backgroundPrecacheUrls.length} onDemand=${onDemandMediaUrls.length} total=${corePrecacheUrls.length + validMediaUrls.length} assets.`
);
console.log(
  `SW_BUCKETS: shell=${coreKb} KB (${shellCacheName}), persistent=${MEDIA_CACHE_NAME} (warm=${warmKb} KB, onDemand=${onDemandKb} KB)`
);
