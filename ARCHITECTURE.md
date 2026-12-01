# Architecture

## Goals

1. A reusable library, not an application: every system is importable and testable on its own.
2. Four replaceable layers: design tokens → headless engines → experience components → providers.
3. No framework lock-in in library packages. Next.js is used only by the demo and documentation apps.
4. Honest capability reporting: features that require a backend expose an interface and a visible not-configured state.

## Layer graph

```mermaid
flowchart BT
  tokens["@ai-experience/tokens"]
  primitives["@ai-experience/primitives"]
  core["@ai-experience/core"]
  react["@ai-experience/react"]
  adapters["@ai-experience/adapters"]
  cli["ai-experience CLI"]
  demo["apps/demo (Next.js)"]
  docs["apps/docs (Next.js)"]
  example["examples/composer-only (Vite)"]

  primitives --> tokens
  react --> primitives
  react --> core
  adapters --> core
  demo --> react
  demo --> adapters
  docs --> react
  docs --> primitives
  example --> react
  cli -.-> react
```

`@ai-experience/react` has no Next.js imports. The only Node-only packages are the CLI and the demo's server route. Subpath exports (`@ai-experience/react/composer`, `@ai-experience/primitives/menu`, `@ai-experience/core/branches`, …) keep optional systems out of the bundle graph.

## Packages

| Package | Responsibility | Public surface |
| --- | --- | --- |
| `tokens` | Design decisions as data + CSS variables + Tailwind preset | token objects, `themes`, `styles.css`, preset |
| `primitives` | Accessible visual components (Radix + Tailwind) | per-module subpaths and a barrel |
| `core` | Domain types, engines, protocols, provider interfaces | `createExperience`, `createChatEngine`, `createProjectEngine`, registries, rich schema, `ChatEngine`, `ProjectEngine`, `ImageEngine`, `AppEngine`, `VoiceEngine`, `SettingsStore`, `LocalSearchProvider`, `MemoryPersistence`, test provider |
| `react` | Experience composition and UI systems | `AIExperience`, `ExperienceProvider`, hooks, shell, sidebar, composer, chat UI, rich renderer, menus, projects, apps, images, voice, search, settings |
| `adapters` | Concrete integrations | local storage persistence, demo LLM, OpenAI-compatible SSE provider, browser STT/TTS, demo image provider |
| `cli` | Install and compose | `init`, `add`, `list`, `doctor` |

## Composition root: `Experience`

`createExperience({ providers, models, tools, apps, settings, systemPrompt })` builds:

```text
Experience
├── chat: ChatEngine          (provider, tools, models, project lookup, persistence callback)
├── projects: ProjectEngine   (persistence callback)
├── images: ImageEngine       (image provider, persistence callback)
├── apps: AppEngine           (applications provider, registered app definitions)
├── settings: SettingsStore   (persistence callback)
├── voice: VoiceEngine        (stt/tts/realtime providers)
├── menus: ContextMenuEngine  (declarative menu definitions)
├── tools: Registry<ToolDefinition>
├── models: Registry<ModelDefinition>
├── search: SearchProvider    (local provider by default)
└── providers: ExperienceProviders
```

The composition root owns persistence. Engines call `scheduleSave`; `save()` writes one `PersistedState` snapshot. This avoids engines clobbering each other's slices. Saves are debounced (180–250 ms) and flushed on `pagehide`, `visibilitychange` and explicit `flush()` so a reload during navigation cannot lose the last change.

## Chat engine

State is a plain observable store (`getState`, `subscribe`, `setState`); React binds to it with `useSyncExternalStore`.

