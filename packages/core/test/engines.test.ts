import { describe, expect, it, vi } from "vitest";
import { Registry } from "../src/registry";
import { LocalSearchProvider } from "../src/search/local";
import { ProjectEngine } from "../src/projects/engine";
import { SettingsStore } from "../src/settings/store";
import { VoiceEngine } from "../src/voice/engine";
import { ImageEngine } from "../src/images/engine";
import { AppEngine } from "../src/apps/engine";
import { createStore } from "../src/store";
import type { Conversation, Message } from "../src/types";

function conversation(id: string, title: string, contents: string[]): Conversation {
  const messages: Message[] = contents.map((content, index) => ({
    id: `${id}-m${index}`,
    conversationId: id,
    role: "user",
    content,
    status: "complete",
    parentId: index ? `${id}-m${index - 1}` : null,
    createdAt: new Date(2026, 0, 1, 0, 0, index).toISOString(),
    updatedAt: new Date(2026, 0, 1, 0, 0, index).toISOString(),
  }));
  return {
    id,
    title,
    createdAt: new Date(2026, 0, 1).toISOString(),
    updatedAt: new Date(2026, 0, 1).toISOString(),
    messages,
    activeLeafId: messages.at(-1)?.id,
  };
}

describe("registry", () => {
  it("deduplicates constructor entries by id (last wins)", () => {
    const registry = new Registry([
      { id: "a", name: "first" },
      { id: "a", name: "second" },
      { id: "b", name: "third" },
    ]);
    expect(registry.list().map((item) => item.name)).toEqual(["second", "third"]);
    expect(registry.getSnapshot()).toBe(registry.getSnapshot());
  });
});

describe("local search", () => {
  const conversations = [
    conversation("c1", "Design tokens", ["We discussed colour tokens and spacing."]),
    conversation("c2", "Deployment", ["Tokens are generated at build time."]),
    conversation("c3", "Other", ["Nothing relevant here."]),
  ];
  const search = new LocalSearchProvider(() => conversations);

  it("ranks title matches above content matches", async () => {
    const hits = await search.search({ text: "tokens" });
    expect(hits.map((hit) => hit.conversationId)).toEqual(["c1", "c2"]);
    expect(hits[0]!.score).toBeGreaterThan(hits[1]!.score);
    expect(hits[0]!.snippet).toContain("colour tokens");
  });

  it("returns nothing for stop words and respects limits", async () => {
    expect(await search.search({ text: "the and of" })).toEqual([]);
    expect(await search.search({ text: "tokens", limit: 1 })).toHaveLength(1);
  });

  it("filters archived conversations unless requested", async () => {
    const archived = { ...conversations[1]!, archived: true };
    const provider = new LocalSearchProvider(() => [archived]);
    expect(await provider.search({ text: "tokens" })).toEqual([]);
    expect(await provider.search({ text: "tokens", includeArchived: true })).toHaveLength(1);
  });
});

describe("project engine", () => {
  it("creates, updates, archives and deletes projects with files", () => {
    const persist = vi.fn();
    const projects = new ProjectEngine({ persist });
    const project = projects.create({ name: "Launch", instructions: "Be brief" });
    expect(projects.list()).toHaveLength(1);
    projects.update(project.id, { name: "Launch plan" });
    expect(projects.get(project.id)?.name).toBe("Launch plan");
    const file = projects.addFile(project.id, {
      name: "brief.md",
      mimeType: "text/markdown",
      size: 10,
    })!;
    expect(projects.get(project.id)?.files).toHaveLength(1);
    projects.removeFile(project.id, file.id);
    expect(projects.get(project.id)?.files).toHaveLength(0);
    projects.setArchived(project.id, true);
    expect(projects.get(project.id)?.archived).toBe(true);
    projects.remove(project.id);
    expect(projects.list()).toHaveLength(0);
    expect(persist).toHaveBeenCalled();
  });

  it("rejects empty names", () => {
    const projects = new ProjectEngine();
    expect(() => projects.create({ name: "  " })).toThrow(/required/);
  });
});

