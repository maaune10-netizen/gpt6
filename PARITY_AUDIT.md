# Parity Audit — 40 Dimensions

Legend: **PASS** verified in this repo; **PARTIAL** implemented with a documented limitation; **BLOCKED** cannot be verified in this environment; **N/A** not applicable.

Scope: library systems as a whole plus the demo app. “Verified” means an automated test, a measured check, or a screenshot in `docs/evidence/`. It does not mean pixel equality with the reference: the reference session was blocked by a Cloudflare challenge (see REFERENCE_MAP), so visual dimensions are judged against the design-system specification, not a pixel diff.

## Visual design

| # | Dimension | Result | Evidence / notes |
| --- | --- | --- | --- |
| 1 | Typography | PARTIAL | Sans/mono stacks, 16/28 conversation text, 13–15 UI, weights and heading scale centralized in tokens; no reference font file comparison |
| 2 | Colors | PARTIAL | Light/dark tokens with contrast-checked muted text; derived palette, not extracted from the blocked reference |
| 3 | Icons | PASS | Lucide icon set, 16–18 px, consistent stroke; icon-only actions labelled |
| 4 | Spacing | PASS | 4 px scale; sidebar 260, content 768, composer row measured in screenshots |
| 5 | Dimensions | PASS | Fixed sidebar/header, composer min/max, dialog widths, mobile sheet `min(85vw, 320px)` |
| 6 | Border radius | PASS | Token scale; bubbles 22, composer 28, menus 12, dialogs 16 |
| 7 | Borders | PASS | Hairline `--ax-border`, stronger borders in dark mode and high contrast |
| 8 | Shadows | PASS | Popover/dialog/composer tokens, dark-specific shadows |
| 9 | Assets | PASS | No third-party brand assets; images lazy-loaded; demo images generated as SVG data URLs |
| 10 | Layout & grid | PASS | Sidebar + main, transcript max-width, suggestion grid 1/2 columns, project/apps grids |

## Responsive behaviour

| # | Dimension | Result | Evidence |
| --- | --- | --- | --- |
| 11 | Breakpoints | PASS | Tailwind sm/md/lg; sidebar hides below md, sheet navigation |
| 12 | Responsive & zoom | PARTIAL | Fluid widths and max-heights; e2e checks six widths (360–1920); browser zoom not explicitly tested |
| 13 | Dynamic sizing | PASS | Composer auto-resize, transcript content width, image max heights |
| 14 | Overflow | PASS | Scroll areas, `min-w-0` + truncation, code/table horizontal scroll, dialog max height |
| 15 | Positioning | PASS | Sticky headers, fixed overlays/portals, anchored menus, safe-area padding |

## Interaction & motion

| # | Dimension | Result | Evidence |
| --- | --- | --- | --- |
| 16 | Hover states | PASS | Rows, buttons, message actions, menus |
| 17 | Active & pressed | PASS | `data-state` styles, accent surfaces, Radix pressed states |
| 18 | Focus states | PASS | 2 px focus ring with offset; axe checks; Radix focus traps |
| 19 | Animations | PARTIAL | Fade/scale/slide/shimmer/blink/pulse; reduced-motion honoured; no page-level choreography |
| 20 | Transitions | PASS | 80–260 ms tokens; colour/transform transitions |
| 21 | Micro-interactions | PASS | Copy confirmation, send↔stop, tool chips, upload progress, streaming caret |
| 22 | Scrolling | PASS | Independent sidebar/transcript scroll, auto-stick to bottom, “Latest” jump button |
| 23 | Gestures | PARTIAL | Drag & drop uploads, touch targets, scroll-snap carousel; no swipe-to-dismiss rows |
| 24 | Keyboard shortcuts | PASS | ⌘K search, ⌘⇧O new chat, ⌘B sidebar, Enter/Shift+Enter, Escape stop/close, menu arrow keys |
| 25 | Cursor behaviour | PASS | Buttons/menus default pointer; disabled states `not-allowed` via primitive |

## Components & states

| # | Dimension | Result | Evidence |
| --- | --- | --- | --- |
| 26 | Component anatomy | PASS | Documented in COMPONENT_REGISTRY; composed from primitives |
| 27 | Variants | PASS | Buttons 6×4, badges 6, dialogs 3 sizes, sheets 3 sides, message roles |
| 28 | Loading states | PASS | Spinners, skeletons, upload progress, streaming dots/caret, image placeholders |
| 29 | Empty states | PASS | Sidebar, projects, images, apps, search, archive, settings lists |
| 30 | Error states | PASS | Inline generation error + retry, toast errors, not-configured notices, upload errors |
| 31 | Disabled states | PASS | Composer send, model selector during streaming, provider-less actions |
| 32 | Overlays | PASS | Dialogs, sheets, dropdowns, context menus, popovers, tooltips, toasts; portals and z-index tokens |
| 33 | Theming | PASS | Light/dark/system + runtime overrides + high contrast + font scale; e2e theme persistence |

## Application logic

| # | Dimension | Result | Evidence |
| --- | --- | --- | --- |
| 34 | Business logic | PASS | Engines own rules; tests cover send, stop, regenerate, edit, tools, delete, archive, share guard |
| 35 | State management | PASS | Observable stores + `useSyncExternalStore`; no duplicated state in UI |
| 36 | Navigation & routing | PASS | Path parser, pushState/popstate, deep links, catch-all Next route |
| 37 | API & data flow | PASS | Provider interfaces, SSE adapter, server proxy, tool loop |
| 38 | Persistence | PASS | Debounced snapshots, flush on pagehide/visibility, cross-tab events, reload tested |
| 39 | User flows | PASS | New chat → stream, project → create → chat, tool selection → result, image generate → delete, settings → theme |
| 40 | Edge cases | PARTIAL | Stop partial, provider error, empty response, missing providers, deleted project, duplicate tool ids, long text, mobile sheet. Not covered: offline network simulation, thousands of conversations |

## Cross-cutting results

| Area | Result | Notes |
| --- | --- | --- |
| Visual parity | BLOCKED | Reference page returns Cloudflare “Just a moment…”, no authenticated session available |
| Interaction parity | PARTIAL | Implemented from the documented feature inventory; verified against our test suite, not the live reference |
| Functional coverage | PASS | Core 32, adapters 9, components 9, e2e 21 (incl. 2 axe, 6 widths, RTL) |
| Reusability | PASS | Clean external project install, subpath imports, example app |
| Documentation | PASS | This repository’s docs set |
| Accessibility | PARTIAL | Automated axe only; no manual screen-reader session |
| Performance | PASS | Measured bundles and tree-shaking; no reference performance baseline |
