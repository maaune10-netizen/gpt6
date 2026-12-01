import type { PersistenceAdapter, PersistedState } from "../providers";

/** In-memory persistence used by tests and SSR-safe previews. */
export class MemoryPersistence implements PersistenceAdapter {
  readonly id = "memory";
  private state: PersistedState | null = null;
  private listeners = new Set<(state: PersistedState) => void>();

  constructor(initial?: PersistedState | null) {
    this.state = initial ?? null;
  }

  async load(): Promise<PersistedState | null> {
    return this.state ? structuredClone(this.state) : null;
  }

  async save(state: PersistedState): Promise<void> {
    this.state = structuredClone(state);
    for (const listener of this.listeners) listener(this.state);
  }

  async clear(): Promise<void> {
    this.state = null;
  }

  subscribe(listener: (state: PersistedState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  snapshot(): PersistedState | null {
    return this.state;
  }
}
