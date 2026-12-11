// Checks the JavaScript the built demo page loads before any interaction:
// every script file referenced by out/index.html, minified (as built) and
// brotli-compressed. Chunks loaded later with import(), such as the Lottie
// player, aren't part of this budget.
//
// Run `pnpm build` first.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { brotliCompressSync } from 'node:zlib';

/** Budget for the page's initial JavaScript, in kB (1 kB = 1000 bytes). */
const BUDGET_KB = 215;

const out = path.resolve(import.meta.dirname, '../out');
const html = await readFile(path.join(out, 'index.html'), 'utf8');
const basePath = process.env.NEXT_BASE_PATH ?? '';

const sources = new Set(
  [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((match) => match[1] ?? ''),
);

let total = 0;
const rows: [string, number][] = [];
for (const src of sources) {
  const file = path.join(out, src.slice(basePath.length).split('?')[0] ?? '');
  const size = brotliCompressSync(await readFile(file)).length;
  total += size;
  rows.push([src, size]);
}

const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
  .map((match) => match[1] ?? '')
  .join('');
const inlineSize = brotliCompressSync(Buffer.from(inline)).length;

const kB = (bytes: number) => `${(bytes / 1000).toFixed(2)} kB`;
for (const [src, size] of rows.sort((a, b) => b[1] - a[1])) {
  console.log(`${kB(size).padStart(10)}  ${src}`);
}
console.log(`\nScript files: ${kB(total)} (budget ${String(BUDGET_KB)} kB)`);
console.log(`Inline scripts (page data for hydration): ${kB(inlineSize)}, not counted`);

if (total > BUDGET_KB * 1000) {
  console.error(`Over budget by ${kB(total - BUDGET_KB * 1000)}`);
  process.exitCode = 1;
}
