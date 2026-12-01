import type {
  ImageProvider,
  ImageRequest,
  ImageResult,
  LLMEvent,
  LLMProvider,
  LLMRequest,
  RichBlock,
  STTProvider,
  TTSProvider,
} from "@ai-experience/core";

/* ------------------------------------------------------------------ */
/* Demo LLM — deterministic, clearly marked, never presented as real   */
/* ------------------------------------------------------------------ */

export interface DemoProviderOptions {
  delayMs?: number;
  id?: string;
  /** Deterministic responses keyed by a substring of the user message. */
  responses?: { match?: string; text: string; rich?: RichBlock[] }[];
}

const DEFAULT_RESPONSE = `Here is a concise answer.

**Key points**

- The experience layer is headless: engines never import React.
- Providers are injected, so you can swap models without touching the UI.
- Rich blocks render structured content such as tables, sources and cards.

| Layer | Responsibility | Package |
| --- | --- | --- |
| Tokens | Colors, spacing, motion | \`@ai-experience/tokens\` |
| Core | Engines and protocols | \`@ai-experience/core\` |
| React | Shell, composer, chat | \`@ai-experience/react\` |

> This response is generated locally by the demo provider. Wire a real LLM provider to stream production answers.`;

export const DEMO_RICH: RichBlock[] = [
  {
    type: "sources",
    title: "Sources",
    sources: [
      {
        id: "s1",
        title: "Rich Content Protocol",
        url: "https://example.com/rcp",
        snippet: "Block schema for structured answers.",
      },
      { id: "s2", title: "Provider guide", url: "https://example.com/providers" },
    ],
  },
];

