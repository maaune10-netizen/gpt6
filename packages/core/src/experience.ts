import { createStore, type Store, type Unsubscribe } from "./store";
import { ChatEngine } from "./chat/engine";
import { ProjectEngine } from "./projects/engine";
import { ImageEngine } from "./images/engine";
import { AppEngine } from "./apps/engine";
import { SettingsStore } from "./settings/store";
import { VoiceEngine } from "./voice/engine";
import { ContextMenuEngine } from "./menus/engine";
import { createToolRegistry, builtinTools, type ToolRegistry } from "./tools/registry";
import { Registry } from "./registry";
import { LocalSearchProvider } from "./search/local";
import type {
  AppDefinition,
  MemoryRecord,
  ModelDefinition,
  ToolDefinition,
  UserProfile,
  UserSettings,
} from "./types";
import type { ExperienceProviders, PersistedState, SearchProvider } from "./providers";

export const PERSISTENCE_VERSION = 1;

export interface ExperienceConfig {
  providers: ExperienceProviders;
  models?: ModelDefinition[];
  tools?: ToolDefinition[];
  apps?: AppDefinition[];
  settings?: Partial<UserSettings>;
  systemPrompt?: string;
  persistenceKey?: string;
}

export interface ExperienceState {
  ready: boolean;
  error: string | null;
  profile: UserProfile;
  memories: MemoryRecord[];
}

const GUEST_PROFILE: UserProfile = {
  id: "local-user",
  name: "You",
  plan: "free",
};

/**
 * Composition root for headless engines. UI layers talk to this object and
 * never to the persistence adapter directly, which keeps every layer
 * replaceable.
 */
export class Experience {
  readonly chat: ChatEngine;
  readonly projects: ProjectEngine;
  readonly images: ImageEngine;
  readonly apps: AppEngine;
  readonly settings: SettingsStore;
  readonly voice: VoiceEngine;
  readonly menus = new ContextMenuEngine();
  readonly tools: ToolRegistry;
  readonly models: Registry<ModelDefinition>;
  readonly search: SearchProvider;
  readonly providers: ExperienceProviders;

