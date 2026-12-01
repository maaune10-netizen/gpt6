# Component Registry

All components are React 19 client components. Import paths use the published subpaths; the root barrel also exports everything.

## Primitives — `@ai-experience/primitives/<module>`

| Component | Module | Key props / behaviour | States |
| --- | --- | --- | --- |
| `Button` | `button` | `variant: primary/secondary/outline/ghost/danger/link`, `size: sm/md/lg/icon`, `loading`, `asChild` | hover, focus-visible, active, disabled, loading |
| `IconButton` | `button` | requires `label`; sizes sm/md/lg | same as Button |
| `Input`, `Textarea`, `Label` | `input` | `Textarea` supports `autoResize`, `maxRows` | focus, disabled, invalid via `aria-invalid` |
| `Checkbox` | `controls` | Radix, indeterminate | checked, unchecked, indeterminate, disabled |
| `RadioGroup`, `RadioGroupItem` | `controls` | arrow-key navigation | selected, focus, disabled |
| `Switch` | `controls` | Radix, labelled by caller | on/off, focus, disabled |
| `Slider` | `controls` | single thumb | focus, disabled |
| `ButtonGroup` | `controls` | attached or spaced groups | focus-within |
| `Toggle` | `controls` | `pressed`, `variant`, `size`; sets `aria-pressed` | pressed, hover, focus, disabled |
| `ToggleGroup`, `ToggleGroupItem` | `controls` | single/multiple, controlled or uncontrolled, arrow-key roving focus | pressed, focus, disabled |
| `SegmentedControl` | `controls` | single-choice options built on `ToggleGroup` | selected, focus, disabled |
| `Select*` | `menu` | trigger/content/item/label/separator | open, focus, disabled |
| `DropdownMenu*` | `menu` | item, checkbox item, radio item, submenu, label, separator, shortcut | open, focus, disabled, destructive |
| `ContextMenu*` | `menu` | same anatomy for right click | open, focus, disabled |
| `Popover*`, `HoverCard*` | `overlays` | anchored content | open, focus |
| `TooltipProvider`, `SimpleTooltip` | `overlays` | `SimpleTooltip` degrades to children when no provider | open |
| `Dialog*` | `dialog` | overlay, content (sm/md/lg), header/footer/title/description | open, focus trap, escape |
| `ConfirmDialog` | `dialog` | title, description, destructive confirm | open |
| `AlertDialog*` | `dialog` | Radix alert dialog | open |
| `Sheet` | `dialog` | side `left/right/bottom`, used for mobile nav | open |
| `Drawer` | `dialog` | labelled side drawer, sm/md/lg, description and footer | open, scroll, focus trap, escape |
| `Tabs*`, `Accordion*`, `Collapsible*` | `display` | Radix semantics | open/active, focus |
| `Avatar*` | `display` | image + fallback | fallback |
| `Badge` | `display` | default/accent/success/warning/danger/outline | — |
| `Skeleton`, `Spinner`, `Progress` | `display` | loading indicators | loading |
| `ToastProvider`, `useToast` | `toast` | safe no-op outside provider; max 4 visible | open, dismissed |
| `SearchInput` | `states` | clear button | focus, filled |
| `EmptyState`, `ErrorState` | `states` | icon/title/description/action; error has retry | empty, error |
| `FileCard`, `ImageCard`, `formatBytes` | `states` | file/image previews, remove action | upload progress, error |

## Experience — `@ai-experience/react/<module>`