function chunkText(text: string): string[] {
  const tokens = text.match(/\S+\s*|\n/g) ?? [text];
  const chunks: string[] = [];
  let buffer = "";
  for (const token of tokens) {
    buffer += token;
    if (buffer.length >= 12) {
      chunks.push(buffer);
      buffer = "";
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

/**
 * Offline provider for demos and visual tests.
 * It is exported under a `demo` name so it cannot be mistaken for a real model.
 */
export function createDemoProvider(options: DemoProviderOptions = {}): LLMProvider {
  const delay = options.delayMs ?? 18;
  return {
    id: options.id ?? "demo-provider",
    async *stream(request: LLMRequest): AsyncIterable<LLMEvent> {
      const lastMessage = request.messages[request.messages.length - 1];
      if (lastMessage?.role === "tool") {
        yield {
          type: "delta",
          text: "I ran **" + (lastMessage.name ?? "the tool") + "** and got this result:\n\n",
        };
        const summary =
          lastMessage.content.length > 400
            ? `${lastMessage.content.slice(0, 400)}…`
            : lastMessage.content;
        yield { type: "delta", text: "```json\n" + summary + "\n```" };
        yield { type: "done" };
        return;
      }

      const lastUser = [...request.messages].reverse().find((message) => message.role === "user");
      const text = lastUser?.content ?? "";

      const requestedTool = request.tools?.[0];
      if (
        requestedTool &&
        !request.messages.some((message) => message.role === "tool") &&
        /search|look up|find/i.test(text)
      ) {
        yield {
          type: "tool-call",
          call: { id: `call_${Date.now()}`, name: requestedTool.id, arguments: { query: text } },
        };
        yield { type: "done" };
        return;
      }
      const matched = options.responses?.find(
        (response) => response.match && text.includes(response.match),
      );
      const content =
        matched?.text ??
        (text.toLowerCase().includes("table") || text.length === 0
          ? DEFAULT_RESPONSE
          : matchResponse(text));
      const rich = matched?.rich ?? (text.toLowerCase().includes("source") ? DEMO_RICH : undefined);

      for (const chunk of chunkText(content)) {
        await sleep(delay, request.signal);
        yield { type: "delta", text: chunk };
      }
      if (rich) yield { type: "rich", blocks: rich };
      yield { type: "usage", inputTokens: text.length, outputTokens: content.length };
      yield { type: "done" };
    },
  };
}

function matchResponse(text: string): string {
  const trimmed = text.trim();
  if (/^(hi|hello|hey|سلام|مرحبا)/i.test(trimmed)) {
    return `Hello! I am the offline demo assistant.

Ask me about **composer**, **projects**, **rich content**, or **themes** and I will answer with structured output.`;
  }
  if (/composer/i.test(trimmed)) {
    return `The composer is a standalone component:

\`\`\`tsx
import { ChatComposer } from "@ai-experience/react/composer";

<ChatComposer onSubmit={(value) => send(value)} />
\`\`\`

It supports attachments, drag and drop, drafts, RTL and keyboard shortcuts.`;
  }
  if (/theme|dark|light/i.test(trimmed)) {
    return `Themes are CSS custom properties. Switch by adding the \`dark\` class:

\`\`\`tsx
<AIExperience theme="dark" />
\`\`\``;
  }
  return `${DEFAULT_RESPONSE}

---

You said: “${trimmed.slice(0, 140)}”. This offline demo streams a deterministic reply; connect an \`LLMProvider\` to answer with a real model.`;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const timer = setTimeout(resolve, ms);
  signal?.addEventListener(
    "abort",
    () => {
      clearTimeout(timer);
      const error = new Error("Aborted");
      error.name = "AbortError";
      reject(error);
    },
    { once: true },
  );
  return promise;
}

/* ------------------------------------------------------------------ */
/* OpenAI-compatible streaming adapter                                 */
/* ------------------------------------------------------------------ */

export interface OpenAICompatibleOptions {
  /** Base URL of an authorised proxy or gateway, e.g. https://api.example.com/v1 */
  baseUrl: string;
  /** Optional bearer token. Prefer a server proxy; never ship secrets to the browser. */
  apiKey?: string;
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
  id?: string;
}

interface ChatCompletionChunk {
  choices?: {
    delta?: {
      content?: string;
      tool_calls?: { id?: string; function?: { name?: string; arguments?: string } }[];
    };
    finish_reason?: string;
  }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

/**
 * Streams from any OpenAI-compatible `/chat/completions` endpoint.
 * The adapter is intentionally thin: authentication belongs to the host.
 */
export function createOpenAICompatibleProvider(options: OpenAICompatibleOptions): LLMProvider {
  const baseUrl = options.baseUrl.replace(/\/$/, "");
  const fetchImpl = options.fetchImpl ?? fetch;

  return {
    id: options.id ?? "openai-compatible",
    async *stream(request: LLMRequest): AsyncIterable<LLMEvent> {
      const response = await fetchImpl(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(options.apiKey ? { authorization: `Bearer ${options.apiKey}` } : {}),
          ...options.headers,
        },
        body: JSON.stringify({
          model: request.modelId,
          stream: true,
          messages: request.messages.map((message) => ({
            role: message.role,
            content: message.content,
            ...(message.toolCallId ? { tool_call_id: message.toolCallId } : {}),
            ...(message.name ? { name: message.name } : {}),
          })),
          ...(request.temperature !== undefined ? { temperature: request.temperature } : {}),
          ...(request.tools?.length
            ? {
                tools: request.tools.map((tool) => ({
                  type: "function",
                  function: {
                    name: tool.id,
                    description: tool.description,
                    parameters: tool.parameters ?? { type: "object", properties: {} },
                  },
                })),
              }
            : {}),
        }),
        signal: request.signal,
      });

      if (!response.ok || !response.body) {
        const detail = await response.text().catch(() => "");
        yield {
          type: "error",
          message: `Provider error ${response.status}: ${detail.slice(0, 300)}`,
          retryable: response.status >= 500,
        };
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const toolCalls = new Map<string, { id: string; name: string; arguments: string }>();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === "[DONE]") continue;
          let chunk: ChatCompletionChunk;
          try {
            chunk = JSON.parse(payload) as ChatCompletionChunk;
          } catch {
            continue;
          }
          const choice = chunk.choices?.[0];
          const delta = choice?.delta?.content;
          if (delta) yield { type: "delta", text: delta };
          for (const call of choice?.delta?.tool_calls ?? []) {
            const id = call.id ?? `${Date.now()}`;
            const existing = toolCalls.get(id) ?? { id, name: "", arguments: "" };
            existing.name = call.function?.name ?? existing.name;
            existing.arguments += call.function?.arguments ?? "";
            toolCalls.set(id, existing);
          }
          if (choice?.finish_reason === "tool_calls") {
            for (const call of toolCalls.values()) {
              let args: unknown = {};
              try {
                args = JSON.parse(call.arguments || "{}");
              } catch {
                args = {};
              }
              yield { type: "tool-call", call: { id: call.id, name: call.name, arguments: args } };
            }
          }
          if (chunk.usage) {
            yield {
              type: "usage",
              inputTokens: chunk.usage.prompt_tokens,
              outputTokens: chunk.usage.completion_tokens,
            };
          }
        }
      }
      yield { type: "done" };
    },
  };
}

