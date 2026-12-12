// Bundle-size budgets, checked in CI after `pnpm build`.
//
// Per-component checks measure this library's own code (minified + brotli).
// React, gsap and @gsap/react are peer dependencies, so size-limit leaves
// them out. The last check adds GSAP back in, to show what a site that
// doesn't use GSAP yet would ship. Each component registers only the plugins
// it needs (ScrollTrigger, SplitText, DrawSVG), so a site that imports fewer
// components ships less.

/** Keeps React external but bundles GSAP and its React hook. */
const withGsap = (config) => ({ ...config, external: /^(react|react-dom)($|\/)/ });

export default [
  { name: 'Reveal', path: 'dist/index.js', import: '{ Reveal }', limit: '900 B' },
  { name: 'Stagger', path: 'dist/index.js', import: '{ Stagger }', limit: '900 B' },
  { name: 'CountUp', path: 'dist/index.js', import: '{ CountUp }', limit: '1.25 kB' },
  { name: 'DrawPath', path: 'dist/index.js', import: '{ DrawPath }', limit: '1 kB' },
  {
    name: 'InteractiveDiagram',
    path: 'dist/index.js',
    import: '{ InteractiveDiagram }',
    limit: '1.1 kB',
  },
  { name: 'LogoMarquee', path: 'dist/index.js', import: '{ LogoMarquee }', limit: '1.9 kB' },
  { name: 'ParallaxMedia', path: 'dist/index.js', import: '{ ParallaxMedia }', limit: '800 B' },
  { name: 'PinnedSteps', path: 'dist/index.js', import: '{ PinnedSteps }', limit: '1.25 kB' },
  { name: 'SplitHeadline', path: 'dist/index.js', import: '{ SplitHeadline }', limit: '1 kB' },
  { name: 'All components', path: 'dist/index.js', import: '*', limit: '5.7 kB' },
  // LottiePlayer has its own entry point. Without its peer dependency, this
  // is what loads with the page; the dotLottie player loads later, once an
  // animation nears the viewport (measured below).
  {
    name: 'LottiePlayer',
    path: 'dist/lottie.js',
    import: '{ LottiePlayer }',
    ignore: ['@lottiefiles/dotlottie-react'],
    limit: '1.7 kB',
  },
  {
    name: 'The dotLottie player script, loaded on demand (its WebAssembly renderer is separate)',
    path: 'node_modules/@lottiefiles/dotlottie-react/dist/index.js',
    import: '{ DotLottieReact, setWasmUrl }',
    modifyRolldownConfig: withGsap,
    limit: '24 kB',
  },
  {
    name: 'All components, with GSAP and the plugins they use',
    path: 'dist/index.js',
    import: '*',
    modifyRolldownConfig: withGsap,
    limit: '52 kB',
  },
];
