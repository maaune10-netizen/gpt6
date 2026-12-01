# Performance Report

Measurements from this repository on 2026-12-01 (local Linux, Node 24.19, production builds). No synthetic percentages.

## Method

- Bundle: `esbuild --bundle --minify --format=esm --jsx=automatic`, gzip via `gzip -c`. React and ReactDOM are included in every number so the delta is the library.
- Apps: Next.js production build summary; Vite production build for the clean consumer.
- Timing: Playwright navigation + `performance.getEntriesByType("navigation")`, local server, offline deterministic provider.
- Tree-shaking: `sideEffects` declared, per-module primitives and per-system React entries, shared chunks for contexts.

## Library bundle sizes

| Entry | Minified | Gzip | Notes |
| --- | --- | --- | --- |
| React + ReactDOM baseline (render a div) | 187,137 B | 58,533 B | Baseline |
| `@ai-experience/react/composer` (composer + toast + dropdown + tooltip + core utils) | 229,653 B | 71,331 B | **+13.0 kB gzip over baseline** |
| `@ai-experience/react` full `AIExperience` | 1,041,740 B | 306,861 B | Markdown, KaTeX, highlight, all systems |
| Library stylesheet (`@ai-experience/react/styles.css`) | 58,381 B | 11,380 B | Tokens + utilities + KaTeX CSS; fonts emitted separately |

Interpretation: importing only the composer costs ~13 kB gzip beyond React, versus ~248 kB gzip for the full experience. Subpath imports therefore deliver the “do not load what you do not use” requirement for the common case. The full entry is heavy mainly because of markdown/math/highlighting; consumers who need only chat can lazy-load rich content or use the composer subpath.

An earlier measurement with monolithic package bundles showed the composer entry at 175 kB gzip because Zod and unused Radix modules were retained through barrel imports. Splitting primitives/core/React entries (with shared chunks) and switching hot paths to `core/utils`, `core/types`, `primitives/menu`, `primitives/display` cut that to 71.3 kB gzip (~59% smaller) and removed Zod entirely from the composer graph.

## Applications

| App | Metric | Result |
| --- | --- | --- |
| demo `/[[...slug]]` | First Load JS (Next build) | 403 kB (route 300 kB) |
| docs `/[[...slug]]` | First Load JS (Next build) | 430 kB (route 328 kB) |
| demo | First Load shared chunks | 102 kB |
| clean consumer (Vite, full experience + 3 views) | JS | 1,378.91 kB (409.02 kB gzip) |
| clean consumer | CSS | 64.01 kB (16.28 kB gzip) |
| example composer-only | Vite build | succeeds; not separately benchmarked |

The demo/docs include all systems and the deterministic provider; they are showcases, not the minimal integration. The minimal integration is the composer subpath.

## Runtime timings (local, production demo)

| Measurement | Value | Caveat |
| --- | --- | --- |
| Navigation to network-idle (cold, once) | 1,058 ms | Local Next server, first request after start |
| DOMContentLoaded | 545 ms | Same run |
| Load event | 679 ms | Same run |
| Composer send → first rendered assistant text (offline provider) | 74 ms | Deterministic provider, not a model round trip |
| Theme switch → `html.dark` | < 100 ms | Playwright assertion timing |
| Streamed answer completion (demo, ~30 tokens) | ~1.5 s | 16 ms artificial chunk delay |
| Seeded 800-message transcript: DOMContentLoaded | 164 ms | Local Next server, Chromium, localStorage seed |
| Seeded 800-message transcript: load event | 276 ms | Same run; transcript text visible at ~1.9 s cold |
| Seeded 800-message transcript: DOM size | 19,771 nodes | 400 user rows carry `data-ax-message`; assistant rows share the wrapper class |

## Rendering characteristics

- Chat transcript renders only the active branch (`messagePath`), so regeneration does not duplicate DOM.
- Offscreen messages use `content-visibility: auto` with `contain-intrinsic-size: auto 120px`; an 800-message transcript had a 107,956 px scroll height and deferred offscreen paint. This reduces rendering cost, not DOM node count.
- Streaming updates are throttled to ~30 fps; state updates do not copy message content beyond the updated message.
- Engine subscriptions use `useSyncExternalStore`; components select whole engine snapshots (no per-field selectors yet). This is fine at current scale but is the first thing to refine for very large conversations.
- Images use `loading="lazy"` and CSS object-fit; attachments use object URLs and are revoked by the browser on unload.
- Rich content CSS and KaTeX are in the single stylesheet; fonts are emitted by the build and only fetched when math appears.
- Reduced motion disables animations globally.

## Not measured

- Lighthouse scores, INP/CLS field data, memory profiling.
- 1,000+ message conversations and 5,000+ sidebar entries (no full virtualization; `content-visibility` is the current bound).
- Mobile hardware performance.
- Bundle cost of each individual system (only composer vs full measured).

## Reproduce

```bash
# library bundles (from apps/demo, which has the workspace links)
esbuild .tmp-composer.tsx --bundle --minify --format=esm --jsx=automatic --outfile=/tmp/c.js
gzip -c /tmp/c.js | wc -c

# app builds
pnpm --filter @ai-experience/demo build
pnpm --filter @ai-experience/docs build
```
