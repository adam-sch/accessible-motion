// Copies the dotLottie player's WebAssembly renderer into public/, so the page
// serves it from its own origin instead of a public CDN.
import { copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(
  import.meta.resolve('@lottiefiles/dotlottie-web/dotlottie-player.wasm'),
);
const target = path.resolve(import.meta.dirname, '../public/dotlottie-player.wasm');

await copyFile(source, target);
console.log(`Copied ${path.basename(source)} to public/`);
