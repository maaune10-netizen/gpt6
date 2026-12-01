# Known Gaps

Honest inventory of what is missing, limited, or unverified. Nothing here is silently mocked in the UI.

## Verification limits

1. **Reference parity is BLOCKED.** The provided browser session reaches `chatgpt.com` as a Cloudflare “Just a moment…” challenge with no DOM and no authenticated session. No pixel comparison, computed-style extraction or live interaction audit of the reference was possible. Visual values are a documented interpretation. Evidence: `docs/evidence/reference-cloudflare.png`, `REFERENCE_MAP.md`.
2. **No visual-regression baselines.** Screenshots exist for review, but no pixel-diff suite is committed. Fonts and dynamic demo content would make naive diffs noisy; a scoped baseline per component is the next step.
3. **No manual screen-reader audit.** Automated axe checks cover welcome, conversation and settings (WCAG 2 A/AA tags) with zero serious/critical issues, but VoiceOver/NVDA flows were not driven.
4. **Chromium only.** Playwright projects use Chromium (desktop + Pixel 7). Firefox/WebKit are not in CI.
5. **Network edge cases not automated.** Offline mode, slow 3G, request timeouts and retry backoff are implemented/represented in engine error paths but not exercised by an automated network-condition test.
6. **Scale not tested.** No virtualization; conversations with thousands of messages or sidebar entries were not benchmarked. The current implementation renders the visible path only, which bounds message count per conversation but not the history list.

## Provider-dependent

7. **Real model responses.** The demo defaults to the offline provider. The supplied OpenCode Go key was rejected upstream (`401 authentication_error: Invalid credential`), so the server proxy is wired but no live model call is proven here. Set `AI_EXPERIENCE_LLM_*` and `NEXT_PUBLIC_AI_EXPERIENCE_LLM=1` with a valid key.
8. **Sharing is local-only.** The demo's `ShareProvider` writes tokens to `localStorage`; links work only in the same browser and are labelled as such. No public backend.
9. **App OAuth not implemented.** `ApplicationsProvider` is an interface. Connect is disabled without it and never faked. Permissions are displayed, not enforced.
10. **Realtime voice** needs a provider; only browser dictation/TTS are wired. The orb shows states, but no audio session was tested with a realtime provider.
11. **Image editing/inpainting** and reference-image uploads are not implemented; generation, gallery, regenerate, download and delete are.
12. **Storage cancel/resume** is not exposed in the composer UI (progress, retry-by-remove and error states are).
13. **Memory** is a settings flag and type (`MemoryRecord`) without a MemoryProvider implementation; no memories are extracted or injected.
14. **Notifications** are in-app toasts only; no push/email.
15. **Authentication** is a guest profile; `signOut` is wired, no login UI.

## Feature limits

16. **Rich content:** Mermaid renders as source (no runtime), no maps, no editable document/canvas, no image carousel virtualization. Custom blocks require a renderer or show a labelled fallback.
17. **Apps/tools:** tool picker shows “Requires host integration” for tools without an executor; only `web_search` and `image_generation` have demo executors.
18. **Archive:** archived chats are restored from Settings; there is no archive page in the sidebar.
19. **Bulk delete** (“Delete all conversations”) has no confirmation dialog.
20. **Project sharing** shows a not-configured toast; project files are referenced by name in context, not parsed or embedded.
21. **i18n:** direction and Arabic demo strings exist; there is no complete translation catalogue for all UI strings.
22. **Settings persistence of sidebar state:** collapse state is session-local.
23. **No drag reorder** for chats or projects.
24. **No onboarding, upgrade, custom GPTs, tasks, automations, temporary-chat toggle, agents runtime.**
25. **Search** is local by default; no project-content search beyond conversation text and titles.

## Packaging and docs

26. Packages are **not published** to npm (explicitly out of scope). The CLI defaults to `^0.1.0` registry specs; local tarball mode is required until publishing.
27. The CLI writes example files; it does not rewrite user components or perform codemods.
28. Documentation is a Next.js app; no versioned docs site or search index.
29. No Storybook (playground substitutes). The playground documents selected components in depth; it does not yet render every variant/state of all 30 primitives or expose a props explorer.
30. Full-experience bundle is ~400 KB gzip because of markdown/KaTeX/highlighting; consumers can use subpaths or lazy-load systems. No library-level code splitting is imposed.
