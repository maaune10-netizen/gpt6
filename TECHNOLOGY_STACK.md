# Technology Stack

Versions are the ranges installed in this repository (`pnpm-lock.yaml`). Licenses are from the packages' published metadata.

## Core

| Technology | Version | Role | Why | Alternatives considered | License |
| --- | --- | --- | --- | --- | --- |
| TypeScript | 5.9.3 | Language, strict mode | Types are the public API; declaration builds for consumers | TS 7 native (too new for this toolchain) | Apache-2.0 |
| React | 19.1.10 | UI runtime | Concurrent features, `useSyncExternalStore`, modern ecosystem | Preact (weaker Radix compatibility) | MIT |
| Node.js | 24.19 (dev) | Tooling/build | Installed runtime; libraries target browsers and Node ≥20 | — | MIT |
| pnpm | 9.15.9 | Workspace manager | Strict dependency resolution, workspace protocol, fast | npm workspaces (looser hoisting) | MIT |
| Turborepo | 2.11.13 | Task graph/cache | Build ordering, caching, parallel tasks | Nx (heavier) | MIT |
| tsup (esbuild) | 8.5.1 | Package builds + d.ts | Fast ESM builds, per-entry outputs, DTS | Rollup (slower config), unbuild | MIT |
| Vite | 7.1.12 | Example app + test runner base | Fast local builds for the standalone example | Next-only (violates framework independence) | MIT |
| Vitest | 3.2.7 | Unit/component tests | Same transform pipeline, fast, jsdom | Jest (slower ESM story) | MIT |
| Playwright | 1.65.1 | E2E, mobile, a11y harness | Real browser, multi-project config, tracing | Cypress (no multi-browser in core) | Apache-2.0 |
| axe-core (Playwright) | 4.14.1 | Automated accessibility | Standard rules, WCAG tags | Manual audits only | MPL-2.0 |

## UI

| Technology | Version | Role | Why | Alternatives | License |
| --- | --- | --- | --- | --- | --- |
| Tailwind CSS | 3.4.19 | Styling | Utility CSS compiled into one library stylesheet; token-driven | Tailwind 4 (adopted after ecosystem stabilises), CSS-in-JS (runtime cost) | MIT |
| Radix UI | 1.x packages | Accessible primitives | Focus management, portals, menus, dialogs | Headless UI (fewer primitives), hand-rolled (risk) | MIT |
| Lucide React | 1.85.0 | Icons | Consistent, tree-shakeable icon set | Phosphor, custom SVGs | ISC |
| tailwind-merge + clsx | 3.7.2 / 2.1.1 | Class composition | Deterministic overrides | Manual string handling | MIT |
| KaTeX + rehype-katex | 0.16.25 / 7.0.1 | Math rendering | Fast, no runtime layout engine | MathJax (heavier) | MIT |
| react-markdown + remark/rehype | 10.1.0 | Markdown pipeline | No raw HTML execution by default, GFM/math plugins | MDX (executes components), custom parser | MIT |
| rehype-highlight | 7.0.2 | Syntax highlighting | Lightweight, themeable CSS | Shiki (larger, async) | MIT |
| Zod | 4.6.7 | Rich Content validation | Runtime safety at the protocol boundary | Manual validators | MIT |

## Applications

| Technology | Version | Role | Why | Alternatives | License |
| --- | --- | --- | --- | --- | --- |
| Next.js (App Router) | 15.5.29 | Demo + docs | Server route for the LLM proxy, catch-all deep links | Vite SPA (no server proxy without extra server) | MIT |
| Turborepo pipelines | — | Build/test orchestration | One command for 14 tasks | Manual scripts | MIT |

## Deliberately not used

| Candidate | Decision | Reason |
| --- | --- | --- |
| Zustand | Not used | The engine state is small, observable and dependency-free. Avoiding a state library keeps `core` usable outside React and prevents consumer version conflicts. Reviewed the `react-zustand` skill; its guidance informed store boundaries, not the choice. |
| TanStack Query | Not used | No server-cache semantics in the library; persistence is an explicit adapter, and chat streaming is not request caching. |
| Storybook | Not used | The documentation app provides live, interactive examples with the same components consumers use. Storybook remains a valid consumer choice; adding it here would duplicate the playground and expand CI surface. |
| Motion (Framer) | Not used | CSS transitions and tokenised keyframes cover the needed interactions at zero runtime cost. |
| `@radix-ui/react-toggle*`, visually-hidden | Not used | No toggle-group or visually-hidden usage; `sr-only` covers the latter. |
| Next.js cache components / server actions in the library | Not used | Library packages must run in Vite, Electron and Tauri. Next-specific behaviour lives in apps/adapters only. |

## Version policy

- Stable majors only; no pre-releases.
- Peer dependencies for React (`^19`), so consumers control the runtime.
- Internal workspace dependencies are rewritten to exact versions by `pnpm pack`.
- Every build is ESM with declarations; subpath exports are explicit.
