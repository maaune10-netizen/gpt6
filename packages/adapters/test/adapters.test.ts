import { describe, expect, it, vi } from "vitest";
import type { LLMEvent, LLMRequest } from "@ai-experience/core";
import {
  createDemoProvider,
  createDemoImageProvider,
  createOpenAICompatibleProvider,
  createBrowserSTT,
  createBrowserTTS,
} from "../src/providers";
import { createLocalStoragePersistence } from "../src/local-storage";
import { createMemoryStorageProvider } from "../src/memory-storage";

async function collect(stream: AsyncIterable<LLMEvent>): Promise<LLMEvent[]> {
  const events: LLMEvent[] = [];
  for await (const event of stream) events.push(event);
  return events;
}

const request: LLMRequest = {
  messages: [{ role: "user", content: "hello" }],
  modelId: "demo",
};

describe("demo provider", () => {
  it("streams a deterministic markdown answer", async () => {
    const provider = createDemoProvider({ delayMs: 0 });
    const events = await collect(provider.stream(request));
    const text = events
      .filter((event): event is Extract<LLMEvent, { type: "delta" }> => event.type === "delta")
      .map((event) => event.text)
      .join("");
    expect(text).toContain("Hello");
    expect(events.at(-1)?.type).toBe("done");
  });

  it("emits a tool call when a tool is available and the prompt asks to search", async () => {
    const provider = createDemoProvider({ delayMs: 0 });
    const events = await collect(
      provider.stream({
        ...request,
        messages: [{ role: "user", content: "search for tokens" }],
        tools: [{ id: "web_search", name: "Web search", description: "search" }],
      }),
    );
    expect(events.some((event) => event.type === "tool-call")).toBe(true);
  });

  it("summarizes a tool result without looping", async () => {
    const provider = createDemoProvider({ delayMs: 0 });
    const events = await collect(
      provider.stream({
        ...request,
        messages: [
          { role: "user", content: "search" },
          { role: "tool", content: '{"ok":true}', name: "web_search", toolCallId: "1" },
        ],
      }),
    );
    const text = events
      .filter((event): event is Extract<LLMEvent, { type: "delta" }> => event.type === "delta")
      .map((event) => event.text)
      .join("");
    expect(text).toContain("web_search");
  });
});

describe("OpenAI-compatible adapter", () => {
  it("parses SSE deltas, tool calls and usage", async () => {
    const encoder = new TextEncoder();
    const chunks = [
      'data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"lo"}}]}\n\n',
      'data: {"choices":[{"delta":{"tool_calls":[{"id":"c1","function":{"name":"web_search","arguments":"{\\"query\\":\\"x\\"}"}}]},"finish_reason":"tool_calls"}]}\n\n',
      'data: {"usage":{"prompt_tokens":3,"completion_tokens":4}}\n\n',
      "data: [DONE]\n\n",
    ];
    const body = new ReadableStream({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
        controller.close();
      },
    });
    const fetchImpl = vi.fn(
      async () =>
        new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } }),
    ) as unknown as typeof fetch;

    const provider = createOpenAICompatibleProvider({
      baseUrl: "https://example.test/v1",
      fetchImpl,
    });
    const events = await collect(provider.stream({ ...request, modelId: "m" }));
    expect(
      events
        .filter((event) => event.type === "delta")
        .map((event) => (event as { text: string }).text)
        .join(""),
    ).toBe("Hello");
    const tool = events.find((event) => event.type === "tool-call");
    expect(tool).toMatchObject({ call: { name: "web_search", arguments: { query: "x" } } });
    expect(events.find((event) => event.type === "usage")).toMatchObject({
      inputTokens: 3,
      outputTokens: 4,
    });
  });

  it("reports HTTP failures as error events", async () => {
    const fetchImpl = vi.fn(
      async () => new Response("nope", { status: 502 }),
    ) as unknown as typeof fetch;
    const provider = createOpenAICompatibleProvider({
      baseUrl: "https://example.test/v1",
      fetchImpl,
    });
    const events = await collect(provider.stream(request));
    expect(events[0]).toMatchObject({ type: "error", retryable: true });
  });
});

describe("local storage persistence", () => {
  function fakeStorage() {
    const map = new Map<string, string>();
    return {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => void map.set(key, value),
      removeItem: (key: string) => void map.delete(key),
      key: (index: number) => [...map.keys()][index] ?? null,
      get length() {
        return map.size;
      },
    };
  }

  it("saves, loads, migrates and clears state", async () => {
    const storage = fakeStorage();
    const persistence = createLocalStoragePersistence({ key: "test", storage });
    const state = {
      version: 1,
      conversations: {},
      conversationOrder: [],
      projects: {},
      projectOrder: [],
      settings: {} as never,
      profile: { id: "u", name: "User", plan: "free" as const },
      models: [],
      savedAt: "",
    };
    await persistence.save(state);
    expect(await persistence.load()).toMatchObject({ version: 1, savedAt: "" });
    storage.setItem("test", JSON.stringify({ ...state, version: 0 }));
    expect((await persistence.load())?.version).toBe(1);
    await persistence.clear?.();
    expect(await persistence.load()).toBeNull();
  });

  it("is SSR-safe without storage", async () => {
    const persistence = createLocalStoragePersistence({ key: "missing" });
    expect(await persistence.load()).toBeNull();
    await expect(persistence.save({} as never)).resolves.toBeUndefined();
  });
});

describe("image and speech adapters", () => {
  it("produces offline SVG images", async () => {
    const provider = createDemoImageProvider({ delayMs: 0 });
    const images = await provider.generate({ prompt: "ocean", count: 2 });
    expect(images).toHaveLength(2);
    expect(images[0]?.url).toContain("data:image/svg+xml");
  });

  it("reports browser speech support honestly", () => {
    expect(createBrowserSTT().supported).toBe(false);
    expect(createBrowserTTS().supported).toBe(false);
  });
});

describe("memory storage adapter", () => {
  it("uploads, resolves and removes a session file", async () => {
    const createObjectURL = vi.fn(() => "blob:memory-file");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL });
    const provider = createMemoryStorageProvider();
    const progress = vi.fn();
    const stored = await provider.upload(new File(["hello"], "note.txt", { type: "text/plain" }), {
      onProgress: progress,
    });
    expect(stored).toMatchObject({ key: expect.stringContaining("memory:"), name: "note.txt" });
    expect(progress).toHaveBeenLastCalledWith(100);
    await expect(provider.getUrl(stored.key)).resolves.toBe("blob:memory-file");
    await provider.remove(stored.key);
    await expect(provider.getUrl(stored.key)).resolves.toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:memory-file");
    vi.unstubAllGlobals();
  });

  it("refuses an already-aborted upload", async () => {
    const provider = createMemoryStorageProvider();
    const controller = new AbortController();
    controller.abort();
    await expect(
      provider.upload(new File(["x"], "x.txt"), { signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});
