# Interaction Matrix

Keyboard values assume a desktop keyboard; touch describes mobile behaviour.

## App shell and sidebar

| Surface | Hover | Active | Focus | Keyboard | Touch / mobile | Motion |
| --- | --- | --- | --- | --- | --- | --- |
| New chat | Row highlight | Accent icon bubble | Ring | ⌘⇧O | Full-width tap target | — |
| Sidebar nav item | Row highlight | Selected surface | Ring | Tab/Enter | Tap | 120 ms colour |
| Conversation row | Shows ⋯, row highlight | Selected surface | Ring | Enter opens; ⋯ menu arrows | Tap opens; sheet closes | — |
| Conversation menu | Item highlight | — | Radix focus | ↑↓, Enter, Esc | Portaled menu | Scale-in 120 ms |
| Inline rename | — | Input focus | Input ring | Enter save, Esc cancel | On-screen keyboard | — |
| Account menu | Row highlight | — | Ring | ↑↓, Enter | Bottom-anchored menu | Scale-in |
| Sidebar toggle | Icon background | — | Ring | ⌘B | Opens sheet | — |
| Mobile sheet | — | — | Focus trap | Esc closes, Close button | Swipe-free; tap close | Fade |

## Composer

| Surface | Hover | Active | Focus | Keyboard | Touch | Other |
| --- | --- | --- | --- | --- | --- | --- |
| Textarea | — | — | Container border/focus ring | Enter sends, Shift+Enter newline, IME safe | Grows to max, scrolls | Auto-resize |
| Send | Accent hover | Pressed | Ring | Enter | 32 px circle | Disabled when empty |
| Stop | Accent | Pressed | Ring | Esc stops streaming | Same | Replaces send |
| Plus menu | Surface hover | Open state | Ring | ↑↓, Enter | Portaled menu | Tool checkmarks |
| Attach | Surface hover | — | Ring | Enter/Space | File picker | `accept` + size limit |
| Attachment preview | — | — | Remove button ring | Tab to remove | Tap remove | Progress bar, error text |
| Drag & drop | Entire composer highlights | — | — | — | — | “Drop files to attach” |
| Dictation | Surface hover | Recording state red | Ring | — | Browser mic permission | Toast when unconfigured |
| Voice mode | Surface hover | — | Ring | — | Opens voice sheet | Realtime provider check |

## Transcript and messages

| Surface | Hover | Active | Focus | Keyboard | Touch | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Message actions | Revealed on hover/focus | Feedback pressed state | Ring | Tab | Always available via menu | Copy, feedback, regenerate, read aloud, more |
| Branch nav | Revealed | Disabled at ends | Ring | Tab/Enter | Tap | Shows index/total |
| Edit user message | Revealed on hover | Textarea focus | Ring | Enter/Save, Esc/Cancel | Tap | Creates a branch |
| Code copy | Header button hover | Copied label | Ring | Enter | Tap | Clipboard fallback toast |
| Table | Row hover | — | — | Horizontal scroll | Horizontal scroll | Sticky header not implemented |
| Sources | Link underline | — | Ring | Enter | Tap | Opens new tab |
| Image | Zoom on hover | — | Ring | Enter opens lightbox | Tap opens lightbox | Esc closes |
| Form block | Field focus | Submit pressed | Ring | Tab/Enter | Native controls | Local submitted state |
| Scroll to latest | Button appears when scrolled away | — | Ring | Enter | Tap | Auto-stick when near bottom |

## Menus

| Behaviour | Implementation |
| --- | --- |
| Trigger | Three-dot button (label: “More options for …”) or right-click area |
| Geometry | Radix anchored, flips at viewport edges, min 220 px |
| Order | Rename → Share → Pin → Archive → Move/Remove → Delete |
| Icons | Lucide, 16 px, muted; danger item red |
| Submenus | “Move to project” with checked current project |
| Dismiss | Outside click, Esc, selecting an item |
| Keyboard | ↑↓ focus, → submenu, ← back, Enter select |
| Disabled | Missing conditions render disabled items rather than hiding silently |

## Settings

| Control | Behaviour |
| --- | --- |
| Theme radio | Updates settings, persists, applies class immediately |
| Language select | Updates settings; RTL for Arabic |
| Font size | Root class changes conversation typography |
| Reduce motion | Adds `.ax-reduce-motion`, disables transitions/animations |
| High contrast | Strengthens borders |
| Switches | Persist and are read by their consumers (not decorative) |
| Destructive actions | Explicit buttons and toasts; “Delete all” has no confirmation dialog (known gap) |

## Notifications

Toasts appear bottom-right, stack up to 4, auto-dismiss after 5 s, support an action, and are announced by Radix. Errors use the danger border and can be dismissed.

## Reduced motion and contrast

`prefers-reduced-motion` and the settings toggle suppress animations globally. Focus rings use a high-contrast token and 2 px offset; disabled controls reduce opacity and remove pointer events.