describe("settings", () => {
  it("merges nested sections and persists", () => {
    const persist = vi.fn();
    const settings = new SettingsStore({ persist });
    settings.update({
      theme: "dark",
      accessibility: { ...settings.getState().accessibility, reduceMotion: true },
    });
    expect(settings.getState().theme).toBe("dark");
    expect(settings.getState().accessibility.reduceMotion).toBe(true);
    expect(settings.getState().notifications.completion).toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);
    settings.reset();
    expect(settings.getState().theme).toBe("system");
  });
});

describe("voice engine", () => {
  it("transitions through dictation states and surfaces errors", async () => {
    let stop = vi.fn();
    const voice = new VoiceEngine({
      stt: {
        id: "fake",
        async start({ onFinal }) {
          onFinal("hello");
          return { stop };
        },
      },
    });
    await voice.startDictation();
    expect(voice.getState().transcript).toBe("hello");
    voice.stopDictation();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(voice.getState().status).toBe("idle");
    const missing = new VoiceEngine();
    await missing.startDictation();
    expect(missing.getState().status).toBe("error");
  });
});

describe("image engine", () => {
  it("runs a generation job and records errors", async () => {
    const images = new ImageEngine({
      provider: { id: "fake", generate: async () => [{ id: "1", url: "data:," }] },
    });
    const generation = await images.generate({ prompt: "ocean" });
    expect(generation.status).toBe("complete");
    expect(images.getState().order).toContain(generation.id);

    const failing = new ImageEngine({
      provider: {
        id: "bad",
        generate: async () => {
          throw new Error("quota");
        },
      },
    });
    const failed = await failing.generate({ prompt: "ocean" });
    expect(failed.status).toBe("error");
    expect(failed.error).toContain("quota");
  });

  it("stores an edited copy without mutating the source", async () => {
    const images = new ImageEngine({
      provider: {
        id: "fake",
        generate: async () => [{ id: "1", url: "data:image/png;base64,AA" }],
      },
      persist: () => undefined,
    });
    const source = await images.generate({ prompt: "ocean" });
    const edited = images.addEdited(source.id, "data:image/png;base64,BB");
    expect(edited?.status).toBe("complete");
    expect(edited?.images[0]?.url).toContain("BB");
    expect(edited?.meta?.editedFrom).toBe(source.id);
    expect(images.getState().order[0]).toBe(edited?.id);
    expect(images.getState().generations[source.id]?.images[0]?.url).toContain("AA");
  });

  it("reports a missing provider instead of faking success", async () => {
    const images = new ImageEngine();
    const generation = await images.generate({ prompt: "ocean" });
    expect(generation.status).toBe("error");
    expect(generation.error).toMatch(/No image provider/);
  });
});

describe("app engine", () => {
  it("refuses to fake connections without a provider", async () => {
    const apps = new AppEngine({ initialApps: [] });
    await apps.connect("github");
    expect(apps.getState().error).toMatch(/not configured/);
  });

  it("tracks connections from a provider", async () => {
    const apps = new AppEngine({
      provider: {
        id: "fake",
        listApps: async () => [],
        listConnections: async () => [],
        connect: async (appId) => ({ appId, status: "connected" }),
        disconnect: async () => {},
      },
    });
    await apps.connect("github");
    expect(apps.getState().connections.github?.status).toBe("connected");
    await apps.disconnect("github");
    expect(apps.getState().connections.github?.status).toBe("disconnected");
  });
});

describe("store", () => {
  it("notifies subscribers only when the reference changes", () => {
    const store = createStore({ count: 0 });
    const listener = vi.fn();
    const off = store.subscribe(listener);
    store.setState((prev) => ({ count: prev.count + 1 }));
    expect(listener).toHaveBeenCalledTimes(1);
    const state = store.getState();
    store.setState(state);
    expect(listener).toHaveBeenCalledTimes(1);
    off();
    store.setState({ count: 5 });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
