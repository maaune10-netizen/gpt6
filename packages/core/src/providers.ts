import type {
  AppConnection,
  AppDefinition,
  Attachment,
  Conversation,
  ImageGeneration,
  MemoryRecord,
  ModelDefinition,
  Project,
  Source,
  ToolDefinition,
  UserProfile,
  UserSettings,
  Draft,
  RichBlock,
} from "./types";

/* ------------------------------------------------------------------ */
/* LLM                                                                 */
/* ------------------------------------------------------------------ */

export interface LLMMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  attachments?: Attachment[];
  toolCallId?: string;
  name?: string;
}

export interface LLMRequest {
  messages: LLMMessage[];
  modelId: string;
  reasoningLevel?: string;
  tools?: ToolDefinition[];
  temperature?: number;
  system?: string;
  signal?: AbortSignal;
}

export type LLMEvent =
  | { type: "delta"; text: string }
  | { type: "reasoning"; text: string }
  | { type: "tool-call"; call: { id: string; name: string; arguments: unknown } }
  | { type: "sources"; sources: Source[] }
  | { type: "rich"; blocks: RichBlock[] }
  | { type: "usage"; inputTokens?: number; outputTokens?: number }
  | { type: "done" }
  | { type: "error"; message: string; retryable?: boolean };

export interface LLMProvider {
  id: string;
  /** Streams a completion. Implementations MUST honour `signal`. */
  stream(request: LLMRequest): AsyncIterable<LLMEvent>;
  listModels?(): Promise<ModelDefinition[]>;
}

export interface EmbeddingProvider {
  id: string;
  embed(texts: string[]): Promise<number[][]>;
}

/** Durable user memories. The chat engine can include enabled records in context. */
export interface MemoryProvider {
  id: string;
  add(input: { content: string; conversationId?: string }): Promise<MemoryRecord>;
  list(): Promise<MemoryRecord[]>;
  remove(id: string): Promise<void>;
  search?(query: string): Promise<MemoryRecord[]>;
}

export interface AuthenticationProvider {
  id: string;
  getUser(): Promise<UserProfile | null>;
  signOut(): Promise<void>;
  /** Optional interactive flow owned by the host application. */
  signIn?(): Promise<UserProfile>;
}

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

export interface PersistedState {
  version: number;
  conversations: Record<string, Conversation>;
  conversationOrder: string[];
  projects: Record<string, Project>;
  projectOrder: string[];
  settings: UserSettings;
  profile: UserProfile;
  models: ModelDefinition[];
  memories?: MemoryRecord[];
  images?: ImageGeneration[];
  drafts?: Record<string, Draft>;
  savedAt: string;
}

export interface PersistenceAdapter {
  id: string;
  load(): Promise<PersistedState | null>;
  save(state: PersistedState): Promise<void>;
  /** Optional: clear all persisted data. */
  clear?(): Promise<void>;
  /** Optional: notified when another tab writes state. */
  subscribe?(listener: (state: PersistedState) => void): () => void;
}

/* ------------------------------------------------------------------ */
/* Storage (binary/objects)                                            */
/* ------------------------------------------------------------------ */

export interface UploadOptions {
  signal?: AbortSignal;
  onProgress?: (progress: number) => void;
}

export interface StoredFile {
  key: string;
  url: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface StorageProvider {
  id: string;
  upload(file: File | Blob, options?: UploadOptions): Promise<StoredFile>;
  remove(key: string): Promise<void>;
  getUrl(key: string): Promise<string | null>;
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

export interface SearchHit {
  conversationId: string;
  title: string;
  snippet: string;
  score: number;
  updatedAt: string;
  projectId?: string;
}

export interface SearchQuery {
  text: string;
  projectId?: string;
  includeArchived?: boolean;
  limit?: number;
}

export interface SearchProvider {
  id: string;
  search(query: SearchQuery): Promise<SearchHit[]>;
}

/* ------------------------------------------------------------------ */
/* Images                                                              */
/* ------------------------------------------------------------------ */

export interface ImageRequest {
  prompt: string;
  count?: number;
  size?: "1024x1024" | "1536x1024" | "1024x1536" | "auto";
  modelId?: string;
  references?: Attachment[];
  signal?: AbortSignal;
}

export interface ImageResult {
  id: string;
  url: string;
  width?: number;
  height?: number;
  revisedPrompt?: string;
}

export interface ImageProvider {
  id: string;
  generate(request: ImageRequest): Promise<ImageResult[]>;
  cancel?(jobId: string): void;
}

/* ------------------------------------------------------------------ */
/* Voice                                                               */
/* ------------------------------------------------------------------ */

export interface STTProvider {
  id: string;
  start(options: {
    language?: string;
    onPartial: (text: string) => void;
    onFinal: (text: string) => void;
    onError: (error: Error) => void;
  }): Promise<{ stop: () => void }>;
}

export interface TTSProvider {
  id: string;
  speak(text: string, options?: { voiceId?: string; signal?: AbortSignal }): Promise<void>;
  cancel(): void;
}

export interface RealtimeVoiceProvider {
  id: string;
  connect(options: {
    onState: (state: "connecting" | "listening" | "thinking" | "speaking" | "idle") => void;
    onTranscript: (role: "user" | "assistant", text: string, final: boolean) => void;
    onError: (error: Error) => void;
  }): Promise<{
    sendAudio: (chunk: ArrayBuffer) => void;
    interrupt: () => void;
    close: () => void;
  }>;
}

/* ------------------------------------------------------------------ */
/* Applications                                                        */
/* ------------------------------------------------------------------ */

export interface ApplicationsProvider {
  id: string;
  listApps(): Promise<AppDefinition[]>;
  listConnections(): Promise<AppConnection[]>;
  connect(appId: string): Promise<AppConnection>;
  disconnect(appId: string): Promise<void>;
  /** Optional OAuth callback handling delegated to the host app. */
  beginAuth?(appId: string): Promise<{ url: string }>;
}

/* ------------------------------------------------------------------ */
/* Tools / functions                                                   */
/* ------------------------------------------------------------------ */

export interface ToolsProvider {
  id: string;
  listTools(): Promise<ToolDefinition[]>;
}

/* ------------------------------------------------------------------ */
/* Messaging / sharing                                                 */
/* ------------------------------------------------------------------ */

export interface ShareResult {
  url: string;
  createdAt: string;
}

export interface SharedConversation {
  token: string;
  conversation: import("./types").Conversation;
  sharedAt: string;
}

export interface ShareProvider {
  id: string;
  shareConversation(conversationId: string): Promise<ShareResult>;
  revokeConversation(conversationId: string): Promise<void>;
  sharedConversations(): Promise<{ conversationId: string; url: string; createdAt: string }[]>;
  /** Resolve a public token to a read-only conversation. */
  resolveShared?(token: string): Promise<SharedConversation | null>;
}

/** Public aggregate of everything the experience needs. */
export interface ExperienceProviders {
  llm: LLMProvider;
  persistence?: PersistenceAdapter;
  storage?: StorageProvider;
  search?: SearchProvider;
  images?: ImageProvider;
  stt?: STTProvider;
  tts?: TTSProvider;
  realtimeVoice?: RealtimeVoiceProvider;
  applications?: ApplicationsProvider;
  share?: ShareProvider;
  memory?: MemoryProvider;
  auth?: AuthenticationProvider;
}
