"use client";

import * as React from "react";
import { AIExperience } from "@ai-experience/react";
import type {
  AppDefinition,
  Conversation,
  ExperienceProviders,
  MemoryRecord,
  ModelDefinition,
  ToolDefinition,
} from "@ai-experience/core";
import {
  createBrowserSTT,
  createBrowserTTS,
  createDemoImageProvider,
  createDemoProvider,
  createLocalStoragePersistence,
  createMemoryStorageProvider,
  createOpenAICompatibleProvider,
} from "@ai-experience/adapters";

const MODELS: ModelDefinition[] = [
  {
    id: "gpt-5.1",
    name: "GPT-5.1",
    description: "Smartest model for everyday tasks",
    badge: "Thinking",
    reasoningLevels: [
      { id: "auto", name: "Auto", description: "Decide based on the prompt" },
      { id: "fast", name: "Fast", description: "Answer with minimal reasoning" },
      { id: "deep", name: "Deep", description: "Spend more time reasoning" },
    ],
    defaultReasoningLevel: "auto",
    capabilities: { vision: true, tools: true },
    order: 10,
  },
  {
    id: "gpt-5.1-mini",
    name: "GPT-5.1 mini",
    description: "Fast and lightweight",
    capabilities: { vision: true, tools: true },
    order: 8,
  },
  {
    id: "o4-mini",
    name: "o4-mini",
    description: "Fast reasoning for math and code",
    capabilities: { vision: true, tools: true },
    order: 6,
  },
  {
    id: "gpt-4o",
    name: "GPT-4o",
    description: "Multimodal understanding",
    capabilities: { vision: true, audio: true, tools: true },
    order: 4,
  },
];

const APPS: AppDefinition[] = [
  {
    id: "github",
    name: "GitHub",
    description: "Read issues, pull requests and repository metadata.",
    category: "Developer",
    developer: "GitHub",
    auth: "oauth",
    capabilities: ["issues.read", "pull_requests.read"],
    permissions: ["repo:read"],
    tools: ["github_search"],
  },
  {
    id: "drive",
    name: "Google Drive",
    description: "Search and cite documents from your drive.",
    category: "Productivity",
    developer: "Google",
    auth: "oauth",
    capabilities: ["files.search", "files.read"],
    permissions: ["drive.readonly"],
  },
  {
    id: "notion",
    name: "Notion",
    description: "Look up pages and databases for context.",
    category: "Productivity",
    developer: "Notion",
    auth: "oauth",
    capabilities: ["pages.search"],
    permissions: ["read_content"],
  },
  {
    id: "slack",
    name: "Slack",
    description: "Search conversations and summarize channels.",
    category: "Communication",
    developer: "Slack",
    auth: "oauth",
    capabilities: ["messages.search"],
    permissions: ["channels:history"],
  },
  {
    id: "linear",
    name: "Linear",
    description: "Track issues and project status.",
    category: "Developer",
    developer: "Linear",
    auth: "oauth",
    capabilities: ["issues.read", "issues.write"],
    permissions: ["issues:read"],
  },
  {
    id: "figma",
    name: "Figma",
    description: "Inspect design files and export specs.",
    category: "Design",
    developer: "Figma",
    auth: "oauth",
    capabilities: ["files.read"],
    permissions: ["file_read"],
  },
];

const TOOLS: ToolDefinition[] = [
  {
    id: "web_search",
    name: "Web search",
    description: "Search the public web and return cited sources.",
    category: "web",
    picker: true,
    icon: "globe",
    parameters: {
      type: "object",
      properties: { query: { type: "string", description: "Search query" } },
      required: ["query"],
    },
    execute: async (args) => {
      const query =
        typeof args === "object" && args && "query" in args
          ? String((args as { query: unknown }).query)
          : "";
      return {
        query,
        results: [
          {
            title: `Overview: ${query || "topic"}`,
            url: "https://example.com/overview",
            snippet: "A concise overview with definitions and examples.",
          },
          {
            title: `Reference implementation for ${query || "the topic"}`,
            url: "https://example.com/reference",
            snippet: "Practical guidance, tradeoffs and an API reference.",
          },
        ],
        note: "Demo search adapter — connect a real SearchProvider for live results.",
      };
    },
  },
  {
    id: "image_generation",
    name: "Create image",
    description: "Generate an image from a text description.",
    category: "image",
    picker: true,
    icon: "image",
    execute: async (args) => {
      const prompt =
        typeof args === "object" && args && "prompt" in args
          ? String((args as { prompt: unknown }).prompt)
          : "abstract gradient";
      const provider = createDemoImageProvider({ delayMs: 200 });
      const [image] = await provider.generate({ prompt });
      return { prompt, url: image?.url };
    },
  },
  {
    id: "deep_research",
    name: "Deep research",
    description: "Run a multi-step research task and produce a cited report.",
    category: "research",
    picker: true,
  },
  {
    id: "agent_mode",
    name: "Agent mode",
    description: "Plan and execute multi-step tasks with tools.",
    category: "agent",
    picker: true,
  },
  {
    id: "study_mode",
    name: "Study",
    description: "Explain step by step and quiz the learner.",
    category: "study",
    picker: true,
  },
  {
    id: "canvas",
    name: "Canvas",
    description: "Write and edit documents or code in a side panel.",
    category: "document",
    picker: true,
  },
];

