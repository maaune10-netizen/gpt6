import type { LLMEvent, LLMProvider, LLMRequest } from "../providers";
import type { RichBlock } from "../rich/schema";

export interface TestProviderScript {
  /** Exact user text (substring match) that triggers this script. */
  match?: string;
  events: LLMEvent[];
}

export interface TestProviderOptions {
  scripts?: TestProviderScript[];
  fallback?: LLMEvent[];
  delayMs?: number;
  id?: string;
}

const DEFAULT_FALLBACK: LLMEvent[] = [
  { type: "delta", text: "This is a deterministic test response." },
  { type: "done" },
];

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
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

/** Deterministic provider used by unit tests and the playground. */
export function createTestProvider(options: TestProviderOptions = {}): LLMProvider {
  const drive = async function* (request: LLMRequest): AsyncIterable<LLMEvent> {
    const lastUser = [...request.messages].reverse().find((message) => message.role === "user");
    const text = lastUser?.content ?? "";
    const script =
      options.scripts?.find((entry) => entry.match === undefined || text.includes(entry.match)) ??
      (options.scripts?.length ? undefined : { events: options.fallback ?? DEFAULT_FALLBACK });

    const events = script?.events ?? options.fallback ?? DEFAULT_FALLBACK;
    for (const event of events) {
      await wait(options.delayMs ?? 0, request.signal);
      if (request.signal?.aborted) {
        const error = new Error("Aborted");
        error.name = "AbortError";
        throw error;
      }
      yield event;
    }
  };

  return {
    id: options.id ?? "test-provider",
    stream: drive,
  };
}

export function textEvents(text: string): LLMEvent[] {
  return [
    ...text.split(/(?<=\s)/).map<LLMEvent>((chunk) => ({ type: "delta", text: chunk })),
    { type: "done" },
  ];
}

export function richEvents(blocks: RichBlock[]): LLMEvent[] {
  return [{ type: "rich", blocks }, { type: "done" }];
}