  private readonly store: Store<ExperienceState>;
  private readonly config: ExperienceConfig;
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private disposed = false;
  private readonly beforeUnload = () => this.flush();
  private readonly onVisibility = () => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") this.flush();
  };

  constructor(config: ExperienceConfig) {
    this.config = config;
    this.providers = config.providers;

    this.models = new Registry<ModelDefinition>(
      config.models?.length ? config.models : [{ id: "default", name: "Default model" }],
    );
    this.tools = createToolRegistry([...builtinTools, ...(config.tools ?? [])]);
    this.settings = new SettingsStore({
      initial: config.settings,
      persist: () => this.scheduleSave(),
    });
    this.projects = new ProjectEngine({ persist: () => this.scheduleSave() });
    this.images = new ImageEngine({
      provider: config.providers.images,
      persist: () => this.scheduleSave(),
    });
    this.apps = new AppEngine({
      provider: config.providers.applications,
      initialApps: config.apps,
    });
    this.voice = new VoiceEngine({
      stt: config.providers.stt,
      tts: config.providers.tts,
      realtime: config.providers.realtimeVoice,
    });
    this.search = config.providers.search ?? new LocalSearchProvider(() => this.conversationList());
    this.chat = new ChatEngine({
      provider: config.providers.llm,
      tools: this.tools,
      models: this.models,
      systemPrompt: config.systemPrompt,
      getProjects: () => this.projects.getState().projects,
      getSettings: () => this.settings.getState(),
      getMemories: () =>
        this.settings.getState().memoryEnabled
          ? this.store.getState().memories.filter((memory) => memory.enabled)
          : [],
      persist: () => this.scheduleSave(),
    });
    this.store = createStore<ExperienceState>({
      ready: false,
      error: null,
      profile: GUEST_PROFILE,
      memories: [],
    });
  }

  getState = (): ExperienceState => this.store.getState();

  subscribe = (listener: (state: ExperienceState) => void): Unsubscribe =>
    this.store.subscribe(listener);

  conversationList = () => {
    const { conversations, order } = this.chat.getState();
    return order
      .map((id) => conversations[id])
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  };

  hydrate = async (): Promise<void> => {
    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", this.beforeUnload);
      document.addEventListener("visibilitychange", this.onVisibility);
    }
    try {
      const persistence = this.providers.persistence;
      const persisted = persistence ? await persistence.load() : null;
      if (persisted) {
        this.chat.hydrate({
          conversations: persisted.conversations ?? {},
          order: persisted.conversationOrder ?? [],
        });
        this.projects.hydrate({
          projects: persisted.projects ?? {},
          order: persisted.projectOrder ?? [],
        });
        if (persisted.images) {
          this.images.hydrate({
            generations: Object.fromEntries(persisted.images.map((image) => [image.id, image])),
            order: persisted.images.map((image) => image.id),
          });
        }
        if (persisted.settings) this.settings.hydrate(persisted.settings);
        if (persisted.models?.length) {
          for (const model of persisted.models) this.models.register(model);
        }
      }

      const profile = (await this.providers.auth?.getUser()) ?? persisted?.profile ?? GUEST_PROFILE;
      let memories = persisted?.memories ?? [];
      if (this.providers.memory) {
        try {
          memories = await this.providers.memory.list();
        } catch {
          // Keep persisted memories when the provider is temporarily unavailable.
        }
      }
      this.store.setState({ ready: true, error: null, profile, memories });

      if (this.providers.applications) await this.apps.load();
      if (!this.providers.persistence) this.store.setState((prev) => ({ ...prev, ready: true }));

      persistence?.subscribe?.((state) => {
        if (this.disposed) return;
        this.chat.hydrate({
          conversations: state.conversations ?? {},
          order: state.conversationOrder ?? [],
        });
      });
    } catch (error) {
      this.store.setState({
        ready: true,
        error: error instanceof Error ? error.message : String(error),
        profile: GUEST_PROFILE,
        memories: [],
      });
    }
  };

  private scheduleSave(): void {
    if (!this.providers.persistence || this.disposed) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = undefined;
      void this.save();
    }, 250);
  }

  /** Complete persisted snapshot, also used by data export. */
  exportData = (): PersistedState => {
    const { conversations, order } = this.chat.getState();
    const { projects, order: projectOrder } = this.projects.getState();
    const { generations, order: imageOrder } = this.images.getState();
    const permanentOrder = order.filter((id) => !conversations[id]?.temporary);
    const state: PersistedState = {
      version: PERSISTENCE_VERSION,
      conversations: Object.fromEntries(
        Object.entries(conversations).filter(([, conversation]) => !conversation.temporary),
      ),
      conversationOrder: permanentOrder,
      projects,
      projectOrder,
      settings: this.settings.getState(),
      profile: this.store.getState().profile,
      memories: this.store.getState().memories,
      models: this.models.list(),
      images: imageOrder
        .map((id) => generations[id])
        .filter((image): image is NonNullable<typeof image> => Boolean(image)),
      savedAt: new Date().toISOString(),
    };
    return state;
  };

  save = async (): Promise<void> => {
    const persistence = this.providers.persistence;
    if (!persistence) return;
    await persistence.save(this.exportData());
  };

  flush = (): void => {
    clearTimeout(this.saveTimer);
    this.saveTimer = undefined;
    void this.save();
  };

  destroy = (): void => {
    this.disposed = true;
    if (typeof window !== "undefined") {
      window.removeEventListener("pagehide", this.beforeUnload);
      document.removeEventListener("visibilitychange", this.onVisibility);
    }
    clearTimeout(this.saveTimer);
    this.chat.flush();
  };

  refreshMemories = async (): Promise<MemoryRecord[]> => {
    const provider = this.providers.memory;
    if (!provider) return this.store.getState().memories;
    const memories = await provider.list();
    this.store.setState((prev) => ({ ...prev, memories }));
    return memories;
  };

  addMemory = async (content: string, conversationId?: string): Promise<MemoryRecord | null> => {
    const trimmed = content.trim();
    if (!trimmed) return null;
    const provider = this.providers.memory;
    if (!provider) return null;
    const record = await provider.add({ content: trimmed, conversationId });
    this.store.setState((prev) => ({
      ...prev,
      memories: [...prev.memories.filter((m) => m.id !== record.id), record],
    }));
    this.scheduleSave();
    return record;
  };

  removeMemory = async (id: string): Promise<void> => {
    await this.providers.memory?.remove(id);
    this.store.setState((prev) => ({
      ...prev,
      memories: prev.memories.filter((memory) => memory.id !== id),
    }));
    this.scheduleSave();
  };

  shareConversation = async (conversationId: string): Promise<string | null> => {
    const share = this.providers.share;
    if (!share) return null;
    const result = await share.shareConversation(conversationId);
    this.chat.markShared(conversationId, result.url);
    return result.url;
  };

  unshareConversation = async (conversationId: string): Promise<void> => {
    await this.providers.share?.revokeConversation(conversationId);
    this.chat.markUnshared(conversationId);
    this.flush();
  };
}

export function createExperience(config: ExperienceConfig): Experience {
  return new Experience(config);
}
