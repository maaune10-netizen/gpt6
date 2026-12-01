# Test Report

All commands were run in this repository on 2026-12-01 (Linux, Node 24.19, Chromium 141+ via Playwright 1.65). Results below are from the last run after the final code change.

## Unit and component tests

```bash
pnpm test   # turbo: vitest in core, adapters, react, plus no-test packages
```

| Suite | Files | Tests | Result |
| --- | --- | --- | --- |
| `@ai-experience/core` | 5 | 37 | PASS |
| `@ai-experience/adapters` | 1 | 11 | PASS |
| `@ai-experience/react` (jsdom) | 1 | 13 | PASS |
| **Total** | **7** | **61** | **PASS** |

Coverage by behaviour (not line coverage):

- Message tree: path walking, siblings, branch index, deepest leaf, missing leaf.
- Chat engine: title derivation, streaming, stop with partial content, regenerate as sibling, branch selection, edit-as-branch, tool execution + result feedback round, provider errors, pin/archive/move/delete.
- Engines: registry dedupe, local search ranking/filters, projects CRUD/files, settings merge/persist/reset, voice state machine + missing provider, image success/error/missing provider, app connect refusal without provider.
- Rich Content: valid/invalid blocks, recursive collapsible, malformed rejection.
- Experience: hydrate/save/reload round-trip, settings/projects hydration, provider capability reporting, share without provider returns null, memory injection only when enabled, add/remove through provider.
- Adapters: demo provider text/tool-call/tool-result, SSE parsing (deltas, tool calls, usage), HTTP error events, localStorage save/load/migrate/clear, SSR-safe adapter, demo SVG images, browser speech support flags.
- Components: composer Enter/Shift+Enter/stop/disabled, message markdown+code+copy, error retry, branch controls, rich block rendering, unknown custom block fallback, menu actions.

## Type checking and lint