function createProviders(): ExperienceProviders {
  const useProxy = process.env.NEXT_PUBLIC_AI_EXPERIENCE_LLM === "1";
  const persistence = createLocalStoragePersistence({
    key: "ai-experience-demo:v1",
    onError: (error) => console.warn("[persistence]", error.message),
  });

  return {
    llm: useProxy
      ? createOpenAICompatibleProvider({ baseUrl: "/api/chat", id: "demo-proxy" })
      : createDemoProvider({ delayMs: 16 }),
    persistence,
    storage: createMemoryStorageProvider(),
    images: createDemoImageProvider(),
    stt: createBrowserSTT(),
    tts: createBrowserTTS(),
    share: createLocalShareProvider(),
    memory: createLocalMemoryProvider(),
    applications: undefined,
    search: undefined,
  };
}

function createLocalMemoryProvider() {
  const KEY = "ai-experience-demo:memories";
  const read = (): MemoryRecord[] => {
    try {
      return JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as MemoryRecord[];
    } catch {
      return [];
    }
  };
  const write = (records: MemoryRecord[]) =>
    window.localStorage.setItem(KEY, JSON.stringify(records));

  return {
    id: "local-memory",
    async list() {
      return read();
    },
    async add({ content, conversationId }: { content: string; conversationId?: string }) {
      const timestamp = new Date().toISOString();
      const record: MemoryRecord = {
        id: `mem_${Date.now().toString(36)}`,
        content,
        createdAt: timestamp,
        updatedAt: timestamp,
        sourceConversationId: conversationId,
        enabled: true,
      };
      write([...read().filter((item) => item.content !== content), record]);
      return record;
    },
    async remove(id: string) {
      write(read().filter((record) => record.id !== id));
    },
  };
}

function createLocalShareProvider() {
  const KEY = "ai-experience-demo:shares";
  const read = (): Record<string, { conversationId: string; createdAt: string }> => {
    try {
      return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Record<
        string,
        { conversationId: string; createdAt: string }
      >;
    } catch {
      return {};
    }
  };
  const write = (value: Record<string, { conversationId: string; createdAt: string }>) =>
    window.localStorage.setItem(KEY, JSON.stringify(value));

  return {
    id: "local-share",
    async shareConversation(conversationId: string) {
      const token = Math.random().toString(36).slice(2, 10);
      const shares = read();
      const record = { conversationId, createdAt: new Date().toISOString() };
      shares[token] = record;
      write(shares);
      return { url: `${window.location.origin}/share/${token}`, createdAt: record.createdAt };
    },
    async revokeConversation(conversationId: string) {
      const shares = read();
      for (const [token, record] of Object.entries(shares)) {
        if (record.conversationId === conversationId) delete shares[token];
      }
      write(shares);
    },
    async sharedConversations() {
      return Object.entries(read()).map(([token, record]) => ({
        conversationId: record.conversationId,
        url: `${window.location.origin}/share/${token}`,
        createdAt: record.createdAt,
      }));
    },
    async resolveShared(token: string) {
      const record = read()[token];
      if (!record) return null;
      const raw = window.localStorage.getItem("ai-experience-demo:v1");
      if (!raw) return null;
      const state = JSON.parse(raw) as {
        conversations?: Record<string, Conversation>;
      };
      const conversation = state.conversations?.[record.conversationId];
      return conversation ? { token, conversation, sharedAt: record.createdAt } : null;
    },
  };
}

export function DemoApp() {
  const providers = React.useMemo(createProviders, []);
  return (
    <AIExperience
      providers={providers}
      models={MODELS}
      apps={APPS}
      tools={TOOLS}
      theme="system"
      features={{
        sidebar: true,
        search: true,
        projects: true,
        images: true,
        apps: true,
        voice: true,
        attachments: true,
        modelSelector: true,
        settings: true,
      }}
    />
  );
}
