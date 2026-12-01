import { createStore, type Store, type Unsubscribe } from "../store";
import { createId, deriveTitle, nowIso } from "../utils";
import type {
  Attachment,
  Conversation,
  Message,
  ModelDefinition,
  Project,
  Source,
  ToolCall,
  ToolDefinition,
  UserSettings,
  MemoryRecord,
} from "../types";
import type { LLMMessage, LLMProvider } from "../providers";
import type { Registry } from "../registry";
import type { RichBlock } from "../rich/schema";
import { branchInfo, deepestLeaf, visibleMessages } from "./branches";
import { buildContextMessages } from "./context";

export interface ChatSnapshot {
  conversations: Record<string, Conversation>;
  order: string[];
}

export interface ChatEngineState extends ChatSnapshot {
  activeId: string | null;
  streaming: Record<string, { messageId: string; startedAt: number } | undefined>;
  error: string | null;
  hydrated: boolean;
}

export interface ChatEngineOptions {
  provider: LLMProvider;
  tools?: Registry<ToolDefinition>;
  models?: Registry<ModelDefinition>;
  systemPrompt?: string;
  getProjects?: () => Record<string, Project>;
  getSettings?: () => UserSettings | undefined;
  getMemories?: () => MemoryRecord[];
  initial?: Partial<ChatSnapshot>;
  persist?: (snapshot: ChatSnapshot) => void;
  idFactory?: (prefix: string) => string;
  maxToolRounds?: number;
  now?: () => string;
}

export interface SendInput {
  text: string;
  conversationId?: string;
  projectId?: string;
  modelId?: string;
  reasoningLevel?: string;
  attachments?: Attachment[];
  toolIds?: string[];
  temporary?: boolean;
}

export interface SendResult {
  conversationId: string;
  userMessageId: string;
  assistantMessageId: string;
}

export interface GenerationOptions {
  modelId?: string;
  reasoningLevel?: string;
  toolIds?: string[];
}

type MessagePatch = Partial<Omit<Message, "id" | "conversationId">>;

const DEFAULT_TITLE = "New chat";

export class ChatEngine {
  private readonly store: Store<ChatEngineState>;
  private readonly provider: LLMProvider;
  private readonly tools?: Registry<ToolDefinition>;
  private readonly models?: Registry<ModelDefinition>;
  private readonly options: ChatEngineOptions;
  private readonly aborters = new Map<string, AbortController>();
  private persistTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(options: ChatEngineOptions) {
    this.options = options;
    this.provider = options.provider;
    this.tools = options.tools;
    this.models = options.models;
    this.store = createStore<ChatEngineState>({
      conversations: options.initial?.conversations ?? {},
      order: options.initial?.order ?? [],
      activeId: null,
      streaming: {},
      error: null,
      hydrated: false,
    });
  }

  private id(prefix: string): string {
    return this.options.idFactory?.(prefix) ?? createId(prefix);
  }

  private now(): string {
    return this.options.now?.() ?? nowIso();
  }

  getState = (): ChatEngineState => this.store.getState();

  subscribe = (listener: (state: ChatEngineState) => void): Unsubscribe =>
    this.store.subscribe(listener);

  hydrate(snapshot: ChatSnapshot, activeId?: string | null): void {
    this.store.setState((prev) => ({
      ...prev,
      conversations: snapshot.conversations,
      order: snapshot.order.length ? snapshot.order : Object.keys(snapshot.conversations),
      activeId: activeId === undefined ? (prev.activeId ?? null) : activeId,
      hydrated: true,
    }));
  }

  private persistedSnapshot(): ChatSnapshot {
    const { conversations, order } = this.store.getState();
    return {
      conversations: Object.fromEntries(
        Object.entries(conversations).filter(([, conversation]) => !conversation.temporary),
      ),
      order: order.filter((id) => !conversations[id]?.temporary),
    };
  }

