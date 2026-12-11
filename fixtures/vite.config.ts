import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// A small server-rendered page for end-to-end tests. scripts/build-fixture.ts
// builds the client bundle, renders <App /> to HTML on the server, and writes
// the result into dist/index.html, the same way a static Next.js page ships.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: /^accessible-motion\/lottie$/,
        replacement: new URL('../src/lottie.ts', import.meta.url).pathname,
      },
      {
        find: /^accessible-motion$/,
        replacement: new URL('../src/index.ts', import.meta.url).pathname,
      },
    ],
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  preview: {
    port: 4791,
    strictPort: true,
  },
});
