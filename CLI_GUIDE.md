# CLI Guide

```bash
npx ai-experience init
npx ai-experience add composer
npx ai-experience list
npx ai-experience doctor
```

## Commands

| Command | Behaviour |
| --- | --- |
| `init` | Finds the project root, installs `@ai-experience/react`, `core` and `adapters` with the detected package manager, writes `ai-experience.json`, creates `src/ai-experience/theme.css`, and adds the stylesheet import to the entry file when one is found |
| `add <component>` | Resolves the registry entry and its includes, installs packages, writes example files (skipped if present), updates the config, ensures the CSS import |
| `list` | Prints the registry: name, title, description |
| `doctor` | Reports project name, package manager, configured components, and whether required packages are present |
| `--help`, `version` | Usage and version |

Options: `--cwd <path>`, `--dir <path>` (example destination), `--dry-run`, `--yes`.

## Registry

| Name | Title | Packages | Examples |
| --- | --- | --- | --- |
| `button` | Button | primitives, tokens | `button-example.tsx` |
| `composer` | Chat composer | react, core | `composer-example.tsx` |
| `projects` | Projects system | react, core | `projects-example.tsx` |
| `context-menu` | Context menus | react, core | `menu-example.tsx` |
| `rich-renderer` | Rich content | react, core | `rich-example.tsx` |
| `voice` | Voice | react, core (+ composer) | — |
| `full` | Full experience | react, core, adapters | `AIExperienceApp.tsx` |

Adding an entry means editing `packages/cli/src/registry.ts`; no component code changes.

## Distribution model

The library is distributed as NPM packages. Components are not copied from a demo app; `add` installs packages and writes **usage examples + configuration**, so upgrades are ordinary dependency upgrades. The registry exists for discoverability and scaffolding, not for vendoring internals.

## Offline/local development

`AI_EXPERIENCE_LOCAL_PACKAGES` points at a directory of packed tarballs:

```bash
pnpm build
for p in tokens core primitives react adapters cli; do (cd packages/$p && pnpm pack --pack-destination /tmp/ax-packs); done

AI_EXPERIENCE_LOCAL_PACKAGES=/tmp/ax-packs npx ai-experience init
```

This installs every tarball in one command so workspace-internal versions resolve without a registry. The CLI prints the exact installer invocation.

## Clean-project verification (executed)

1. Created `/tmp/ax-clean` with Vite + React 19 + TypeScript (no library code).
2. Ran `init` with local tarballs → 217 packages installed, config/theme/CSS import written.
3. Ran `add composer` → package installed, example created, config updated (`full, composer`).
4. Wrote an app that uses:
   - `AIExperience` with a custom tool, custom app, disabled features and theme overrides,
   - `ChatComposer` from `@ai-experience/react/composer` (standalone, no app shell),
   - `RichContent` from `@ai-experience/react/rich-content`,
   - `ProjectsPage` from `@ai-experience/react/projects` inside `ExperienceProvider`,
   - `createChatEngine`, `createProjectEngine`, `createToolRegistry` headlessly.
5. `tsc --noEmit` and `vite build` passed; preview smoke test sent a message, switched to the composer view, and the systems view without console errors.
6. `doctor` reported both required packages present.

Screenshots: `docs/evidence/clean-install-chat.png`, `clean-install-composer.png`.

## Safety notes

- The CLI never executes remote install scripts and never mutates git state.
- It only modifies `package.json` through the package manager and writes files under the configured example directory plus `ai-experience.json`.
- `--dry-run` prints the installer command and files without writing.
