# Design System

The system is measured from the reference experience where possible and implemented as tokens + primitives. The reference session was blocked by a Cloudflare challenge, so spacing/typography values are our documented interpretation rather than extracted pixel values (see [REFERENCE_MAP.md](./REFERENCE_MAP.md)).

## Color tokens

All colors are CSS variables, overridden by the `.dark` class.

| Token | Light | Dark | Usage |
| --- | --- | --- | --- |
| `--ax-bg` | `#ffffff` | `#212121` | App background |
| `--ax-bg-elevated` | `#ffffff` | `#2f2f2f` | Dialogs, menus |
| `--ax-surface` | `#f9f9f9` | `#171717` | Sidebar, panels |
| `--ax-surface-hover` | `#ececec` | `#2f2f2f` | Hover |
| `--ax-surface-active` | `#e3e3e3` | `#3a3a3a` | Pressed/selected |
| `--ax-fg` | `#0d0d0d` | `#ececec` | Primary text |
| `--ax-fg-muted` | `#5d5d5d` | `#afafaf` | Secondary text |
| `--ax-fg-subtle` | `#6b6b6b` | `#a3a3a3` | Tertiary/hints (contrast-checked) |
| `--ax-border` | `#e5e5e5` | `rgba(255,255,255,.15)` | Dividers, inputs |
| `--ax-accent` | `#0d0d0d` | `#ffffff` | Primary action |
| `--ax-accent-fg` | `#ffffff` | `#0d0d0d` | On accent |
| `--ax-bubble` | `#f4f4f4` | `#303030` | User message bubble |
| `--ax-composer-bg` | `#ffffff` | `#303030` | Composer surface |
| `--ax-link` | `#0b57d0` | `#7ab8ff` | Links |
| `--ax-danger` / `--ax-success` / `--ax-warning` | `#d92d20` / `#12805c` / `#b45309` | `#ff6b6b` / `#4ade80` / `#fbbf24` | States |

## Typography

- Sans stack: `ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif`.
- Mono stack: `ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas`.
- Conversation text: 16 px / 28 px (`text-ax-lg leading-7`). UI text: 13–15 px. Small labels: 11 px.
- Weights: 400, 500, 600, 700. Headings in messages: 1.5/1.3/1.1 rem at 600.
- Settings expose a font-size scale (`sm | base | lg`) applied through `.ax-text-*` classes on the root.

## Spacing

4 px base (`space-1`), with 2/6 px half steps. Layout constants:

- Sidebar: 260 px expanded, mobile sheet `min(85vw, 320px)`.
- Content width: 768 px (`--ax-content-width`), customisable through the theme.
- Composer max width matches content; 16 px gutters on mobile, 32 px on desktop.
- Header row: 48 px; composer: ~60 px (single row) + attachment strip.

## Radius

`xs 4`, `sm 6`, `md 10`, `lg 14`, `xl 18`, `2xl 24`, `3xl 28`, full 9999. User bubbles use 22 px, composer 28 px, menus/dialogs 12–16 px.

## Shadows

- popover: `0 4px 16px rgb(0 0 0 / .10), 0 0 0 1px rgb(0 0 0 / .04)`
- dialog: `0 16px 48px rgb(0 0 0 / .18), 0 0 0 1px rgb(0 0 0 / .05)`
- composer: `0 2px 12px rgb(0 0 0 / .06)`
Dark equivalents raise opacity and add a hairline highlight.

## Motion

Durations 80/120/180/260/400 ms; easing `cubic-bezier(0.2, 0, 0, 1)` and `cubic-bezier(0.16, 1, 0.3, 1)`. Named animations: fade-in, scale-in, slide-up, shimmer, blink, pulse-ring. `prefers-reduced-motion` is honoured globally, and the settings toggle adds `.ax-reduce-motion`.

## Z-index

`base 0`, `raised 10`, `sticky 1100`, `overlay 1200`, `modal 1300`, `popover 1400`, `toast 1500`, `tooltip 1600`. Values are tokens so overlays from different systems cannot interleave incorrectly.

## Primitives

Buttons (6 variants × 4 sizes + icon), Input, Textarea (auto-resize), Label, Checkbox, RadioGroup, Switch, Slider, Select, Dropdown menu, Context menu, Popover, Tooltip, Hover card, Dialog, Alert dialog/Confirm, Sheet, Tabs, Accordion, Collapsible, Avatar, Badge, Skeleton, Spinner, Progress, Toast, Separator, ScrollArea, SearchInput, EmptyState, ErrorState, FileCard, ImageCard.

Every primitive defines hover, focus-visible, active/pressed, disabled and (where relevant) loading/error states. Menus and dialogs use Radix focus management; `Escape` closes, arrow keys navigate, focus returns to the trigger.

## Component composition rules

1. High-level systems never re-implement a control; they use primitives.
2. Colors come from tokens, never hard-coded hex in feature code (SVG chart palettes use `--c1…--c6` with fallbacks).
3. Layout is utility-first Tailwind; bespoke CSS is limited to prose typography, syntax highlighting tokens and KaTeX/caret details.
4. All interactive elements have an accessible name; icon-only controls require a `label`.
5. Menus are declarative data (`MenuItem[]`), shared by dropdown and right-click surfaces.

## RTL and language

`dir` is derived from settings (`ar` → RTL) or an explicit `direction` prop. Layout uses logical properties (`ms-`, `me-`, `border-e`, `inset-inline`) so menus, sidebar and composer mirror correctly. Mixed-direction text uses `unicode-bidi` defaults and `text-start` alignment.

## Accessibility

- Focus-visible rings use `--ax-focus` with offset.
- Dialogs/sheets/menus are Radix-based: focus trap, aria roles, escape, outside click.
- Landmarks: sidebar `aside`, main content, navigation, `role="log"` for the transcript.
- Live regions: streaming assistant messages set `aria-live="polite"`.
- Contrast: `--ax-fg-subtle` was raised from `#8f8f8f` to `#6b6b6b` after axe flagged the hint text.
- Automated axe checks run on welcome, conversation and settings screens in the e2e suite (WCAG 2 A/AA tags).
