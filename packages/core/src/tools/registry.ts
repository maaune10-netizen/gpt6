import type { ToolDefinition } from "../types";
import { Registry } from "../registry";

export type ToolRegistry = Registry<ToolDefinition>;

export function createToolRegistry(tools: ToolDefinition[] = []): ToolRegistry {
  return new Registry<ToolDefinition>(tools);
}

/**
 * Baseline tool catalogue. Definitions without `execute` describe a capability
 * that the host application must wire to a provider; the UI marks them as
 * unavailable rather than pretending they ran.
 */
export const builtinTools: ToolDefinition[] = [
  {
    id: "web_search",
    name: "Web search",
    description: "Search the public web and cite sources.",
    category: "web",
    picker: true,
    icon: "globe",
    parameters: {
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"],
    },
  },
  {
    id: "deep_research",
    name: "Deep research",
    description: "Run a multi-step research task and produce a cited report.",
    category: "research",
    picker: true,
    icon: "telescope",
  },
  {
    id: "image_generation",
    name: "Create image",
    description: "Generate an image from a text description.",
    category: "image",
    picker: true,
    icon: "image",
  },
  {
    id: "agent_mode",
    name: "Agent mode",
    description: "Plan and execute multi-step tasks with tools.",
    category: "agent",
    picker: true,
    icon: "bot",
  },
  {
    id: "study_mode",
    name: "Study",
    description: "Explain step by step and quiz the learner.",
    category: "study",
    picker: true,
    icon: "graduation-cap",
  },
  {
    id: "canvas",
    name: "Canvas",
    description: "Write and edit documents or code in a side panel.",
    category: "document",
    picker: true,
    icon: "pencil-ruler",
  },
];
