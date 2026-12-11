# 0001: Build with tsdown, as unbundled ESM

- **Status:** accepted
- **Date:** 2026-12-04

## Context

The package needs JavaScript and type declarations that work in Vite and Next.js apps, including React Server Components. The two common zero-config options are tsup and tsdown. tsup's README now says it is no longer actively maintained and points to tsdown. tsdown is built on Rolldown and still 0.x, but it is actively released and has a documented migration path from tsup.

GSAP plugins register themselves on the global `gsap` instance. If a library bundled its own copy of GSAP, the app's `gsap.registerPlugin()` calls would land on a different instance.

## Decision

- Build with tsdown, ESM only (`"type": "module"` with an `exports` map).
- Use unbundled output (one file per source module), so an app's bundler can drop components it doesn't import, along with the plugins only those components use.
- Keep `react`, `gsap` and `@gsap/react` as peer dependencies and never bundle anything from `node_modules` (`deps.neverBundle: true`, `deps.onlyImport` to fail the build on an unexpected import).
- Generate declarations with `isolatedDeclarations`, which makes exported types explicit and lets declaration emit skip a full type-check pass.
- Run publint on every build.

## Consequences

- Each component module keeps its own `'use client'` directive at the top of its output file. Rolldown warns that bundling could drop module-level directives; in unbundled mode it keeps them, so that warning is turned off.
- No CommonJS build. Node 22 can `require()` ESM, and the target apps use ESM bundlers.
- Exported functions need explicit return types.
- The package stays `"private": true` until publishing to npm is decided.
