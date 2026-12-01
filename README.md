# AI Experience

A reusable React library for building AI chat experiences: design tokens, accessible primitives, headless engines, provider adapters, a complete application shell, a CLI, a demo app and a live documentation playground.

**Build once. Reuse everywhere.**

> Status: `0.1.0`, unreleased. Every claim in this repository is backed by a check listed in [TEST_REPORT.md](./TEST_REPORT.md) or an item in [KNOWN_GAPS.md](./KNOWN_GAPS.md). The reference application could not be visually diffed in this environment (Cloudflare challenge on the provided browser session); see [REFERENCE_MAP.md](./REFERENCE_MAP.md).

## What is in the box

| Layer | Package | Contents |
| --- | --- | --- |
| Design tokens | `@ai-experience/tokens` | CSS variables, light/dark themes, Tailwind preset, typography/spacing/radius/shadow/motion/z-index scales |
| Primitives | `@ai-experience/primitives` | 30+ accessible components on Radix UI: buttons, inputs, dialogs, menus, tooltips, toasts, tabs, progress, file/image cards, empty/error states |
| Headless logic | `@ai-experience/core` | Chat engine (streaming, abort, regenerate, branches, tools), projects, images, apps, voice, search, settings, registries, Rich Content Protocol, provider interfaces |
| Experience UI | `@ai-experience/react` | `AIExperience`, app shell, sidebar, composer, message list, rich renderer, projects, apps, images, voice, search, settings |
| Adapters | `@ai-experience/adapters` | Local storage persistence, deterministic demo LLM, OpenAI-compatible streaming, browser STT/TTS, demo image renderer |
| CLI | `ai-experience` | `init`, `add`, `list`, `doctor` with a component registry |

## Quick start

```tsx
import { AIExperience } from "@ai-experience/react";
import "@ai-experience/react/styles.css";

export default function App() {
  return (
    <AIExperience
      providers={{ llm: myProvider, persistence: myStorage }}
      theme="system"
      features={{ projects: true, images: true, apps: true, voice: true, search: true }}
    />
  );
}
```

Import one component instead of the full experience:

```tsx
import { ChatComposer } from "@ai-experience/react/composer";

<ChatComposer onSubmit={({ text, attachments, toolIds }) => send({ text, attachments, toolIds })} />;
```

Use the engines without React:

```ts
import { createChatEngine, createProjectEngine, createToolRegistry } from "@ai-experience/core";

const chat = createChatEngine({ provider, tools });
chat.subscribe(render);
await chat.send({ text: "Hello" });
```

Custom theme:

```tsx
<AIExperience
  providers={{ llm }}
  theme={{ colors: { accent: "#2563eb" }, radius: "12px" }}
/>
```

Styles are one import: `@ai-experience/react/styles.css` (Tailwind utilities compiled from the library sources, KaTeX fonts included, themeable through CSS variables).

## Features

- Archive page with restore/permanent delete; provider-backed memory with conditional prompt injection.
- Chat engine: streaming, stop, retry, regenerate, message editing, branch navigation, tool calls and results, attachment-aware context, error states, persistence.
- Composer: auto-resize, Enter/Shift+Enter, drag & drop, paste, file validation and upload progress, attachments preview, tool picker, drafts, dictation, RTL, mobile layout.
- Rich Content Protocol: markdown, code with copy, tables, SVG charts, images and galleries, sources, file cards, cards, forms, progress, search results, collapsible sections, tool results, custom blocks. Validated with Zod; raw HTML is never executed.
- Three-dot menu system: declarative items shared by dropdown and right-click menus, nested submenus, destructive actions, keyboard navigation, confirmation dialogs (Radix).
- Projects: instructions, files, colour, project-scoped chats, project context injection.
- Apps and tools: registries, connection states, permissions display; connections are never simulated without a provider.
- Voice: dictation, TTS, realtime state machine, orb UI, not-configured states.
- Search: local ranking provider plus a provider interface; ⌘K dialog.
- Settings that change behaviour: theme, language/direction, font size, reduced motion, contrast, instructions, memory flag, notifications, sharing controls, voice, account.

## Repository layout

```text
apps/
  demo/          Next.js demo (full experience, offline provider, API proxy route)
  docs/          Next.js documentation + live playground
packages/
  tokens/        design tokens + Tailwind preset
  primitives/    accessible UI kit (per-component subpath exports)
  core/          headless engines, protocols, providers
  react/         experience components (per-system subpath exports)
  adapters/      concrete providers
  cli/           install/compose CLI
examples/
  composer-only/ standalone Vite app: one composer + renderer, own design language
tests/e2e/       Playwright functional, a11y and mobile suites
docs/            screenshots and evidence
```

## Commands

```bash
pnpm install
pnpm build          # all packages and apps
pnpm typecheck
pnpm lint
pnpm test           # Vitest (core + react component tests)
pnpm test:e2e       # Playwright (demo, docs, a11y, mobile)
pnpm dev            # demo on :3188, docs on :3288
```

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — layers, engines, data model, decisions.
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) — tokens and component states.
- [COMPONENT_REGISTRY.md](./COMPONENT_REGISTRY.md) — every public component.
- [FEATURE_REGISTRY.md](./FEATURE_REGISTRY.md) — feature-by-feature status and evidence.
- [REFERENCE_MAP.md](./REFERENCE_MAP.md) — reference exploration and its limits.
- [PARITY_AUDIT.md](./PARITY_AUDIT.md) — the 40 inspection dimensions.
- [INTERACTION_MATRIX.md](./INTERACTION_MATRIX.md) — interaction states per surface.
- [PROVIDER_GUIDE.md](./PROVIDER_GUIDE.md) — provider contracts and server proxy.
- [CLI_GUIDE.md](./CLI_GUIDE.md) — registry and clean-install workflow.
- [TEST_REPORT.md](./TEST_REPORT.md) — commands, counts and clean-install proof.
- [PERFORMANCE_REPORT.md](./PERFORMANCE_REPORT.md) — measured bundle sizes.
- [KNOWN_GAPS.md](./KNOWN_GAPS.md) — what is not implemented or not verified.
- [TECHNOLOGY_STACK.md](./TECHNOLOGY_STACK.md), [SKILLS_REGISTRY.md](./SKILLS_REGISTRY.md), [CHANGELOG.md](./CHANGELOG.md).

## Security

- The reference browser session is used for inspection only; no cookies, tokens, credentials or personal conversations are stored or copied.
- API keys belong on a server. The demo ships a proxy route (`apps/demo/src/app/api/chat/[...path]/route.ts`) and never exposes a key to the client.
- Rich content is rendered from a validated schema; no `dangerouslySetInnerHTML` for untrusted model output. SVG diagrams are rendered through `<img>` data URLs.
- App connections require an `ApplicationsProvider`; without one the UI explains that integrations are not configured.

## License

MIT for this repository. Dependency licenses are listed in [LICENSES.md](./LICENSES.md). The library does not ship third-party brand assets.