  private persistNow(): void {
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
      this.persistTimer = undefined;
    }
    this.options.persist?.(this.persistedSnapshot());
  }

  flush = (): void => this.persistNow();

  private schedulePersist(): void {
    if (this.persistTimer) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      this.persistTimer = undefined;
      this.options.persist?.(this.persistedSnapshot());
    }, 180);
  }

  private updateConversation(
    id: string,
    updater: (conversation: Conversation) => Conversation,
  ): void {
    this.store.setState((prev) => {
      const conversation = prev.conversations[id];
      if (!conversation) return prev;
      return { ...prev, conversations: { ...prev.conversations, [id]: updater(conversation) } };
    });
  }

  private patchMessage(conversationId: string, messageId: string, patch: MessagePatch): void {
    this.updateConversation(conversationId, (conversation) => ({
      ...conversation,
      updatedAt: this.now(),
      messages: conversation.messages.map((message) =>
        message.id === messageId ? { ...message, ...patch, updatedAt: this.now() } : message,
      ),
    }));
  }

  getActiveConversation = (): Conversation | undefined => {
    const { activeId, conversations } = this.store.getState();
    return activeId ? conversations[activeId] : undefined;
  };

  createConversation(input?: {
    projectId?: string;
    title?: string;
    modelId?: string;
    temporary?: boolean;
    activate?: boolean;
  }): Conversation {
    const timestamp = this.now();
    const conversation: Conversation = {
      id: this.id("conv"),
      title: input?.title ?? DEFAULT_TITLE,
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [],
      projectId: input?.projectId,
      modelId: input?.modelId,
      temporary: input?.temporary,
    };
    this.store.setState((prev) => ({
      ...prev,
      conversations: { ...prev.conversations, [conversation.id]: conversation },
      order: conversation.temporary ? prev.order : [conversation.id, ...prev.order],
      activeId: input?.activate === false ? prev.activeId : conversation.id,
      error: null,
    }));
    this.schedulePersist();
    return conversation;
  }

  selectConversation = (id: string | null): void => {
    this.store.setState((prev) => ({ ...prev, activeId: id }));
  };

  renameConversation = (id: string, title: string): void => {
    const trimmed = title.trim();
    if (!trimmed) return;
    this.updateConversation(id, (conversation) => ({
      ...conversation,
      title: trimmed,
      updatedAt: this.now(),
    }));
    this.schedulePersist();
  };

  setPinned = (id: string, pinned: boolean): void => {
    this.updateConversation(id, (conversation) => ({
      ...conversation,
      pinned,
      updatedAt: this.now(),
    }));
    this.schedulePersist();
  };

  setArchived = (id: string, archived: boolean): void => {
    this.updateConversation(id, (conversation) => ({
      ...conversation,
      archived,
      updatedAt: this.now(),
    }));
    if (archived && this.store.getState().activeId === id) {
      this.store.setState((prev) => ({ ...prev, activeId: null }));
    }
    this.persistNow();
  };

  removeConversation = (id: string): void => {
    this.aborters.get(id)?.abort();
    this.aborters.delete(id);
    this.store.setState((prev) => {
      const { [id]: _removed, ...rest } = prev.conversations;
      const { [id]: _streaming, ...restStreaming } = prev.streaming;
      return {
        ...prev,
        conversations: rest,
        order: prev.order.filter((conversationId) => conversationId !== id),
        streaming: restStreaming,
        activeId: prev.activeId === id ? null : prev.activeId,
      };
    });
    this.persistNow();
  };

  moveToProject = (id: string, projectId: string | undefined): void => {
    this.updateConversation(id, (conversation) => ({
      ...conversation,
      projectId,
      updatedAt: this.now(),
    }));
    this.schedulePersist();
  };

  setModel = (id: string, modelId: string): void => {
    this.updateConversation(id, (conversation) => ({
      ...conversation,
      modelId,
      updatedAt: this.now(),
    }));
    this.schedulePersist();
  };

  setDraft = (conversationId: string | "new", text: string): void => {
    if (conversationId === "new") {
      this.updateDraftKey("new", text);
      return;
    }
    if (!this.store.getState().conversations[conversationId]) return;
    this.updateConversation(conversationId, (conversation) => ({ ...conversation, draft: text }));
    this.schedulePersist();
  };

  private updateDraftKey(key: "new", text: string): void {
    // New-chat drafts are not attached to a conversation yet; they live in
    // the keyed draft map managed by the experience store.
    this.newChatDrafts.set(key, text);
  }

  private newChatDrafts = new Map<string, string>();

  getNewChatDraft = (): string => this.newChatDrafts.get("new") ?? "";

  setActiveLeaf = (conversationId: string, messageId: string): void => {
    this.updateConversation(conversationId, (conversation) => ({
      ...conversation,
      activeLeafId: messageId,
      updatedAt: this.now(),
    }));
    this.schedulePersist();
  };

  selectBranch = (conversationId: string, siblingMessageId: string): void => {
    const conversation = this.store.getState().conversations[conversationId];
    if (!conversation) return;
    const leaf = deepestLeaf(conversation.messages, siblingMessageId);
    this.setActiveLeaf(conversationId, leaf);
  };

  branchInfo = (conversationId: string, messageId: string) => {
    const conversation = this.store.getState().conversations[conversationId];
    if (!conversation) return { index: 0, total: 1, siblings: [] as Message[] };
    return branchInfo(conversation.messages, messageId);
  };

  setFeedback = (
    conversationId: string,
    messageId: string,
    feedback: "up" | "down" | null,
  ): void => {
    this.updateConversation(conversationId, (conversation) => ({
      ...conversation,
      messages: conversation.messages.map((message) =>
        message.id === messageId ? { ...message, meta: { ...message.meta, feedback } } : message,
      ),
    }));
    this.schedulePersist();
  };

  markShared = (conversationId: string, url: string): void => {
    this.updateConversation(conversationId, (conversation) => ({
      ...conversation,
      shared: { url, createdAt: this.now() },
    }));
    this.schedulePersist();
  };

  markUnshared = (conversationId: string): void => {
    this.updateConversation(conversationId, (conversation) => ({
      ...conversation,
      shared: conversation.shared ? { ...conversation.shared, revokedAt: this.now() } : undefined,
    }));
    this.schedulePersist();
  };

  send = async (input: SendInput): Promise<SendResult> => {
    const text = input.text.trim();
    if (!text && !input.attachments?.length) throw new Error("Message text is required");

    let conversationId = input.conversationId ?? this.store.getState().activeId ?? undefined;
    if (!conversationId || !this.store.getState().conversations[conversationId]) {
      const created = this.createConversation({
        projectId: input.projectId,
        modelId: input.modelId,
        temporary: input.temporary,
      });
      conversationId = created.id;
    }
    if (this.aborters.has(conversationId)) {
      throw new Error("A response is already streaming in this conversation");
    }

    const conversation = this.store.getState().conversations[conversationId];
    if (!conversation) throw new Error("Conversation not found");

    const timestamp = this.now();
    const parentId = conversation.activeLeafId ?? null;
    const userMessage: Message = {
      id: this.id("msg"),
      conversationId,
      role: "user",
      content: text,
      attachments: input.attachments,
      status: "complete",
      parentId,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const assistantMessage: Message = {
      id: this.id("msg"),
      conversationId,
      role: "assistant",
      content: "",
      status: "pending",
      parentId: userMessage.id,
      modelId: input.modelId ?? conversation.modelId,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.updateConversation(conversationId, (current) => ({
      ...current,
      title:
        current.title === DEFAULT_TITLE || !current.title
          ? deriveTitle(text || "New chat")
          : current.title,
      modelId: input.modelId ?? current.modelId,
      projectId: input.projectId ?? current.projectId,
      messages: [...current.messages, userMessage, assistantMessage],
      activeLeafId: assistantMessage.id,
      draft: "",
      updatedAt: timestamp,
    }));
    this.newChatDrafts.delete("new");
    this.schedulePersist();

    await this.runGeneration(conversationId, assistantMessage.id, {
      modelId: input.modelId,
      reasoningLevel: input.reasoningLevel,
      toolIds: input.toolIds,
    });

    return {
      conversationId,
      userMessageId: userMessage.id,
      assistantMessageId: assistantMessage.id,
    };
  };

  regenerate = async (messageId: string, options?: GenerationOptions): Promise<void> => {
    const conversation = this.findConversationByMessage(messageId);
    if (!conversation) throw new Error("Message not found");
    const target = conversation.messages.find((message) => message.id === messageId);
    if (!target || target.role !== "assistant")
      throw new Error("Only assistant messages can be regenerated");
    if (this.aborters.has(conversation.id)) throw new Error("A response is already streaming");

    const timestamp = this.now();
    const assistant: Message = {
      id: this.id("msg"),
      conversationId: conversation.id,
      role: "assistant",
      content: "",
      status: "pending",
      parentId: target.parentId,
      modelId: options?.modelId ?? target.modelId ?? conversation.modelId,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    // Keep ordering stable: regenerated sibling sorts after the existing ones.
    const createdAt = new Date(Date.now() + 1).toISOString();
    assistant.createdAt = createdAt;

    this.updateConversation(conversation.id, (current) => ({
      ...current,
      messages: [...current.messages, assistant],
      activeLeafId: assistant.id,
      updatedAt: timestamp,
    }));
    this.schedulePersist();
    await this.runGeneration(conversation.id, assistant.id, options);
  };

  editMessage = async (messageId: string, text: string): Promise<SendResult> => {
    const conversation = this.findConversationByMessage(messageId);
    if (!conversation) throw new Error("Message not found");
    const target = conversation.messages.find((message) => message.id === messageId);
    if (!target || target.role !== "user") throw new Error("Only user messages can be edited");
    if (this.aborters.has(conversation.id)) throw new Error("A response is already streaming");

    const timestamp = this.now();
    const userMessage: Message = {
      ...target,
      id: this.id("msg"),
      content: text,
      status: "complete",
      createdAt: new Date(Date.now() + 1).toISOString(),
      updatedAt: timestamp,
    };
    const assistantMessage: Message = {
      id: this.id("msg"),
      conversationId: conversation.id,
      role: "assistant",
      content: "",
      status: "pending",
      parentId: userMessage.id,
      modelId: target.modelId ?? conversation.modelId,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.updateConversation(conversation.id, (current) => ({
      ...current,
      messages: [...current.messages, userMessage, assistantMessage],
      activeLeafId: assistantMessage.id,
      updatedAt: timestamp,
    }));
    this.schedulePersist();

    await this.runGeneration(conversation.id, assistantMessage.id, {
      modelId: userMessage.modelId,
    });
    return {
      conversationId: conversation.id,
      userMessageId: userMessage.id,
      assistantMessageId: assistantMessage.id,
    };
  };

  stop = (conversationId?: string): void => {
    const id = conversationId ?? this.store.getState().activeId;
    if (!id) return;
    this.aborters.get(id)?.abort();
  };

  deleteMessage = (messageId: string): void => {
    const conversation = this.findConversationByMessage(messageId);
    if (!conversation) return;
    const removal = new Set<string>();
    const collect = (id: string) => {
      if (removal.has(id)) return;
      removal.add(id);
      for (const child of conversation.messages.filter((m) => m.parentId === id)) collect(child.id);
    };
    collect(messageId);
    const remaining = conversation.messages.filter((m) => !removal.has(m.id));
    const activeLeafId =
      conversation.activeLeafId && removal.has(conversation.activeLeafId)
        ? remaining[remaining.length - 1]?.id
        : conversation.activeLeafId;
    this.updateConversation(conversation.id, (current) => ({
      ...current,
      messages: remaining,
      activeLeafId,
      updatedAt: this.now(),
    }));
    this.schedulePersist();
  };

  private findConversationByMessage(messageId: string): Conversation | undefined {
    const { conversations } = this.store.getState();
    return Object.values(conversations).find((conversation) =>
      conversation.messages.some((message) => message.id === messageId),
    );
  }

  private resolveModel(
    conversation: Conversation,
    requested?: string,
  ): ModelDefinition | undefined {
    const models = this.models?.list() ?? [];
    const modelId = requested ?? conversation.modelId;
    return (
      models.find((model) => model.id === modelId) ?? models.find((m) => !m.disabled) ?? models[0]
    );
  }

  private async runGeneration(
    conversationId: string,
    assistantMessageId: string,
    options?: GenerationOptions,
  ): Promise<void> {
    const controller = new AbortController();
    this.aborters.set(conversationId, controller);
    this.store.setState((prev) => ({
      ...prev,
      streaming: {
        ...prev.streaming,
        [conversationId]: { messageId: assistantMessageId, startedAt: Date.now() },
      },
      error: null,
    }));

    try {
      const conversation = this.store.getState().conversations[conversationId];
      if (!conversation) throw new Error("Conversation not found");
      const model = this.resolveModel(conversation, options?.modelId);
      const project = conversation.projectId
        ? this.options.getProjects?.()[conversation.projectId]
        : undefined;

      let accumulated = "";
      let richBlocks: RichBlock[] = [];
      let sources: Source[] = [];
      let pendingToolCalls: ToolCall[] = [];
      let lastFlush = 0;
      const flush = (force: boolean) => {
        const time = Date.now();
        if (!force && time - lastFlush < 33) return;
        lastFlush = time;
        this.patchMessage(conversationId, assistantMessageId, {
          content: accumulated,
          status: "streaming",
          ...(richBlocks.length ? { rich: richBlocks } : {}),
          ...(sources.length ? { sources } : {}),
          ...(pendingToolCalls.length ? { toolCalls: pendingToolCalls } : {}),
        });
      };

      this.patchMessage(conversationId, assistantMessageId, { status: "streaming" });

      const maxRounds = this.options.maxToolRounds ?? 3;
      let round = 0;
      let messages: LLMMessage[] = buildContextMessages({
        conversation: {
          ...conversation,
          activeLeafId:
            conversation.messages.find((m) => m.id === assistantMessageId)?.parentId ?? undefined,
        },
        project,
        models: this.models,
        tools: this.tools,
        selectedToolIds: options?.toolIds,
        systemPrompt: this.options.systemPrompt,
        userSettings: this.options.getSettings?.(),
        memories: this.options.getMemories?.(),
      });

      for (;;) {
        const stream = this.provider.stream({
          messages,
          modelId: model?.id ?? "default",
          reasoningLevel: options?.reasoningLevel,
          tools: (this.tools?.list() ?? []).filter(
            (tool) => tool.system || (options?.toolIds ?? []).includes(tool.id),
          ),
          signal: controller.signal,
        });

        const roundCalls: ToolCall[] = [];
        for await (const event of stream) {
          if (controller.signal.aborted) break;
          if (event.type === "delta") {
            accumulated += event.text;
            flush(false);
          }
          if (event.type === "rich") richBlocks = [...richBlocks, ...event.blocks];
          if (event.type === "sources") sources = [...sources, ...event.sources].slice(0, 20);
          if (event.type === "tool-call") {
            const call: ToolCall = {
              id: event.call.id,
              name: event.call.name,
              arguments: event.call.arguments,
              status: "pending",
            };
            roundCalls.push(call);
            pendingToolCalls = [...pendingToolCalls, call];
          }
          if (event.type === "error") throw new Error(event.message);
        }
        flush(true);

        if (controller.signal.aborted || roundCalls.length === 0 || round >= maxRounds) break;

        for (const call of roundCalls) {
          const tool = this.tools?.get(call.name);
          if (!tool?.execute) {
            call.status = "error";
            call.error = `Tool "${call.name}" is not executable in this client`;
            continue;
          }
          call.status = "running";
          call.startedAt = this.now();
          this.patchMessage(conversationId, assistantMessageId, {
            toolCalls: [...pendingToolCalls],
          });
          try {
            call.result = await tool.execute(call.arguments, {
              conversationId,
              projectId: conversation.projectId,
              signal: controller.signal,
            });
            call.status = "success";
          } catch (error) {
            call.status = "error";
            call.error = error instanceof Error ? error.message : String(error);
          } finally {
            call.finishedAt = this.now();
          }
          const toolMessage: Message = {
            id: this.id("msg"),
            conversationId,
            role: "tool",
            content: serializeToolResult(call),
            status: "complete",
            parentId: assistantMessageId,
            toolCalls: [call],
            createdAt: new Date(Date.now() + roundCalls.indexOf(call) + 1).toISOString(),
            updatedAt: this.now(),
          };
          this.updateConversation(conversationId, (current) => ({
            ...current,
            messages: [...current.messages, toolMessage],
            activeLeafId: toolMessage.id,
          }));
        }

        messages = [
          ...messages,
          { role: "assistant", content: accumulated || "(tool call)" },
          ...roundCalls.map<LLMMessage>((call) => ({
            role: "tool",
            content: serializeToolResult(call),
            toolCallId: call.id,
            name: call.name,
          })),
        ];
        round += 1;
      }

      const stopped = controller.signal.aborted;
      this.patchMessage(conversationId, assistantMessageId, {
        content: accumulated,
        rich: richBlocks.length ? richBlocks : undefined,
        sources: sources.length ? sources : undefined,
        toolCalls: pendingToolCalls.length ? pendingToolCalls : undefined,
        status: stopped ? "stopped" : "complete",
      });
      if (!stopped && !accumulated && richBlocks.length === 0) {
        this.patchMessage(conversationId, assistantMessageId, {
          status: "error",
          error: "The provider returned an empty response.",
        });
      }
    } catch (error) {
      const aborted = controller.signal.aborted;
      this.patchMessage(conversationId, assistantMessageId, {
        status: aborted ? "stopped" : "error",
        error: aborted ? undefined : error instanceof Error ? error.message : String(error),
      });
      if (!aborted) {
        this.store.setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error.message : String(error),
        }));
      }
    } finally {
      this.aborters.delete(conversationId);
      this.store.setState((prev) => {
        const { [conversationId]: _removed, ...rest } = prev.streaming;
        return { ...prev, streaming: rest };
      });
      this.persistNow();
    }
  }

  /** Exposed for host apps that observe streaming text elsewhere. */
  getVisibleMessages(conversationId: string): Message[] {
    const conversation = this.store.getState().conversations[conversationId];
    return conversation ? visibleMessages(conversation) : [];
  }
}

function serializeToolResult(call: ToolCall): string {
  if (call.status === "error") return JSON.stringify({ error: call.error });
  try {
    return typeof call.result === "string" ? call.result : JSON.stringify(call.result ?? null);
  } catch {
    return JSON.stringify({ error: "Unserializable tool result" });
  }
}

/** Factory form used by consumers that do not want to import the class. */
export function createChatEngine(options: ChatEngineOptions): ChatEngine {
  return new ChatEngine(options);
}
