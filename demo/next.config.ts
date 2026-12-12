import type { NextConfig } from 'next';

// A static export: `next build` writes plain HTML, CSS and JavaScript to out/,
// which any static host can serve. NEXT_BASE_PATH serves it from a subpath,
// such as a GitHub Pages project site.
const basePath = process.env.NEXT_BASE_PATH ?? '';

const config: NextConfig = {
  output: 'export',
  basePath,
  // Exposed to the page, which prefixes its own asset URLs with it.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default config;