```bash
pnpm typecheck   # 14 tasks successful
pnpm lint        # 9 tasks successful
pnpm format:check  # Prettier check on source/config (markdown excluded)
```

Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`) passes for packages, apps and the example.

## Builds

```bash
pnpm build       # 9 tasks successful
```

| Target | Result |
| --- | --- |
| tokens / core / primitives / react / adapters / cli | ESM + d.ts + stylesheet with KaTeX fonts |
| demo (Next.js) | Built; `/[[...slug]]` first load 403 kB |
| docs (Next.js) | Built; `/[[...slug]]` first load 430 kB |
| example composer-only (Vite) | Built |

## End-to-end (Playwright)

```bash
pnpm test:e2e
```

**36 passed (~85 s)** across five projects:

| Project | Test | Verified |
| --- | --- | --- |
| demo | new chat streams and updates URL | Composer submit, streamed answer, `/c/…` URL, table content |
| demo | project creation + reload | Dialog, creation, navigation, persistence across full reload |
| demo | theme switch + reload | Appearance radio, `html.dark`, persistence |
| demo | search finds conversations | ⌘K dialog, debounced results, keyboard result |
| demo | tool selection runs a tool | Plus menu, tool chip, tool-call loop, tool result message |
| demo | images references + menu | Reference upload, demo provider, gallery image, action menu, delete → empty state |
| demo | share link read-only view | Share provider, clipboard toast, token, `/share/:token`, read-only transcript |
| demo | archive → list → restore | Menu archive, `/archived`, restore, sidebar restore |
| responsive | six widths (360/390/768/1024/1440/1920) | No horizontal overflow, composer visible, sidebar breakpoint |
| responsive | Arabic RTL + reload | Language select, `dir=rtl`, persistence, no overflow |
| demo | memory add / persist / forget | Provider-backed list, reload, delete |
| demo | second tab + cross-tab archive | Same-context page sees history; storage event removes archived chat |
| demo | security export + subscription | Data export download, session panel, disabled upgrade (no fake billing) |
| docs | primitives playground | Dialog focus/escape, toast, RTL preview, live controls |
| docs | pages render | Overview, composer page, rich content page |
| docs | live composer streams | Engine + deterministic provider inside docs |
| docs | theme lab applies overrides | Colour input and live preview |
| docs | primary/danger contrast in both themes | Computed colors meet 4.5:1 in light and dark; primary inverts | 
| docs | drawer + segmented control | Drawer focus/escape, segmented selection updates |
| demo | composer attaches a file | Session storage upload, attachment chip, message attachment preserved |
| demo | temporary chat is ephemeral | Header badge, no share, absent from sidebar, gone after reload |
| demo | 800-message transcript | `content-visibility: auto`, 400 rendered user rows, scrolls to message 799 |
| demo | chat sorting | Newest → title order, persisted across reload |
| demo | app options menu | Details dialog + permissions; no fake connection state |
| demo | project file text extraction | Uploaded text persisted as `content` for prompt excerpts |
| demo | command palette | ⌘K commands visible; Temporary chat opens from the palette |
| demo | composer reasoning levels | Auto → Deep selected inline; message still streams |
| demo | image edit copy | Rotate + Save copy creates an `(edited)` generation, source intact |
| demo | product tour | Step 1→2, Escape closes the dialog |
| a11y | welcome axe scan | Zero serious/critical WCAG 2 A/AA violations |
| a11y | conversation + settings axe scan | Zero serious/critical violations |
| mobile | sheet navigation + send | Pixel 7 viewport, sheet open/close, message send, transcript |

Screenshots from the same build are in `docs/evidence/`. Package export validation (`pnpm validate:exports`) checks all 40 published subpaths and their types. No console or page errors were observed in the final screenshot run (hydration mismatch found earlier was fixed by deferring path synchronisation until after hydration).

## Clean external project

Performed outside the repo (`/tmp/ax-clean`):

1. Vite + React 19 + TS project with no library code.
2. Packed all six packages, ran `ai-experience init` with `AI_EXPERIENCE_LOCAL_PACKAGES` → 217 packages installed, config/theme/CSS import written.
3. `ai-experience add composer` → example + dependency installed; `doctor` reports both required packages.
4. App imports `AIExperience`, subpath `ChatComposer`, `RichContent`, `ProjectsPage`, `ExperienceProvider` and headless factories; adds a custom tool, custom app, disabled features and theme overrides.
5. `tsc --noEmit` → PASS.
6. `vite build` → PASS: JS 1,378.91 kB (409.02 kB gzip), CSS 64.01 kB (16.28 kB gzip).
7. Preview smoke test → chat reply, composer view, systems/projects view, zero console errors.
8. Screenshots: `docs/evidence/clean-install-*.png`.

During this test a real integration bug was found and fixed: per-entry builds without shared chunks duplicated React contexts, so a subpath component using `ExperienceProvider` from the root could not see the provider. Builds now emit shared chunks (`splitting: true`) and the clean project passes.

## Accessibility

- axe (`wcag2a`, `wcag2aa` tags) on welcome, conversation and settings: **0 serious/critical**.
- Fixes driven by axe: hint text contrast raised (`#8f8f8f` → `#6b6b6b`), file inputs labelled.
- Not covered: manual screen-reader journeys, keyboard-only full audit, reduced-motion runtime assertions (implemented but not asserted).

## Reproducibility notes

- E2E requires built apps: `pnpm build` before `pnpm test:e2e`. `next start` serves the last `.next`; rebuilding while a server runs produces 400s for stale asset hashes.
- Playwright is configured with `reuseExistingServer: true`, demo on `:3188`, docs on `:3288`.
- The demo LLM is offline/deterministic; timings are UI timings, not model latency.

## Not run here

- Firefox/WebKit e2e.
- Lighthouse and memory profiling.
- Thousands-of-messages scale benchmark.
- Real provider calls (the supplied key was rejected upstream; see KNOWN_GAPS).
- Visual pixel diffs against the reference (Cloudflare-blocked).
