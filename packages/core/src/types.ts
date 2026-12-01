/**
 * Core domain types shared by every engine and UI layer.
 * These types are provider-agnostic and framework-agnostic.
 */

export type Role = "system" | "user" | "assistant" | "tool";

export type Id = string;

export type IsoDate = string;

export interface Source {
  id: string;
  title: string;
  url?: string;
  snippet?: string;
  favicon?: string;
  publishedAt?: string;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: unknown;
  status: "pending" | "running" | "success" | "error";
  result?: unknown;
  error?: string;
  startedAt?: IsoDate;
  finishedAt?: IsoDate;
}

export type AttachmentKind = "image" | "file" | "audio";

export interface Attachment {
  id: Id;
  kind: AttachmentKind;
  name: string;
  mimeType: string;
  size: number;
  /** Object URL or remote URL for preview. */
  url?: string;
  storageKey?: string;
  width?: number;
  height?: number;
  status: "uploading" | "ready" | "error";
  progress: number;
  error?: string;
  createdAt: IsoDate;
}

import type { RichBlock } from "./rich/schema";

export type { RichBlock };

export type MessageStatus = "pending" | "streaming" | "complete" | "stopped" | "error";

export interface Message {
  id: Id;
  conversationId: Id;
  role: Role;
  /** Markdown content. Tool messages store a serialized result. */
  content: string;
  /** Structured content blocks produced alongside the text. */
  rich?: RichBlock[];
  attachments?: Attachment[];
  sources?: Source[];
  toolCalls?: ToolCall[];
  modelId?: string;
  status: MessageStatus;
  error?: string;
  /** Tree parent. `null` marks a root message. */
  parentId: Id | null;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  /** Token accounting reported by the provider, when available. */
  usage?: { inputTokens?: number; outputTokens?: number };
  /** Free-form annotations used by feature modules (feedback, read-aloud, etc.). */
  meta?: Record<string, unknown>;
}

export interface Draft {
  conversationId: Id | "new";
  text: string;
  modelId?: string;
  attachments?: Attachment[];
  updatedAt: IsoDate;
}

export interface Conversation {
  id: Id;
  title: string;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  projectId?: Id;
  pinned?: boolean;
  archived?: boolean;
  temporary?: boolean;
  modelId?: string;
  /** Ordered messages; branch structure is encoded by `parentId`. */
  messages: Message[];
  /** Current leaf; the visible path is derived by walking parents. */
  activeLeafId?: Id;
  /** Draft text persisted per conversation. */
  draft?: string;
  shared?: { url: string; createdAt: IsoDate; revokedAt?: IsoDate };
  meta?: Record<string, unknown>;
}

export interface ProjectFile {
  id: Id;
  name: string;
  mimeType: string;
  size: number;
  url?: string;
  storageKey?: string;
  /** Extracted text for text-like reference files, capped by the UI. */
  content?: string;
  createdAt: IsoDate;
}

export interface Project {
  id: Id;
  name: string;
  description?: string;
  instructions?: string;
  color?: string;
  icon?: string;
  files: ProjectFile[];
  createdAt: IsoDate;
  updatedAt: IsoDate;
  archived?: boolean;
  shared?: { url: string; createdAt: IsoDate; revokedAt?: IsoDate };
  meta?: Record<string, unknown>;
}

export interface ModelDefinition {
  id: string;
  name: string;
  description?: string;
  family?: string;
  /** Reasoning levels exposed for this model. */
  reasoningLevels?: { id: string; name: string; description?: string }[];
  defaultReasoningLevel?: string;
  contextWindow?: number;
  capabilities?: { vision?: boolean; tools?: boolean; audio?: boolean; images?: boolean };
  badge?: string;
  disabled?: boolean;
  /** Higher sorts first. */
  order?: number;
}

export interface ToolDefinition<TArgs = unknown, TResult = unknown> {
  id: string;
  name: string;
  description: string;
  icon?: string;
  category?: "web" | "image" | "research" | "agent" | "study" | "document" | "custom";
  /** When true the tool is offered inside the composer plus menu. */
  picker?: boolean;
  /** When true the tool is automatically available to the model. */
  system?: boolean;
  /** JSON schema used for provider tool calling. */
  parameters?: Record<string, unknown>;
  execute?: (args: TArgs, ctx: ToolExecutionContext) => Promise<TResult>;
  renderResult?: string;
}

export interface ToolExecutionContext {
  conversationId?: Id;
  projectId?: Id;
  signal?: AbortSignal;
  meta?: Record<string, unknown>;
}

export interface AppDefinition {
  id: string;
  name: string;
  description: string;
  icon?: string;
  category?: string;
  developer?: string;
  capabilities?: string[];
  permissions?: string[];
  /** Tool ids exposed by this application. */
  tools?: string[];
  auth?: "oauth" | "api-key" | "none";
  docsUrl?: string;
}

export interface AppConnection {
  appId: string;
  status: "connected" | "disconnected" | "expired" | "error";
  accountLabel?: string;
  connectedAt?: IsoDate;
  error?: string;
}

export interface ImageGeneration {
  id: Id;
  prompt: string;
  status: "pending" | "running" | "complete" | "error" | "cancelled";
  images: { id: string; url: string; width?: number; height?: number; revisedPrompt?: string }[];
  createdAt: IsoDate;
  updatedAt: IsoDate;
  error?: string;
  conversationId?: Id;
  modelId?: string;
  references?: Attachment[];
  meta?: Record<string, unknown>;
}

export interface UserSettings {
  theme: "light" | "dark" | "system";
  language: string;
  direction?: "ltr" | "rtl";
  personalization: {
    nickname?: string;
    occupation?: string;
    traits?: string;
    customInstructions?: string;
    aboutUser?: string;
  };
  memoryEnabled: boolean;
  notifications: { productUpdates: boolean; research: boolean; completion: boolean };
  dataControls: { improveModel: boolean; sharedLinks: boolean };
  accessibility: { reduceMotion: boolean; highContrast: boolean; fontSize: "sm" | "base" | "lg" };
  voice: { autoReadResponses: boolean; voiceId?: string };
  defaultModelId?: string;
  archivedChatsEnabled: boolean;
  conversationSort?: "recent" | "oldest" | "title";
}

export interface MemoryRecord {
  id: Id;
  content: string;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  sourceConversationId?: Id;
  enabled: boolean;
}

export interface UserProfile {
  id: Id;
  name: string;
  email?: string;
  avatarUrl?: string;
  plan: "free" | "plus" | "pro" | "team" | "enterprise";
}

export const DEFAULT_SETTINGS: UserSettings = {
  theme: "system",
  language: "en",
  personalization: {},
  memoryEnabled: false,
  notifications: { productUpdates: false, research: false, completion: true },
  dataControls: { improveModel: false, sharedLinks: false },
  accessibility: { reduceMotion: false, highContrast: false, fontSize: "base" },
  voice: { autoReadResponses: false },
  archivedChatsEnabled: true,
  conversationSort: "recent",
};
