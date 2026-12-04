# accessible-motion

[![CI](https://github.com/adam-sch/accessible-motion/actions/workflows/ci.yml/badge.svg)](https://github.com/adam-sch/accessible-motion/actions/workflows/ci.yml)

React components for the scroll animations marketing sites ask for, built on GSAP. Every component renders readable HTML on the server, has a defined reduced-motion behavior, and cleans up after itself.

> **Status:** in development. The first components are tracked in [#1](https://github.com/adam-sch/accessible-motion/issues/1).

## Development

Requires Node 22.19 or later and pnpm 10.

```sh
pnpm install
pnpm storybook        # Storybook on http://localhost:6006
pnpm check            # typecheck, lint, format check, unit + Storybook tests, build
```

End-to-end tests run in Playwright against the built Storybook and a small server-rendered fixture page:

```sh
pnpm exec playwright install chromium   # first run only
pnpm build-storybook
pnpm build:fixture
pnpm e2e
```

## License

[MIT](./LICENSE)
