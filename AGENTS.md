# Repository agent instructions

## Purpose

This repository is a reusable AI experience library (`@ai-experience/*`) plus a Next.js demo and docs/playground. The product is the library, not the demo.

## Commands

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm test          # Vitest: core, adapters, react
pnpm test:e2e      # Playwright: demo (3188), docs (3288)
pnpm build         # turbo: all packages + apps + example
```

Servers: `pnpm --filter @ai-experience/demo dev` (:3188), `pnpm --filter @ai-experience/docs dev` (:3288). E2E config starts them with `reuseExistingServer`.

## Invariants

1. Library packages never import Next.js. Next-specific code belongs in `apps/*` or adapters.
2. `core` has no React dependency. Engines expose `getState`, `subscribe`, `setState` and are tested without a DOM.
3. High-level UI uses `@ai-experience/primitives/<module>` subpaths, not a new one-off control.
4. Do not add a second design convention; extend tokens/primitives.
5. Untrusted model content goes through the Rich Content Protocol; never render model HTML/JS.
6. Provider-dependent features must show an explicit not-configured state; never fake success.
7. Public API changes require updating `COMPONENT_REGISTRY.md` / `FEATURE_REGISTRY.md`.
8. Keep bundles measured: prefer subpath imports; `@ai-experience/react` root pulls all systems.

## Verification gates

- After edits: `pnpm lint`, `pnpm typecheck`, `pnpm test`.
- UI or behavior changes: `pnpm build`, then `pnpm test:e2e` (servers use the built apps).
- Rebuild demo/docs after changing library packages; `next start` serves a stale `.next` and returns 400s for new asset hashes.
- Clean-install proof: pack all packages, install into `/tmp/ax-clean` (see `CLI_GUIDE.md`).

## Current status

See `FEATURE_REGISTRY.md`, `TEST_REPORT.md`, `KNOWN_GAPS.md`. The reference app is blocked by Cloudflare; visual parity is not claimed. Next high-value work: real provider validation with a valid key, visual baselines, archive page, OAuth adapter, virtualization, full i18n.

## Style

- TypeScript strict; no `any` in public API.
- Accessible names for icon buttons.
- Logical CSS properties for RTL.
- No secrets in client code; server proxy for keys.
