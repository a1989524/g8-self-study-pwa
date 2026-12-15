import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST_DIR = join(process.cwd(), 'dist');
const EXCLUDED_FILES = new Set(['sw.js', '_redirects', '_headers']);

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
      out.push({ rel, full });
    }
  }
  return out;
}

const files = walk(DIST_DIR).sort((a, b) => a.rel.localeCompare(b.rel));
const hash = createHash('sha256');
for (const f of files) {
  hash.update(f.rel);
  hash.update(readFileSync(f.full));
}
const cacheVersion = `g8-selfstudy-${hash.digest('hex').slice(0, 10)}`;

const isCoreShellAsset = (rel) =>
  rel === './index.html' ||
  rel === './manifest.webmanifest' ||
  (rel.startsWith('./assets/') && /\.(js|css)$/.test(rel));

const corePrecacheUrls = ['./', ...files.map((f) => f.rel).filter(isCoreShellAsset)];
const backgroundPrecacheUrls = files.map((f) => f.rel).filter((rel) => !isCoreShellAsset(rel));

const swSource = `/* Auto-generated resilient two-stage offline-first Service Worker */
const CACHE_NAME = '${cacheVersion}';
const CORE_PRECACHE_URLS = ${JSON.stringify(corePrecacheUrls, null, 2)};
const BACKGROUND_PRECACHE_URLS = ${JSON.stringify(backgroundPrecacheUrls, null, 2)};
const NAV_TIMEOUT_MS = 3500;
const WARM_BATCH_SIZE = 6;

let warmRunning = false;

async function warmBackgroundAssets() {
  if (warmRunning) return;
  warmRunning = true;
  try {
    const cache = await caches.open(CACHE_NAME);
    for (let i = 0; i < BACKGROUND_PRECACHE_URLS.length; i += WARM_BATCH_SIZE) {
      const batch = BACKGROUND_PRECACHE_URLS.slice(i, i + WARM_BATCH_SIZE);
      await Promise.all(
        batch.map(async (url) => {
          try {
            const existing = await cache.match(url);
            if (existing) return;
            const res = await fetch(url);
            if (res && res.status === 200 && res.type === 'basic') {
              await cache.put(url, res);
            }
          } catch (err) {
            return err;
          }
        })
      );
    }
  } catch (err) {
    return err;
  } finally {
    warmRunning = false;
  }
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
      .open(CACHE_NAME)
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
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
  // Kick off background asset warmup without delaying first paint or fetch handling
  warmBackgroundAssets();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'WARM_CACHE') {
    event.waitUntil(warmBackgroundAssets());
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
    // Network-First for HTML navigation: 1 refresh always gets newest deploy; instant offline fallback
    event.respondWith(
      fetchWithTimeout(new Request(event.request.url, { cache: 'no-cache' }), NAV_TIMEOUT_MS)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copyForReq = res.clone();
            const copyForIndex = res.clone();
            caches.open(CACHE_NAME).then((c) => {
              c.put(event.request, copyForReq);
              c.put('./index.html', copyForIndex);
            });
          }
          return res;
        })
        .catch(() =>
          caches
            .match(event.request)
            .then((hit) => hit || caches.match('./index.html') || caches.match('./'))
            .then(
              (fallback) =>
                fallback || new Response('Offline page unavailable', { status: 503, statusText: 'Offline' })
            )
        )
    );
    return;
  }

  // Cache-First with write-through caching for static images, fonts, and content-hashed JS/CSS
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
          }
          return res;
        })
        .catch(() => new Response('Offline asset unavailable', { status: 503, statusText: 'Offline' }));
    })
  );
});
`;

writeFileSync(join(DIST_DIR, 'sw.js'), swSource, 'utf-8');
console.log(
  `SW_GENERATED: ${cacheVersion} core=${corePrecacheUrls.length} background=${backgroundPrecacheUrls.length} total=${corePrecacheUrls.length + backgroundPrecacheUrls.length} assets.`
);
