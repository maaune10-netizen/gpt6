import { describe, expect, it } from "vitest";
import type { Message } from "../src/types";
import {
  branchInfo,
  deepestLeaf,
  messagePath,
  siblingsOf,
  visibleMessages,
} from "../src/chat/branches";

let counter = 0;
function message(overrides: Partial<Message> & { id: string; parentId: string | null }): Message {
  counter += 1;
  return {
    conversationId: "c1",
    role: "assistant",
    content: overrides.id,
    status: "complete",
    createdAt: new Date(2026, 0, 1, 0, 0, counter).toISOString(),
    updatedAt: new Date(2026, 0, 1, 0, 0, counter).toISOString(),
    ...overrides,
  } as Message;
}

describe("message tree", () => {
  const root = message({ id: "u1", parentId: null, role: "user" });
  const a1 = message({ id: "a1", parentId: "u1" });
  const a2 = message({ id: "a2", parentId: "u1" });
  const follow = message({ id: "u2", parentId: "a1", role: "user" });
  const messages = [root, a1, a2, follow];

  it("walks the active branch to the leaf", () => {
    expect(messagePath(messages, "u2").map((m) => m.id)).toEqual(["u1", "a1", "u2"]);
    expect(messagePath(messages, "a2").map((m) => m.id)).toEqual(["u1", "a2"]);
  });

  it("reports sibling branches for regeneration", () => {
    expect(siblingsOf(messages, "a1").map((m) => m.id)).toEqual(["a1", "a2"]);
    const info = branchInfo(messages, "a2");
    expect(info.index).toBe(1);
    expect(info.total).toBe(2);
  });

  it("uses the deepest descendant when selecting a branch", () => {
    expect(deepestLeaf(messages, "a1")).toBe("u2");
    expect(deepestLeaf(messages, "a2")).toBe("a2");
  });

  it("returns visible messages for a conversation", () => {
    const conversation = {
      id: "c1",
      title: "t",
      createdAt: "",
      updatedAt: "",
      messages,
      activeLeafId: "a2",
    };
    expect(visibleMessages(conversation).map((m) => m.id)).toEqual(["u1", "a2"]);
  });

  it("falls back to the last message when the leaf is missing", () => {
    expect(messagePath(messages, "missing").map((m) => m.id)).toEqual(["u1", "a1", "u2"]);
    expect(messagePath([], "x")).toEqual([]);
  });
});
