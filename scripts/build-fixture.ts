// Builds the end-to-end fixture as a pre-rendered static page:
//   1. a client bundle (hydrates the page),
//   2. a server bundle that renders <App /> to an HTML string,
//   3. dist/index.html with that HTML in place of <!--app-html-->.
// The result is what a server-rendered site sends: readable markup first,
// JavaScript second.
import { readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = path.resolve(import.meta.dirname, '../fixtures');
const configFile = path.join(root, 'vite.config.ts');
const outDir = path.join(root, 'dist');
const ssrOutDir = path.join(root, '.ssr');

await build({ configFile, logLevel: 'warn' });
await build({
  configFile,
  logLevel: 'warn',
  build: { ssr: 'src/entry-server.tsx', outDir: ssrOutDir, emptyOutDir: true },
});

const entry = pathToFileURL(path.join(ssrOutDir, 'entry-server.js')).href;
const { render } = (await import(entry)) as { render: () => string };

const indexPath = path.join(outDir, 'index.html');
const template = await readFile(indexPath, 'utf8');
if (!template.includes('<!--app-html-->')) throw new Error('Missing <!--app-html--> placeholder');
await writeFile(indexPath, template.replace('<!--app-html-->', render()));
await rm(ssrOutDir, { recursive: true, force: true });

console.log(`Fixture written to ${path.relative(process.cwd(), indexPath)}`);
