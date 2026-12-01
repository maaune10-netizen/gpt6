# Provider Guide

Providers are injected at the composition root. Swapping a provider never requires touching components.

```ts
interface ExperienceProviders {
  llm: LLMProvider;                 // required
  persistence?: PersistenceAdapter;
  storage?: StorageProvider;
  search?: SearchProvider;
  images?: ImageProvider;
  stt?: STTProvider;
  tts?: TTSProvider;
  realtimeVoice?: RealtimeVoiceProvider;
  applications?: ApplicationsProvider;
  share?: ShareProvider;
  memory?: MemoryProvider;
  auth?: AuthenticationProvider;
}
```

## LLM

```ts
interface LLMProvider {
  id: string;
  stream(request: LLMRequest): AsyncIterable<LLMEvent>;
  listModels?(): Promise<ModelDefinition[]>;
}
```

`LLMRequest` includes messages, model id, reasoning level, tools, temperature, system prompt and an `AbortSignal`. Implementations must stop when the signal aborts.

Events:

| Event | Meaning |
| --- | --- |
| `delta` | Text chunk appended to the assistant message |
| `reasoning` | Optional reasoning stream (rendered separately when a UI consumes it) |
| `tool-call` | `{ id, name, arguments }`; the engine executes and re-prompts |
| `sources` | Citations attached to the message |
| `rich` | Rich Content blocks |
| `usage` | Token accounting |
| `done` | Successful completion |
| `error` | Message surfaced inline; `retryable` hint |

### Included adapters

- `createDemoProvider({ delayMs, responses })` — deterministic offline provider, clearly labelled demo. It can emit a tool call so the tool loop is testable without a backend.
- `createOpenAICompatibleProvider({ baseUrl, apiKey?, headers?, fetchImpl? })` — SSE streaming for `/chat/completions`, tool-call assembly, usage parsing.

### API key handling

Never ship a secret to the browser. The demo includes a server route:

```ts
// apps/demo/src/app/api/chat/[...path]/route.ts
const upstream = await fetch(`${base}/chat/completions`, {
  headers: { authorization: `Bearer ${process.env.AI_EXPERIENCE_LLM_API_KEY}` },
  body: await request.text(),
});
return new Response(upstream.body, { headers: { "content-type": "text/event-stream" } });
```

Point the client provider at `/api/chat`:

```ts
createOpenAICompatibleProvider({ baseUrl: "/api/chat" });
```

Environment:

```text
AI_EXPERIENCE_LLM_BASE_URL=https://opencode.ai/inference/go/openai/v1
AI_EXPERIENCE_LLM_API_KEY=...
NEXT_PUBLIC_AI_EXPERIENCE_LLM=1
```

During this session the supplied OpenCode Go key was rejected by the upstream (`authentication_error: Invalid credential`, `401` on `/usage`), so the demo defaults to the offline provider. The proxy wiring is in place; with a valid key, set the flag above. This is recorded in KNOWN_GAPS.

## Persistence

```ts
interface PersistenceAdapter {
  id: string;
  load(): Promise<PersistedState | null>;
  save(state: PersistedState): Promise<void>;
  clear?(): Promise<void>;
  subscribe?(listener: (state: PersistedState) => void): () => void;
}
```

`PersistedState` carries conversations (with message trees), projects, settings, profile, models, images and a version. `Experience` debounces saves, flushes on `pagehide`/`visibilitychange`, and listens for cross-tab updates. `createLocalStoragePersistence` is SSR-safe and version-aware. For a backend, implement the same interface and validate ownership server-side — never trust `conversationId` from the client for authorization.

## Storage

```ts
interface StorageProvider {
  upload(file: File | Blob, options?: { onProgress; signal }): Promise<StoredFile>;
  remove(key: string): Promise<void>;
  getUrl(key: string): Promise<string | null>;
}
```

Composer uploads use progress callbacks; failures mark the attachment and keep it removable. Without a storage provider, files are attached locally with an object URL (preview only) and clearly not uploaded.

## Search

`SearchProvider.search({ text, projectId?, includeArchived?, limit? })` returns `{ conversationId, title, snippet, score, updatedAt }`. `LocalSearchProvider` tokenises, weights title matches, ignores stop words and archived chats by default.

## Images

`ImageProvider.generate({ prompt, count, size, references, signal })` returns image URLs and optional revised prompts. `ImageEngine` stores job state, supports cancel/retry/remove and marks a missing provider as an explicit error.

## Voice

- `STTProvider.start({ language, onPartial, onFinal, onError })` → `{ stop }`.
- `TTSProvider.speak(text, { voiceId, signal })` + `cancel()`.
- `RealtimeVoiceProvider.connect(handlers)` → `{ sendAudio, interrupt, close }`.

`VoiceEngine` is a state machine (`idle → connecting → listening → thinking → speaking → interrupted/error`) with mute and interrupt. The UI never claims audio is working when the corresponding provider is missing.

## Applications

`ApplicationsProvider` handles listing, connections, connect/disconnect and optional OAuth start. The UI renders connection state and permissions; with no provider, Connect is disabled and a notice explains why. Demo connections are never faked.

## Share

`ShareProvider` creates and revokes public links. The demo wires a localStorage-based provider whose URLs are local-instance links, labelled as such; production requires a backend that authorises reads.

## Memory and authentication

`MemoryProvider` exposes `add`, `list`, `remove` and optional `search` over `MemoryRecord`s. When the settings memory flag is on, `Experience` loads the provider list and the chat engine injects enabled records into the system prompt. The demo stores memories in `localStorage`; extraction from conversations remains manual. `AuthenticationProvider` owns `getUser`, `signOut` and an optional `signIn`; the demo runs as a guest profile, so no login is faked.

## Test providers

`createTestProvider` (core) and `MemoryPersistence` exist for deterministic tests and playgrounds. They are named `test`/`demo` and documented as such; they are never presented as production results.

## Checklist for a new provider

1. Implement the interface; keep `id` stable.
2. Honour `AbortSignal`.
3. Surface errors as typed events/errors, not silent fallbacks.
4. Add a test with a fake transport.
5. Document the deployment requirement (server proxy, OAuth redirect, CORS).