- Messages form a tree through `parentId`. `Conversation.activeLeafId` selects the visible path; `messagePath` walks to the root. Regeneration creates a sibling, never mutates history.
- Streaming is provider-driven: `LLMProvider.stream(request)` returns an `AsyncIterable<LLMEvent>`. Events: `delta`, `reasoning`, `tool-call`, `sources`, `rich`, `usage`, `done`, `error`.
- Every generation owns an `AbortController`. `stop()` aborts; partial content is retained and marked `stopped`.
- Tool calls: the engine executes tools registered with `execute`, appends a `tool` message, sets it as the active leaf so the result is visible, and re-invokes the provider with the tool result (max 3 rounds). Tools without an executor surface an explicit error instead of pretending to run.
- Context building (`buildContextMessages`) merges the system prompt, project instructions, project file names, selected tools, user settings, and the visible message path. Attachments are described to the provider with name, MIME type, size and URL. Enabled memories from a `MemoryProvider` are injected as system context when the settings flag is on.
- Errors become message state (`status: "error"`) with an inline retry, and a conversation-level error state.

Data model highlights:

```ts
Message { id, conversationId, role, content, rich?, sources?, attachments?, toolCalls?,
          status, error?, parentId, modelId?, usage?, meta? }
Conversation { id, title, messages[], activeLeafId, projectId?, pinned?, archived?,
               modelId?, draft?, shared? }
Project { id, name, instructions?, color?, icon?, files[], shared? }
```

## Rich Content Protocol (RCP)

`@ai-experience/core/rich/schema` defines a Zod union of blocks: `markdown`, `code`, `table`, `chart`, `image`, `image-group`, `sources`, `file`, `card`, `form`, `progress`, `search-results`, `diagram`, `collapsible` (recursive), `tool-result`, `custom`. `parseRichContent` returns valid blocks plus per-index errors; invalid blocks are dropped, never rendered. `RichContent` maps each block to a component; custom blocks require an explicit renderer and fall back to a labelled placeholder.

## Routing

`parsePath` maps paths to routes (`/`, `/c/:id`, `/projects`, `/projects/:id`, `/images`, `/apps`, `/settings/:section`, `/share/:token`). The Next demo uses a catch-all segment so deep links work. `ExperienceProvider` accepts an `onNavigate` hook and syncs with `pushState`/`popstate`; a host app can replace routing entirely.

## Theming

Tokens are CSS custom properties on `:root`/`.dark`, consumed by the Tailwind preset and components. The provider resolves `light | dark | system` (following settings when the prop is `"system"`), applies token overrides, and exposes accessibility classes (`ax-reduce-motion`, `ax-contrast`, font-size scale). Because overrides are runtime CSS variables, no rebuild is needed.

## Error and empty states

- Missing provider → visible “not configured” explanation and disabled actions (voice, images, apps, sharing).
- Provider failure → inline error with retry; toast for transient operations.
- Empty lists → `EmptyState` with a next action.
- Loading → skeletons/spinners in lists, progress in uploads, streamed text caret.

## Key decisions

| Decision | Rationale | Alternative rejected |
| --- | --- | --- |
| Dependency-free observable store in `core` | Engines usable in React, Vue, workers, Node; no state-library lock-in | Zustand inside core (would couple consumers) |
| Tree-shaped messages | Regeneration/branching without duplicating history | Flat arrays with index juggling |
| Zod-validated rich blocks | Safe rendering and forward-compatible protocol | Rendering HTML/markdown-only |
| Radix primitives | Correct focus management, portals, keyboard semantics | Hand-rolled menus/dialogs |
| Tailwind + CSS variables | Consumer theming without rebuilding; one stylesheet | CSS-in-JS runtime cost |
| Subpath builds + `sideEffects` | Composer-only bundle stays small (measured) | One monolithic bundle |
| Persistence owned by `Experience` | Single consistent snapshot, cross-tab events | Each engine writing its own key |
| Server proxy for LLM keys | Keys never reach the browser | Client-side API keys |

## Extension points

- `LLMProvider`, `ImageProvider`, `STTProvider`, `TTSProvider`, `RealtimeVoiceProvider`, `StorageProvider`, `SearchProvider`, `ApplicationsProvider`, `ShareProvider`, `PersistenceAdapter`, `ToolsProvider`, `EmbeddingProvider`.
- Registries: `models`, `tools`, `apps` (at runtime, no component edits).
- Menus: `ContextMenuEngine.register` or pass `MenuItem[]` to `MenuRenderer`.
- Rich content: `components` prop for `custom` blocks.
- Routing/theme/features: provider props.
