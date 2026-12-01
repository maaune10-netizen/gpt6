# Skills Registry

External skill files were **read and reviewed**, not installed or executed. No install scripts were run. The repository's own agent instructions are in `AGENTS.md`.

## Sources and commits

| Source | Commit | Files reviewed | Applied to |
| --- | --- | --- | --- |
| [juburr/mad-skills](https://github.com/juburr/mad-skills) | `1f7453200d14` (2026-11-21) | `react-performance/SKILL.md`, `react-zustand/SKILL.md`, `react-storybook/SKILL.md` | React state boundaries, measurement-first performance, decision to avoid Zustand and Storybook |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `5a37a6329fba` (2026-11-20) | `react-best-practices`, `web-design-guidelines`, `composition-patterns` | Bundle-size discipline, composition over prop drilling, focus/hit-area/contrast checks |
| [vercel/next.js skills](https://github.com/vercel/next.js/tree/canary/skills) | canary (2026-12) | `next-bundle-optimizer/SKILL.md` | Bundle baseline + attribution method; verified subpath tree-shaking |
| [obra/superpowers](https://github.com/obra/superpowers) | `22f0b463e7a5` (2026-11-03) | `test-driven-development`, `verification-before-completion`, `systematic-debugging`, `subagent-driven-development` | Verification gates, bug isolation, honest test reporting |
| Web Experience Replication | — | No canonical `SKILL.md` found in the repositories above | The 40-dimension inspection method from the brief was applied directly; live reference blocked |

## Application notes

### react-performance (MAD)

- Guidance: measure before optimising; prefer composition/state placement over blanket memoisation.
- Applied: only measurable bundle work was performed (baseline vs composer subpath vs full app, recorded in PERFORMANCE_REPORT). React bindings use one `useSyncExternalStore` per engine rather than duplicated state. No speculative `memo` added.
- Result: composer entry is ~13 KB gzip above a React baseline.

### react-zustand (MAD)

- Guidance: store slices, selectors, avoiding context re-render storms.
- Applied: boundaries and selector-style subscriptions were adopted, but Zustand itself was not: `core` exposes a dependency-free store so non-React hosts can use engines and consumers cannot end up with two Zustand copies.
- Conflict: the skill assumes Zustand; documented deviation in TECHNOLOGY_STACK.

### react-storybook (MAD)

- Guidance: story-per-state, args, controls, a11y addon.
- Applied: the docs playground implements live variants, RTL, theme and state examples without adding Storybook to CI. Storybook is still viable for consumers.
- Conflict: not installed.

### vercel react-best-practices / next-bundle-optimizer

- Applied: per-module and per-system subpath exports; `sideEffects` declared; measured with esbuild metafile; avoided importing the core barrel in hot components (composer imports `core/utils`, `core/types`).
- Observation: Radix packages are side-effectful at module scope, so primitives were split into modules to allow whole-module elimination rather than relying on statement-level treeshaking.

### superpowers verification / debugging

- Applied: every change was followed by lint, typecheck, unit/component tests, e2e and build where relevant. Bugs found during verification were reproduced before fixing: duplicate composer controls (mis-edited toolbar), tool results invisible (active leaf), persistence lost on reload (debounce), toast/tooltip provider crashes in a clean project (duplicate package instances).
- Deviation from strict TDD: implementation preceded tests for most greenfield systems; tests were then written against behaviour and run to green. This is recorded rather than claimed as red-green.

### Web experience replication

- The 40 dimensions were applied and recorded in PARITY_AUDIT. The reference app returned a Cloudflare challenge in the provided browser session, so visual parity is explicitly not claimed.

## Security review of skills

- Only raw `SKILL.md` text was fetched; no skill installer, npm script or shell snippet from the repositories was executed.
- No skill file instructed exfiltration; any future skill addition should be reviewed before use.
