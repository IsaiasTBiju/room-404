#!/usr/bin/env node
/**
 * Production dist security / hygiene checks.
 * Fails the build if source maps, test fixtures, credentials or obvious answer banks leak into dist/.
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');

const FORBIDDEN_NAMES = [
  /\.map$/i,
  /answer[-_]?key/i,
  /solution[-_]?bank/i,
  /reference[-_]?solution/i,
  /fixtures?\//i,
  /\.env/i,
  /credentials?/i,
];

const FORBIDDEN_CONTENT = [
  /BEGIN (RSA |OPENSSH )?PRIVATE KEY/,
  /api[_-]?key\s*[:=]\s*['"][A-Za-z0-9_-]{16,}/i,
  /supabase\.co/i,
  /firebaseio\.com/i,
];

async function walk(dir) {
  const out = [];
  for (const name of await readdir(dir)) {
    const p = join(dir, name);
    const s = await stat(p);
    if (s.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

let files;
try {
  files = await walk(DIST);
} catch {
  console.error('check-dist failed: dist/ missing — run npm run build first.');
  process.exit(1);
}

const errors = [];

for (const file of files) {
  const rel = relative(DIST, file);
  for (const re of FORBIDDEN_NAMES) {
    if (re.test(rel)) errors.push(`Forbidden path in dist: ${rel}`);
  }
  if (/\.(js|css|html|json|txt|svg)$/i.test(file)) {
    const text = await readFile(file, 'utf8');
    for (const re of FORBIDDEN_CONTENT) {
      if (re.test(text)) errors.push(`Forbidden content pattern ${re} in ${rel}`);
    }
  }
}

if (files.some((f) => f.endsWith('.map'))) {
  errors.push('Production source maps must be disabled (found .map files).');
}

if (!files.some((f) => f.endsWith('index.html'))) {
  errors.push('dist/index.html missing.');
}

if (errors.length) {
  console.error('check-dist failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log(`check-dist ok (${files.length} files, no source maps, no credential / answer-bank leaks).`);
