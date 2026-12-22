#!/usr/bin/env node
// Packs the ES modules under src/ into the one file the page loads, dist/app.js, and writes its address into index.html.
// One minified file instead of 160: a visitor makes one request for the code and gets less than half the bytes (no comments).
//
//   node scripts/stamp.mjs           rebuild dist/app.js; when it changed, bump ?v=N in the block between the app markers in index.html
//   node scripts/stamp.mjs --check   exit 1 if dist/app.js or the block is stale (src/ changed since the last stamp)
//
// dist/app.js is committed: GitHub Pages serves this repository as it is, nothing builds it on the way. The same esbuild version always
// writes the same bytes, so it is pinned in package.json (npm ci first). ?v=N: GitHub Pages caches every file for 10 minutes, and a new
// page must not get the old script. After a merge conflict in dist/app.js or the block: take either side and run this again.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const indexPath = join(repo, 'index.html'), outPath = join(repo, 'dist', 'app.js');
const START = /<!-- app:start[^>]*-->\n/;
const END = /<!-- app:end v=(\d+) hash=([0-9a-f]+|none) -->/;

const { outputFiles: [out], metafile } = await build({
  absWorkingDir: repo, entryPoints: ['src/main.js'], bundle: true, format: 'esm', target: 'es2022', minify: true,
  charset: 'utf8',   // the Bulgarian and Japanese lines as they are, not as \u escapes
  write: false, metafile: true, logLevel: 'error',
  banner: { js: '// made from src/ by scripts/stamp.mjs (npm run stamp): do not edit. Open the page with ?src to run src/ itself' },
});
const code = Buffer.from(out.contents), hash = createHash('sha256').update(code).digest('hex').slice(0, 16);
const n = Object.keys(metafile.inputs).length;

const block = (v) => `<link rel="modulepreload" href="/dist/app.js?v=${v}">\n<script>const appSrc = '/dist/app.js?v=${v}';</script>\n<!-- app:end v=${v} hash=${hash} -->`;

const html = readFileSync(indexPath, 'utf8');
const s = START.exec(html), e = END.exec(html);
if (!s || !e || e.index < s.index) { console.error('index.html: app markers not found'); process.exit(2); }
const from = s.index + s[0].length, to = e.index + e[0].length, oldV = Number(e[1]);
const current = html.slice(from, to) === block(oldV) && existsSync(outPath) && readFileSync(outPath).equals(code);

if (process.argv.includes('--check')) {
  if (current) { console.log(`dist/app.js is current (v=${oldV}, ${n} modules)`); process.exit(0); }
  console.error(`dist/app.js is stale: run \`npm run stamp\` (stamped hash ${e[2]}, src/ now builds to ${hash}, ${n} modules)`);
  process.exit(1);
}
if (current) { console.log(`dist/app.js is already current (v=${oldV}, ${n} modules)`); process.exit(0); }
const v = oldV + 1;
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, code);
writeFileSync(indexPath, html.slice(0, from) + block(v) + html.slice(to));
console.log(`dist/app.js stamped: v=${v}, ${n} modules, ${(code.length / 1024).toFixed(0)} KB, hash ${hash}`);
