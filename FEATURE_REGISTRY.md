# Feature Registry

Status meanings: **PASS** = implemented, exercised by automated tests in this repository; **PARTIAL** = implemented within a documented limitation; **BLOCKED** = cannot be verified here; **DEFERRED** = interface only.

| ID | Feature | Status | Evidence / notes |
| --- | --- | --- | --- |
| F-8.1 | Application shell | PASS | `AppShell` renders sidebar + main, independent scroll, responsive sheet; e2e mobile test |
| F-8.1a | Sidebar collapse + persistence | PARTIAL | Collapse toggles UI state; persistence of the collapse choice is session state, not stored in settings |
| F-8.2 | Sidebar system | PARTIAL | New chat, search, images, apps, projects, grouped chats, pinned group, inline rename, hover menus, account menu, empty state. No dedicated archive section (archived chats restored from Settings) |
| F-8.2a | Pinned conversations | PASS | `pinned` flag, “Pinned” group, pin/unpin menu |
| F-8.2b | Archived conversations | PASS | Archive/unarchive, dedicated `/archived` page with restore and permanent delete (confirmed); e2e archive flow |
| F-8.3 | Three-dot menus | PASS | Conversation/project/message menus built from `MenuItem[]`, shared by dropdown and right-click renderers; keyboard + escape handled by Radix |
| F-8.3a | Menu variants per context | PASS | Conversation, project, project-file, message, image and app menus; shared `MenuRenderer` handles outside-click, Escape and keyboard |
| F-8.4 | New chat experience | PASS | Welcome screen, suggestions, send creates conversation, URL updates, title derivation, history insertion, draft clear |
| F-8.5 | Message composer | PASS | Auto-resize, send/stop, Enter/Shift+Enter, paste, drag & drop, upload progress/errors/cancel/retry, previews, remove, tool chips, connected-app picker, reasoning-level selector, dictation, RTL, mobile, disabled |
| F-8.5a | Draft restoration | PASS | Draft saved per conversation and for “new chat”; restored on selection (in-memory for new chat) |
| F-8.6 | Plus menu & tools | PASS | Registry-driven tool picker, activation chips, tool execution loop, result message, failure chips; e2e tool test |
| F-8.7 | Chat engine | PASS | Streaming, abort, retry, regenerate, edit/branch, tool calls, context building, errors, persistence; core tests |
| F-8.8 | Message components | PARTIAL | Copy, edit, regenerate, feedback, read aloud, error retry, branch navigation, attachments, tool results. No per-message sharing backend; share acts on the conversation |
| F-8.9 | Rich response renderer | PARTIAL | Markdown, code, tables, charts, images/galleries, sources, files, cards, forms, progress, search results, collapsibles, tool results, custom blocks. Mermaid renders as source (no runtime); no maps/editable documents |
| F-8.9a | Streaming partial content | PASS | Renderer receives partial markdown/blocks; caret shown while streaming; stopped content kept |
| F-8.10 | Model selector | PASS | Registry-driven list, descriptions, badges, reasoning submenu, disabled state, per-conversation model, persisted default |
| F-8.11 | Projects system | PASS | Instructions, files, colour, icon, project chats, move/remove, delete, share marking; instructions/files injected into context |
| F-8.12 | New project dialog | PASS | Standalone `NewProjectDialog`, validation, colour/icon pickers, creation, navigation; e2e project test |
| F-8.13 | Images system | PARTIAL | Prompt/styles, reference-image uploads, generation states, gallery, lightbox, rotate/flip editor saving a copy, per-image menu (open/download/copy link/edit/regenerate/delete), provider interface. No inpainting |
| F-8.14 | Apps & integrations | PARTIAL | Directory, search, categories, details, permissions, connect/disconnect states, explicit not-configured state, composer app picker that adds connected-app tools. No OAuth implementation in-repo (interface only) |
| F-8.15 | Voice experience | PARTIAL | Engine state machine, orb UI, dictation via browser STT, TTS read-aloud, realtime provider interface, explicit not-configured toasts. Realtime voice requires a provider |
| F-8.16 | Search system | PASS | Local ranking provider (title > content, snippets, archived filter), ⌘K palette with commands, project-title matches and chat search, keyboard navigation, provider interface |
| F-8.17 | Files & attachments | PARTIAL | Upload with progress, abort/cancel, retry, size validation, previews, remove, standalone `storage` prop, session memory adapter, project files. No resume-after-reload |
| F-8.18 | Conversation management | PARTIAL | Rename, delete (confirm), archive/restore page, pin, share/revoke (local provider), read-only `/share/:token` view, move to project, delete-all confirmation; no drag reorder |
| F-8.19 | Account & settings | PASS | General, appearance, personalization (incl. memory), data controls, voice, notifications, security (session + JSON export), subscription (no fake billing), account, shortcuts, about; controls mutate engines and persist |
| F-8.19a | Settings affect behaviour | PASS | Theme, language/direction, font size, reduced motion, contrast, custom instructions, notification flags, voice flag, data controls |
| F-8.20 | Extended features | PARTIAL | ⌘K command palette (new/temporary chat, navigate, theme), temporary chats, and a reopenable spotlight onboarding tour. No automatic first-run tour, custom GPTs, agents, tasks, automations or upgrade flows |
| F-CLI | CLI & registry | PASS | `init/add/list/doctor`, local tarball mode, clean-project build; see CLI_GUIDE |
| F-DEMO | Demo application | PASS | Next.js app uses only public APIs; e2e suite drives it |
| F-DOCS | Documentation + playground | PASS | Live examples, primitives gallery, theme lab, embedded full experience; e2e docs suite |
| F-A11Y | Accessibility | PARTIAL | Axe: no serious/critical violations on welcome, conversation, settings; not a full manual screen-reader audit |
| F-I18N | Arabic/RTL | PARTIAL | Direction + persistence verified by e2e (Arabic select → RTL, reload); logical properties; no full translation catalogue |
| F-PERF | Performance | PASS | Measured bundles, subpath tree-shaking; see PERFORMANCE_REPORT |
| F-SEC | Security | PASS | No secrets in client code; validated rich blocks; server proxy route; CSP out of scope |

## Provider-dependent features

These work when the host supplies a provider; without one the UI says so:

| Capability | Provider |
| --- | --- |
| Real model responses | `LLMProvider` |
| Public share links | `ShareProvider` |
| Image generation | `ImageProvider` |
| Speech input/output/realtime | `STTProvider`, `TTSProvider`, `RealtimeVoiceProvider` |
| App connections | `ApplicationsProvider` |
| File storage | `StorageProvider` |
| Backend search | `SearchProvider` |
| Multi-user persistence | `PersistenceAdapter` |

## Not claimed

- Pixel-perfect parity with the reference UI. The reference session was blocked; see PARITY_AUDIT.
- Production authentication, multi-tenant authorization or billing.
- Real OAuth app integrations.
- Mermaid rendering, maps, editable document canvas.
- Mobile native apps.