/* ------------------------------------------------------------------ */
/* Demo image provider                                                 */
/* ------------------------------------------------------------------ */

export function createDemoImageProvider(options: { delayMs?: number } = {}): ImageProvider {
  const delay = options.delayMs ?? 900;
  return {
    id: "demo-image-provider",
    async generate(request: ImageRequest): Promise<ImageResult[]> {
      await sleep(delay, request.signal);
      const count = request.count ?? 1;
      return Array.from({ length: count }, (_, index) => ({
        id: `demo-${Date.now()}-${index}`,
        url: gradientSvg(request.prompt, index),
        width: 1024,
        height: 1024,
        revisedPrompt: `${request.prompt} (offline demo render)`,
      }));
    },
  };
}

function gradientSvg(prompt: string, seed: number): string {
  const palettes = [
    ["#1f2937", "#8b5cf6", "#f472b6"],
    ["#0f172a", "#22d3ee", "#a3e635"],
    ["#2b1b17", "#f59e0b", "#ef4444"],
    ["#111827", "#6366f1", "#14b8a6"],
  ];
  const palette = palettes[(seed + prompt.length) % palettes.length] ?? palettes[0]!;
  const label = escapeXml(prompt.slice(0, 48));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${palette[0]}"/><stop offset=".55" stop-color="${palette[1]}"/><stop offset="1" stop-color="${palette[2]}"/>
  </linearGradient></defs>
  <rect width="1024" height="1024" fill="url(#g)"/>
  <circle cx="${220 + seed * 80}" cy="300" r="190" fill="rgba(255,255,255,.14)"/>
  <circle cx="760" cy="740" r="260" fill="rgba(0,0,0,.18)"/>
  <text x="64" y="900" font-family="Inter, system-ui, sans-serif" font-size="34" fill="rgba(255,255,255,.92)">${label}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (char) => {
    switch (char) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case '"':
        return "&quot;";
      default:
        return "&apos;";
    }
  });
}

/* ------------------------------------------------------------------ */
/* Browser speech adapters                                             */
/* ------------------------------------------------------------------ */

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult:
    | ((event: {
        resultIndex: number;
        results: {
          length: number;
          [index: number]: { isFinal: boolean; 0: { transcript: string } };
        };
      }) => void)
    | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export function createBrowserSTT(): STTProvider & { supported: boolean } {
  const globalWindow =
    typeof window !== "undefined" ? (window as unknown as Record<string, unknown>) : {};
  const Recognition = (globalWindow["SpeechRecognition"] ??
    globalWindow["webkitSpeechRecognition"]) as SpeechRecognitionConstructor | undefined;

  return {
    id: "browser-stt",
    supported: Boolean(Recognition),
    async start({ language, onPartial, onFinal, onError }) {
      if (!Recognition) throw new Error("This browser does not support speech recognition.");
      const recognition = new Recognition();
      recognition.lang = language ?? "en-US";
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = (event) => {
        let interim = "";
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index];
          if (!result) continue;
          const transcript = result[0].transcript;
          if (result.isFinal) onFinal(transcript);
          else interim += transcript;
        }
        if (interim) onPartial(interim);
      };
      recognition.onerror = (event) =>
        onError(new Error(event.error ?? "Speech recognition error"));
      recognition.start();
      return { stop: () => recognition.stop() };
    },
  };
}

export function createBrowserTTS(): TTSProvider & { supported: boolean } {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  return {
    id: "browser-tts",
    supported,
    async speak(text, options) {
      if (!supported) throw new Error("This browser does not support speech synthesis.");
      const utterance = new SpeechSynthesisUtterance(text);
      if (options?.voiceId) {
        const voice = window.speechSynthesis
          .getVoices()
          .find((candidate) => candidate.voiceURI === options.voiceId);
        if (voice) utterance.voice = voice;
      }
      const { promise, resolve, reject } = Promise.withResolvers<void>();
      utterance.onend = () => resolve();
      utterance.onerror = (event) => reject(new Error(event.error));
      options?.signal?.addEventListener("abort", () => {
        window.speechSynthesis.cancel();
        resolve();
      });
      window.speechSynthesis.speak(utterance);
      return promise;
    },
    cancel() {
      if (!supported) return;
      window.speechSynthesis.cancel();
    },
  };
}
