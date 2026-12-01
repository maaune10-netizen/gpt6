import { describe, expect, it, vi } from "vitest";
import { ChatEngine } from "../src/chat/engine";
import { Registry } from "../src/registry";
import type { ModelDefinition, ToolDefinition } from "../src/types";
import type { LLMProvider } from "../src/providers";
import { createTestProvider, textEvents } from "../src/testing/providers";
import { visibleMessages } from "../src/chat/branches";
import { buildContextMessages } from "../src/chat/context";
import type { Conversation, Project } from "../src/types";

const models = new Registry<ModelDefinition>([{ id: "test-model", name: "Test model" }]);

function engine(
  provider: LLMProvider,
  extra: Partial<ConstructorParameters<typeof ChatEngine>[0]> = {},
) {
  return new ChatEngine({ provider, models, ...extra });
}

describe("ChatEngine", () => {
  it("creates a conversation, streams a reply and derives the title", async () => {
    const persist = vi.fn();
    const chat = engine(createTestProvider({ scripts: [{ events: textEvents("Hello there.") }] }), {
      persist,
    });
    const result = await chat.send({ text: "Explain streaming\nplease" });
    const conversation = chat.getState().conversations[result.conversationId]!;
    expect(conversation.title).toBe("Explain streaming please");
    expect(visibleMessages(conversation).map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(conversation.messages.find((m) => m.id === result.assistantMessageId)?.content).toBe(
      "Hello there.",
    );
    expect(conversation.messages.at(-1)?.status).toBe("complete");
    expect(persist).toHaveBeenCalled();
  });

  it("keeps temporary conversations out of history and persistence", async () => {
    const persist = vi.fn();
    const chat = engine(createTestProvider({ scripts: [{ events: textEvents("ephemeral") }] }), {
      persist,
    });
    const temporary = chat.createConversation({ temporary: true });
    await chat.send({ text: "secret", conversationId: temporary.id, temporary: true });
    expect(chat.getState().order).not.toContain(temporary.id);
    chat.flush();
    const snapshot = persist.mock.calls.at(-1)?.[0] as {
      conversations: Record<string, unknown>;
      order: string[];
    };
    expect(snapshot.conversations[temporary.id]).toBeUndefined();
    expect(snapshot.order).not.toContain(temporary.id);
    expect(chat.getState().conversations[temporary.id]?.messages).toHaveLength(2);
  });

  it("keeps partial content when stopped", async () => {
    const provider = createTestProvider({
      delayMs: 8,
      scripts: [{ events: textEvents("one two three four five six seven eight nine ten") }],
    });
    const chat = engine(provider);
    const promise = chat.send({ text: "stream" });
    const activeId = chat.getState().activeId!;
    await new Promise((resolve) => setTimeout(resolve, 25));
    chat.stop(activeId);
    await promise;
    const conversation = chat.getState().conversations[activeId]!;
    const assistant = conversation.messages.at(-1)!;
    expect(assistant.status).toBe("stopped");
    expect(assistant.content.length).toBeGreaterThan(0);
    expect(assistant.content.length).toBeLessThan(
      "one two three four five six seven eight nine ten".length,
    );
  });

  it("regenerates into a sibling branch and navigates it", async () => {
    let call = 0;
    const provider: LLMProvider = {
      id: "counter",
      async *stream() {
        call += 1;
        yield { type: "delta", text: `answer ${call}` };
        yield { type: "done" };
      },
    };
    const chat = engine(provider);
    const result = await chat.send({ text: "Question" });
    await chat.regenerate(result.assistantMessageId);
    const conversation = chat.getState().conversations[result.conversationId]!;
    const assistants = conversation.messages.filter((m) => m.role === "assistant");
    expect(assistants).toHaveLength(2);
    expect(conversation.activeLeafId).toBe(assistants[1]!.id);
    const info = chat.branchInfo(result.conversationId, assistants[1]!.id);
    expect(info.total).toBe(2);
    expect(info.index).toBe(1);

    chat.selectBranch(result.conversationId, assistants[0]!.id);
    expect(chat.getState().conversations[result.conversationId]!.activeLeafId).toBe(
      assistants[0]!.id,
    );
  });

  it("edits a user message by branching instead of mutating history", async () => {
    const chat = engine(createTestProvider({ scripts: [{ events: textEvents("ok") }] }));
    const result = await chat.send({ text: "first" });
    await chat.editMessage(result.userMessageId, "second");
    const conversation = chat.getState().conversations[result.conversationId]!;
    const users = conversation.messages.filter((m) => m.role === "user");
    expect(users.map((m) => m.content)).toEqual(["first", "second"]);
    expect(conversation.messages.filter((m) => m.role === "assistant")).toHaveLength(2);
  });

  it("executes tool calls and feeds the result back to the provider", async () => {
    const executed: unknown[] = [];
    const tools = new Registry<ToolDefinition>([
      {
        id: "echo",
        name: "Echo",
        description: "Echo text",
        execute: async (args) => {
          executed.push(args);
          return { echoed: args };
        },
      },
    ]);
    let round = 0;
    const provider: LLMProvider = {
      id: "tools",
      async *stream(request) {
        const last = request.messages.at(-1);
        round += 1;
        if (last?.role === "tool") {
          yield { type: "delta", text: "Tool finished." };
        } else {
          yield {
            type: "tool-call",
            call: { id: "call_1", name: "echo", arguments: { value: 42 } },
          };
        }
        yield { type: "done" };
      },
    };
    const chat = engine(provider, { tools });
    const result = await chat.send({ text: "use the tool", toolIds: ["echo"] });
    const conversation = chat.getState().conversations[result.conversationId]!;
    expect(executed).toEqual([{ value: 42 }]);
    expect(conversation.messages.some((m) => m.role === "tool")).toBe(true);
    const assistant = conversation.messages.find((m) => m.id === result.assistantMessageId)!;
    expect(assistant.content).toBe("Tool finished.");
    expect(assistant.toolCalls?.[0]?.status).toBe("success");
    expect(round).toBe(2);
  });

  it("surfaces provider errors with a retryable message", async () => {
    const provider: LLMProvider = {
      id: "failing",
      async *stream() {
        yield { type: "error", message: "upstream unavailable" };
      },
    };
    const chat = engine(provider);
    const result = await chat.send({ text: "fail" });
    const conversation = chat.getState().conversations[result.conversationId]!;
    const assistant = conversation.messages.find((m) => m.id === result.assistantMessageId)!;
    expect(assistant.status).toBe("error");
    expect(assistant.error).toContain("upstream unavailable");
  });

  it("supports pin, archive, project moves and deletion", async () => {
    const chat = engine(createTestProvider({ scripts: [{ events: textEvents("ok") }] }));
    const result = await chat.send({ text: "manage" });
    const id = result.conversationId;
    chat.setPinned(id, true);
    chat.setArchived(id, true);
    expect(chat.getState().conversations[id]!.pinned).toBe(true);
    expect(chat.getState().conversations[id]!.archived).toBe(true);
    expect(chat.getState().activeId).toBeNull();
    chat.moveToProject(id, "proj_1");
    expect(chat.getState().conversations[id]!.projectId).toBe("proj_1");
    chat.removeConversation(id);
    expect(chat.getState().conversations[id]).toBeUndefined();
    expect(chat.getState().order).not.toContain(id);
  });
});

describe("project context", () => {
  it("includes extracted project-file text in the system prompt", () => {
    const conversation = {
      id: "conv_1",
      title: "Plan",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      messages: [
        {
          id: "msg_1",
          conversationId: "conv_1",
          role: "user",
          content: "Summarize the brief",
          status: "complete",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      activeLeafId: "msg_1",
    } as Conversation;
    const project = {
      id: "proj_1",
      name: "Launch",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      instructions: "Be concise",
      files: [
        {
          id: "file_1",
          name: "brief.txt",
          mimeType: "text/plain",
          size: 21,
          content: "Ship the beta on Friday",
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    } as Project;
    const messages = buildContextMessages({ conversation, project });
    expect(messages[0]?.role).toBe("system");
    expect(messages[0]?.content).toContain("Be concise");
    expect(messages[0]?.content).toContain('<file name="brief.txt">');
    expect(messages[0]?.content).toContain("Ship the beta on Friday");
  });
});
