# Changelog

## 0.1.0 — 2026-12-01

Initial unreleased build.

### Added

- Monorepo: tokens, primitives, core, react, adapters, CLI; Next.js demo and docs/playground; standalone Vite composer example.
- Design tokens (light/dark, typography, spacing, radius, shadows, motion, z-index) and Tailwind preset.
- 30+ accessible primitives built on Radix UI with subpath exports.
- Headless engines: chat (streaming, abort, regenerate, branches, tools, persistence), projects, images, apps, voice, settings, search, registries.
- Archived chats page with restore/permanent delete and a confirmed “delete all”.
- Read-only shared conversation view (`/share/:token`) resolved through a ShareProvider.
- Rich Content Protocol with Zod validation and 16 block types plus recursive collapsible/tool-result blocks.
- Experience layer: `AIExperience`, shell, sidebar, composer (attachments, tools, dictation, RTL), message UI, model selector, projects, apps, images, voice, search, settings.
- Provider interfaces and adapters: local storage, demo LLM, OpenAI-compatible SSE, browser STT/TTS, demo images.
- CLI: `init`, `add`, `list`, `doctor`, dependency resolution, local tarball mode.
- Documentation set and Playwright/Vitest suites.
- `validate:exports` package export checker (40 exports).
- Provider-backed memory: settings list/add/remove, injection into the system prompt when enabled.
- Primitives playground page (buttons, inputs, feedback, overlays, states, RTL preview).
- Security & subscription settings: session panel, JSON data export, and a disabled upgrade with no fake billing.
- Demo server proxy route for OpenAI-compatible providers (keys stay server-side).
- Primary/danger button tokens (hover, active, foreground, shadow) with WCAG-checked light/dark values; fixed a `tailwind-merge` collision where custom font sizes dropped the variant foreground.
- New primitives: `ButtonGroup`, `Toggle`, `ToggleGroup`, `SegmentedControl`, `Drawer`; added to the live playground.
- Composer: connected-app picker (app tools join the request), standalone `storage` prop, upload cancel via `AbortSignal`, and retry for failed uploads.
- Images: up to four reference-image uploads, and a per-image three-dot menu (open, download, copy link, regenerate, delete).
- `createMemoryStorageProvider` adapter (session object URLs, abort-aware) wired into the demo so attachments carry real file URLs.
- Temporary chats: entry in New-chat options, header badge, no sharing/move actions, excluded from sidebar order, chat persistence and data export; disappearing on reload by design.
- Offscreen transcript rows use `content-visibility: auto`; an automated 800-message conversation verifies deferred rendering and scroll reach.
- Chat sorting: Newest, Oldest and Title A–Z from the sidebar, stored in settings and applied across reloads.
- Three-dot menus for apps (details, docs, copy id) and project files (open, download, copy name, remove).
- Project text/markdown/JSON files are read on upload (8,000-char cap) and injected as `<file>` excerpts into the chat system prompt.
- ⌘K palette now combines commands (new/temporary chat, Images, Apps, Projects, Settings, Archived, theme) with chat search and unified arrow/Enter navigation.
- Composer reasoning selector: the active model’s reasoning levels are chosen inline; the header model menu keeps model selection only.
- Image editor: rotate/flip/reset on a canvas and save a new copy (`ImageEngine.addEdited`); the source image is untouched.
- ⌘K now includes matching projects (name/description) and opens them directly; `ReasoningSelector` and `ImageEditorDialog` are exported from the React root.
- Reopenable `OnboardingTour` with a spotlight on the composer/sidebar and keyboard dismissal; entry under the account menu.

### Verified

- 61 unit/component tests (core 37, adapters 11, react 13).
- 36 Playwright tests: functional, persistence, tools, images with references/menu, sharing, archive restore, memory, cross-tab, docs, button contrast in both themes, drawer/segmented controls, mobile, six widths, RTL, two axe scans.
- Clean external project: CLI init/add, standalone and full imports, typecheck, Vite build, preview smoke.
- Lint, typecheck and production builds for all 14 workspace tasks.

### Known limitations

See [KNOWN_GAPS.md](./KNOWN_GAPS.md). Notably: reference visual comparison blocked by Cloudflare; sharing local-only; OAuth/realtime voice/image editing require providers.