| Component | Module | Description | Dependencies |
| --- | --- | --- | --- |
| `AIExperience` | root | Full experience: providers, shell, routing, features | react, core |
| `ExperienceProvider` | `provider` | Supplies the `Experience` instance, theme, direction, features, routing | core/experience |
| `ChatSidebar` | `sidebar` | New chat, search, images/apps/projects nav, grouped history, account menu, inline rename, menus | primitives, engines |
| `SidebarNav`, `NewChatButton`, `SidebarToggle` | `sidebar` | Sidebar sub-surfaces | primitives |
| `ChatView` | `chat` | Conversation header, model selector, transcript, composer, scroll-to-latest, share | composer, message |
| `SharedView` | root barrel | Read-only `/share/:token` transcript resolved by `ShareProvider.resolveShared` |
| `ArchivedPage` | root barrel | Archived chats list with restore and permanent delete |
| `ChatMessage` | `message` | User/assistant/tool messages, markdown, rich blocks, actions, feedback, branch controls, edit, error retry | rich renderer |
| `WelcomeScreen` | root barrel | Empty conversation with suggestions | primitives |
| `ModelSelector` | root barrel | Registry-driven model menu with reasoning submenu | primitives |
| `ReasoningSelector` | root barrel | Compact composer control for the current model’s reasoning levels | primitives, model registry |
| `ChatComposer` | `composer` | Textarea, attachments (progress/cancel/retry), drag/drop/paste, tools, connected-app picker, dictation, send/stop, drafts, optional standalone `storage` | primitives, core |
| `PlusMenu` | root barrel | Registry-driven tool picker + connected-app section | primitives |
| `RichContent` | `rich-content` | RCP renderer with custom block registry | primitives, core schema |
| `Markdown` | `markdown` | GFM, math (KaTeX), code highlighting, links | react-markdown |
| `CodeBlock` | root barrel | Copy button, language/filename, theme-aware tokens | primitives |
| `Chart` | root barrel | SVG bar/line/area/pie with legend and aria label | tokens |
| `MenuRenderer` | `menus` | Renders `MenuItem[]` as dropdown; `ContextMenuArea` for right click | primitives |
| `conversationMenuItems`, `projectMenuItems`, `messageMenuItems` | `menu_definitions` | Pure menu builders | core types |
| `NewProjectDialog` | `project-dialog` | Name, description, colour, icon, context toggle, validation | primitives |
| `ProjectsPage` | `projects` | Project grid, menus, empty state | engines |
| `ProjectView` | root barrel | Instructions, files, chats, share, delete | engines |
| `AppsPage` | `apps` | Directory, search, connect/disconnect, details, permissions | app engine |
| `ImagesPage` | `images` | Prompt, styles, reference uploads, gallery, lightbox, per-image menu, regenerate, download, delete, rotate/flip editor | image engine |
| `ImageEditorDialog` | `image-editor` | Canvas rotate/flip, reset, save-as-new-copy; cross-origin export error | primitives |
| `SettingsPage` | `settings` | 9 sections with behavioural controls | settings store |
| `SearchDialog` | `search` | ⌘K command palette + debounced chat/project search, arrow/Enter selection | search provider |
| `OnboardingTour` | `onboarding-tour` | Step list, target spotlight, Back/Next/Skip, Escape, focus on Next | primitives |
| `VoicePanel` | `voice` | Orb, status, transcript, mute, interrupt, end | voice engine |

## Hooks

| Hook | Purpose |
| --- | --- |
| `useExperience` / `useOptionalExperience` | Access the composition root (throw vs `null`) |
| `useEngineState` / `useOptionalEngineState` | `useSyncExternalStore` binding for engines |
| `useRegistryItems` | Stable registry snapshot for models/tools |
| `useExperienceUi` | Features, direction, theme, navigation, sidebar state |
| `useControllableState`, `useHotkey`, `useMediaQuery`, `useIsVisible`, `useLatest`, `composeRefs` | Shared UI utilities |

## Standalone guarantees

`ChatComposer`, `RichContent`, `MenuRenderer`, `ModelSelector` and all primitives are usable without the app shell. Toast and tooltips degrade safely when their providers are absent; `ChatComposer` falls back to no tools, no dictation and no uploads when no `ExperienceProvider` is present.

## Testing

- Core engines and protocols: 34 Vitest tests (`packages/core/test`).
- Components: 9 Testing Library tests covering composer submit/stop/disabled, message markdown/copy/error/branches, rich block rendering, menu actions.
- End-to-end: 25 Playwright tests covering chat, projects persistence, theme persistence, search, tools, images, sharing, archive restore, memory, cross-tab, data export, docs playground, mobile, six responsive widths, RTL and axe checks.
