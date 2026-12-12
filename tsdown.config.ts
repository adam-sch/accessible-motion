import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts', 'src/lottie.ts'],
  platform: 'browser',
  format: 'esm',
  // One output file per source module, so consumers' bundlers can drop the
  // components (and GSAP plugins) they don't import.
  unbundle: true,
  target: 'es2022',
  tsconfig: 'tsconfig.build.json',
  dts: true,
  sourcemap: true,
  publint: true,
  checks: {
    // Unbundled output keeps each module's own 'use client' directive at the
    // top of its file, which is what React Server Components need.
    moduleLevelDirective: false,
  },
  deps: {
    // Nothing from node_modules is bundled: React and GSAP are peer
    // dependencies, so the app and the library share one copy of each.
    neverBundle: true,
    onlyImport: ['react', 'gsap', '@gsap/react', '@lottiefiles/dotlottie-react'],
  },
});
