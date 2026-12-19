import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';

const ROOT = process.cwd();
const SCAN_DIRS = ['dist', 'src', 'scripts'];
const TEXT_EXTS = new Set([
  '.html',
  '.js',
  '.mjs',
  '.ts',
  '.tsx',
  '.css',
  '.json',
  '.webmanifest',
  '.svg',
  '.txt',
  '.py',
]);

/**
 * One-way publish gate (zero plaintext PII inside the script itself!):
 * - Scans BOTH built `dist/` AND publishable `src/` + `scripts/`.
 * - Generic structural leak rules (Windows drive paths, file:///, CN phone numbers, math solutions).
 * - Opaque SHA-256 digests for specific private CJK 5-grams and decimal score tokens.
 * - Optional comma-separated EXTRA_PII_DENYLIST env var for custom local checks.
 */
const FORBIDDEN_PATTERNS = [
  { label: 'local_windows_path', re: /[A-Za-z]:\\(?:Users|code)/i },
  { label: 'local_windows_path_escaped', re: /[A-Za-z]:\\\\(?:Users|code)/i },
  { label: 'file_uri', re: /file:\/\/\//i },
  { label: 'internal_temp_path', re: /\.codex-temp/i },
  { label: 'math_solution_leak', re: /【标答】|【评分标准】|该生专属/ },
  { label: 'phone_number_cn', re: /(?<!\d)1[3-9]\d{9}(?!\d)/ },
];

const FORBIDDEN_CJK5_SHA256 = new Set([
  'fd0e69ad4fe8026c12b873ae4198a8f92ffbf1f517f232282ed20085f43f4477',
]);

const FORBIDDEN_DECIMAL_SHA256 = new Set([
  '40b55b08ab7a749ceb8af93929dd35181bb26ad7811ea54098e26d38a44ce0dc',
  'c6a93d99eb4300987fd2e12309197a624064bec78772e90642ab668f7df2b3be',
]);

function sha256(str) {
  return createHash('sha256').update(str, 'utf-8').digest('hex');
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const extraDeny = (process.env.EXTRA_PII_DENYLIST ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter((s) => s.length > 0);

const hits = [];
let scannedDist = 0;
let scannedSrc = 0;

for (const dirName of SCAN_DIRS) {
  const dirPath = join(ROOT, dirName);
  if (!existsSync(dirPath)) continue;
  for (const full of walk(dirPath)) {
    if (!TEXT_EXTS.has(extname(full).toLowerCase())) continue;
    const relPath = relative(ROOT, full).replace(/\\/g, '/');
    // Skip matching the gate script's own regex literal definitions
    const isSelfScript = relPath === 'scripts/check_zero_pii.mjs';
    if (dirName === 'dist') scannedDist++;
    else scannedSrc++;

    const txt = readFileSync(full, 'utf-8');

    if (!isSelfScript) {
      for (const p of FORBIDDEN_PATTERNS) {
        const m = txt.match(p.re);
        if (m) {
          hits.push({ file: relPath, rule: p.label, sample: m[0] });
        }
      }
    }

    // Check CJK 5-gram SHA-256 digests
    const cjkRuns = txt.match(/[\u4e00-\u9fff]{5,}/g) ?? [];
    for (const run of cjkRuns) {
      for (let i = 0; i <= run.length - 5; i++) {
        const chunk = run.slice(i, i + 5);
        if (FORBIDDEN_CJK5_SHA256.has(sha256(chunk))) {
          hits.push({ file: relPath, rule: 'private_cjk5_digest_match', sample: '[redacted]' });
          break;
        }
      }
    }

    // Check decimal score token SHA-256 digests
    const decRuns = txt.match(/\b\d+\.\d+\b/g) ?? [];
    for (const dec of decRuns) {
      if (FORBIDDEN_DECIMAL_SHA256.has(sha256(dec))) {
        hits.push({ file: relPath, rule: 'private_score_digest_match', sample: '[redacted]' });
        break;
      }
    }

    for (const custom of extraDeny) {
      if (txt.includes(custom)) {
        hits.push({ file: relPath, rule: 'extra_denylist', sample: '[redacted]' });
      }
    }
  }
}

if (hits.length > 0) {
  console.error('ZERO_PII_GATE_FAILED:', JSON.stringify(hits, null, 2));
  process.exit(1);
}

console.log(
  `ZERO_PII_GATE_PASSED: scanned ${scannedDist} dist assets + ${scannedSrc} source/script files, 0 leaks found.`
);
