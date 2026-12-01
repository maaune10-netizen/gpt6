import { describe, expect, it } from "vitest";
import { Experience } from "../src/experience";
import { MemoryPersistence } from "../src/testing/persistence";
import { createTestProvider, textEvents } from "../src/testing/providers";
import type { PersistedState } from "../src/providers";

describe("Experience composition", () => {
  it("hydrates, saves and restores conversations across instances", async () => {
    const persistence = new MemoryPersistence();
    const providers = {
      llm: createTestProvider({ scripts: [{ events: textEvents("persisted") }] }),
      persistence,
    };
    const first = new Experience({ providers });
    await first.hydrate();
    const result = await first.chat.send({ text: "remember me" });
    await first.save();

    const stored = await persistence.load();
    expect(stored?.conversations[result.conversationId]?.title).toBe("remember me");

    const second = new Experience({ providers });
    await second.hydrate();
    expect(second.chat.getState().conversations[result.conversationId]?.messages).toHaveLength(2);
  });

  it("registers tools and models, and reports provider capabilities", () => {
    const experience = new Experience({ providers: { llm: createTestProvider() } });
    expect(experience.tools.get("web_search")).toBeDefined();
    expect(experience.models.get("default")).toBeDefined();
    expect(experience.voice.getState().available.stt).toBe(false);
    expect(experience.images.getState().order).toEqual([]);
  });

  it("does not invent share URLs without a provider", async () => {
    const experience = new Experience({ providers: { llm: createTestProvider() } });
    expect(await experience.shareConversation("c1")).toBeNull();
  });

  it("hydrates persisted settings and projects", async () => {
    const snapshot: PersistedState = {
      version: 1,
      conversations: {},
      conversationOrder: [],
      projects: {
        p1: { id: "p1", name: "Saved", files: [], createdAt: "", updatedAt: "" },
      },
      projectOrder: ["p1"],
      settings: { theme: "dark", language: "ar" } as never,
      profile: { id: "u", name: "Ada", plan: "plus" },
      models: [],
      savedAt: "",
    };
    const persistence = new MemoryPersistence(snapshot);
    const experience = new Experience({ providers: { llm: createTestProvider(), persistence } });
    await experience.hydrate();
    expect(experience.projects.get("p1")?.name).toBe("Saved");
    expect(experience.settings.getState().language).toBe("ar");
    expect(experience.getState().ready).toBe(true);
  });
});
