import type {
  Attachment,
  Conversation,
  Message,
  ModelDefinition,
  Project,
  ToolDefinition,
} from "../types";
import type { LLMMessage } from "../providers";
import type { Registry } from "../registry";
import { visibleMessages } from "./branches";

export interface ContextOptions {
  conversation: Conversation;
  project?: Project;
  models?: Registry<ModelDefinition>;
  tools?: Registry<ToolDefinition>;
  selectedToolIds?: string[];
  systemPrompt?: string;
  userSettings?: { personalization?: { customInstructions?: string; nickname?: string } };
  memories?: { content: string; enabled: boolean }[];
}

export function describeAttachments(attachments: Attachment[] | undefined): string {
  if (!attachments?.length) return "";
  const lines = attachments.map((attachment) => {
    const kind = attachment.kind === "image" ? "image" : "file";
    return `- [${kind}] ${attachment.name} (${attachment.mimeType}, ${attachment.size} bytes)${attachment.url ? ` ${attachment.url}` : ""}`;
  });
  return `\n\nAttachments:\n${lines.join("\n")}`;
}

/** Converts a visible message path into provider-ready messages. */
export function toLLMMessages(messages: Message[]): LLMMessage[] {
  return messages
    .filter((message) => message.status !== "error" && message.role !== "system")
    .map((message) => ({
      role: message.role,
      content:
        message.content + (message.role === "user" ? describeAttachments(message.attachments) : ""),
      ...(message.role === "tool" && message.toolCalls?.[0]
        ? { toolCallId: message.toolCalls[0].id, name: message.toolCalls[0].name }
        : {}),
    }));
}

export function buildContextMessages(options: ContextOptions): LLMMessage[] {
  const { conversation, project, tools, selectedToolIds, systemPrompt, userSettings, memories } =
    options;
  const systemParts: string[] = [];
  if (systemPrompt) systemParts.push(systemPrompt);

  const instructions = [project?.instructions, userSettings?.personalization?.customInstructions]
    .filter(Boolean)
    .join("\n\n");
  if (instructions) systemParts.push(instructions);

  const activeMemories = (memories ?? []).filter(
    (memory) => memory.enabled && memory.content.trim(),
  );
  if (activeMemories.length) {
    systemParts.push(
      `User memories (use when relevant):\n${activeMemories.map((memory) => `- ${memory.content}`).join("\n")}`,
    );
  }

  if (project?.files.length) {
    systemParts.push(
      `Project files available:\n${project.files.map((f) => `- ${f.name} (${f.mimeType})`).join("\n")}`,
    );
    const excerpts = project.files.filter((file) => file.content?.trim());
    if (excerpts.length) {
      systemParts.push(
        `Project file excerpts:\n${excerpts
          .map((file) => `<file name="${file.name}">\n${file.content}\n</file>`)
          .join("\n")}`,
      );
    }
  }

  const activeTools = (tools?.list() ?? []).filter(
    (tool) => tool.system || (selectedToolIds ?? []).includes(tool.id),
  );
  if (activeTools.length) {
    systemParts.push(
      `Available tools: ${activeTools.map((tool) => `${tool.id}: ${tool.description}`).join("; ")}`,
    );
  }

  const messages: LLMMessage[] = [];
  if (systemParts.length) messages.push({ role: "system", content: systemParts.join("\n\n") });
  messages.push(...toLLMMessages(visibleMessages(conversation)));
  return messages;
}
