import { createStore, type Store, type Unsubscribe } from "../store";
import { nowIso } from "../utils";
import type { ImageGeneration } from "../types";
import type { ImageProvider, ImageRequest } from "../providers";

export interface ImageEngineState {
  generations: Record<string, ImageGeneration>;
  order: string[];
  activeId: string | null;
  error: string | null;
}

export interface ImageEngineOptions {
  provider?: ImageProvider;
  initial?: { generations?: Record<string, ImageGeneration>; order?: string[] };
  persist?: (snapshot: { generations: Record<string, ImageGeneration>; order: string[] }) => void;
  idFactory?: (prefix: string) => string;
  now?: () => string;
}

export interface GenerateImageInput extends Omit<ImageRequest, "signal"> {
  conversationId?: string;
}

/** Image library + generation state machine, independent of any UI. */
export class ImageEngine {
  private store: Store<ImageEngineState>;
  private readonly options: ImageEngineOptions;
  private readonly aborters = new Map<string, AbortController>();

  constructor(options: ImageEngineOptions = {}) {
    this.options = options;
    this.store = createStore<ImageEngineState>({
      generations: options.initial?.generations ?? {},
      order: options.initial?.order ?? [],
      activeId: null,
      error: null,
    });
  }

  private id(prefix: string): string {
    return (
      this.options.idFactory?.(prefix) ??
      `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
    );
  }

  private now(): string {
    return this.options.now?.() ?? nowIso();
  }

  private commit = (): void => {
    const { generations, order } = this.store.getState();
    this.options.persist?.({ generations, order });
  };

  getState = (): ImageEngineState => this.store.getState();

  hydrate = (snapshot: { generations: Record<string, ImageGeneration>; order: string[] }): void => {
    this.store.setState((prev) => ({
      ...prev,
      generations: snapshot.generations,
      order: snapshot.order.length ? snapshot.order : Object.keys(snapshot.generations),
    }));
  };

  subscribe = (listener: (state: ImageEngineState) => void): Unsubscribe =>
    this.store.subscribe(listener);

  get generationList(): ImageGeneration[] {
    const { generations, order } = this.store.getState();
    return order
      .map((id) => generations[id])
      .filter((item): item is ImageGeneration => Boolean(item));
  }

  private update = (id: string, patch: Partial<ImageGeneration>): void => {
    this.store.setState((prev) => {
      const generation = prev.generations[id];
      if (!generation) return prev;
      return {
        ...prev,
        generations: {
          ...prev.generations,
          [id]: { ...generation, ...patch, updatedAt: this.now() },
        },
      };
    });
  };

  generate = async (input: GenerateImageInput): Promise<ImageGeneration> => {
    const provider = this.options.provider;
    const timestamp = this.now();
    const generation: ImageGeneration = {
      id: this.id("img"),
      prompt: input.prompt,
      status: provider ? "pending" : "error",
      images: [],
      createdAt: timestamp,
      updatedAt: timestamp,
      conversationId: input.conversationId,
      modelId: input.modelId,
      references: input.references,
      error: provider ? undefined : "No image provider is configured.",
    };

    this.store.setState((prev) => ({
      ...prev,
      generations: { ...prev.generations, [generation.id]: generation },
      order: [generation.id, ...prev.order],
      activeId: generation.id,
      error: generation.error ?? null,
    }));
    this.commit();

    if (!provider) return generation;

    const controller = new AbortController();
    this.aborters.set(generation.id, controller);
    this.update(generation.id, { status: "running" });

    try {
      const images = await provider.generate({ ...input, signal: controller.signal });
      this.update(generation.id, {
        status: controller.signal.aborted ? "cancelled" : "complete",
        images,
      });
    } catch (error) {
      this.update(generation.id, {
        status: controller.signal.aborted ? "cancelled" : "error",
        error: controller.signal.aborted
          ? undefined
          : error instanceof Error
            ? error.message
            : String(error),
      });
    } finally {
      this.aborters.delete(generation.id);
      this.commit();
    }

    return this.store.getState().generations[generation.id]!;
  };

  cancel = (id: string): void => {
    this.aborters.get(id)?.abort();
  };

  retry = async (id: string): Promise<ImageGeneration | undefined> => {
    const generation = this.store.getState().generations[id];
    if (!generation) return undefined;
    this.store.setState((prev) => {
      const { [id]: _removed, ...rest } = prev.generations;
      return { ...prev, generations: rest, order: prev.order.filter((gid) => gid !== id) };
    });
    return this.generate({
      prompt: generation.prompt,
      modelId: generation.modelId,
      references: generation.references,
      conversationId: generation.conversationId,
    });
  };

  remove = (id: string): void => {
    this.aborters.get(id)?.abort();
    this.store.setState((prev) => {
      const { [id]: _removed, ...rest } = prev.generations;
      return {
        ...prev,
        generations: rest,
        order: prev.order.filter((gid) => gid !== id),
        activeId: prev.activeId === id ? null : prev.activeId,
      };
    });
    this.commit();
  };

  /** Stores a client-rendered edit as a new generation, leaving the source intact. */
  addEdited = (sourceId: string, url: string): ImageGeneration | undefined => {
    const source = this.store.getState().generations[sourceId];
    if (!source) return undefined;
    const timestamp = this.now();
    const generation: ImageGeneration = {
      id: this.id("img"),
      prompt: `${source.prompt} (edited)`,
      status: "complete",
      images: [{ id: this.id("image"), url }],
      createdAt: timestamp,
      updatedAt: timestamp,
      conversationId: source.conversationId,
      modelId: source.modelId,
      meta: { ...source.meta, editedFrom: source.id },
    };
    this.store.setState((prev) => ({
      ...prev,
      generations: { ...prev.generations, [generation.id]: generation },
      order: [generation.id, ...prev.order],
      activeId: generation.id,
      error: null,
    }));
    this.commit();
    return generation;
  };

  select = (id: string | null): void => {
    this.store.setState((prev) => ({ ...prev, activeId: id }));
  };

  setActiveGeneration = (id: string | null): void => this.select(id);
}
