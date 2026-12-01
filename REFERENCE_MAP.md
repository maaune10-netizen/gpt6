# Reference Map

## Access attempt (2026-12-01)

Environment: Chrome 154 (headless) reachable through the reverse tunnel at `http://127.0.0.1:9222`, Playwright connecting with `chromium.connectOverCDP`.

Observed:

```text
GET /json/version        → Chrome/154.0.8037.92, Protocol 1.3
GET /json/list           → [] (no open tabs initially)
PUT /json/new?chatgpt.com→ tab created
navigate chatgpt.com     → title: "Just a moment..."
                           body text: "" (Cloudflare challenge)
```

Screenshot: `docs/evidence/reference-cloudflare.png`.

No cookies, session tokens, credentials or conversations were read or stored. No account data was modified. Because there is no authenticated session and the challenge page exposes no application DOM, **live inspection and pixel comparison of the reference were not possible**. This is recorded as BLOCKED, not as a pass.

## What was still produced

- The 40-dimension audit framing and the internal design system specification (see PARITY_AUDIT, DESIGN_SYSTEM).
- Structural behaviour implemented from the master requirement inventory and verified against our own test suite.
- Measurements of our implementation at fixed viewports (screenshots in `docs/evidence/`).
- Token values are a documented interpretation, not values extracted from the blocked page.

## Screenshot set

| File | What it shows | Viewport |
| --- | --- | --- |
| `app-welcome.png` | Empty chat, sidebar, suggestions, composer | 1280×800 |
| `app-chat.png` | Streamed answer with a table | 1280×800 |
| `app-shared-view.png` | Read-only shared conversation | 1280×800 |
| `app-archive.png` | Archived chats with restore/delete | 1280×800 |
| `app-memory-settings.png` | Memory management in Personalization | 1280×800 |
| `docs-primitives.png` | Live primitives gallery | 1280×900 |
| `app-tool-call.png` | Tool selected, tool result, assistant answer | 1280×800 |
| `app-project.png` | Project view with instructions/files/chats | 1280×800 |
| `app-images.png` | Image prompt, style chips, generated image card | 1280×800 |
| `app-settings-dark.png` | Dark appearance settings | 1280×800 |
| `app-mobile.png` | Mobile welcome and composer | 390×844 |
| `docs-rich-content.png` | Rich Content blocks in the playground | 1280×900 |
| `docs-composer.png` | Live composer example | 1280×900 |
| `clean-install-chat.png` | External clean project running the library | 1280×800 |
| `clean-install-composer.png` | Standalone composer in the clean project | 1280×800 |
| `reference-cloudflare.png` | Blocked reference session | — |

## Reproducing the attempt

```bash
curl http://127.0.0.1:9222/json/version
# open a tab and inspect title/body with Playwright connectOverCDP
```

If an authenticated, challenge-free session becomes available, the next step is a fixed-viewport capture script comparing computed styles for: sidebar, composer, user/assistant message, menus and settings. The library already exposes deterministic demo data and screenshots at 390/1280 for that comparison.

## Reference hygiene

- No brand logos, fonts or proprietary assets are shipped. The demo uses a generated “AI” mark.
- No reverse-engineered private APIs; only authorised UI inspection was attempted.
- The app is presented as an independent library, not as a clone identity.
