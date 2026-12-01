import { createStore, type Store, type Unsubscribe } from "./store";

export interface Identifiable {
  id: string;
}

export interface RegistrySnapshot<T> {
  items: T[];
}

/**
 * Small observable registry used by models, tools and applications.
 * Registration order is preserved; `list()` returns a copy.
 */
export class Registry<T extends Identifiable> {
  private readonly store: Store<RegistrySnapshot<T>>;

  constructor(initial: T[] = []) {
    const byId = new Map<string, T>();
    for (const item of initial) byId.set(item.id, item);
    this.store = createStore({ items: [...byId.values()] });
  }

  register(item: T): () => void {
    this.store.setState((prev) => {
      const next = prev.items.filter((i) => i.id !== item.id);
      next.push(item);
      return { items: next };
    });
    return () => this.unregister(item.id);
  }

  registerMany(items: T[]): void {
    for (const item of items) this.register(item);
  }

  unregister(id: string): void {
    this.store.setState((prev) => ({ items: prev.items.filter((i) => i.id !== id) }));
  }

  get(id: string): T | undefined {
    return this.store.getState().items.find((i) => i.id === id);
  }

  list(): T[] {
    return [...this.store.getState().items];
  }

  /** Stable snapshot for useSyncExternalStore consumers. */
  getSnapshot = (): T[] => this.store.getState().items;

  subscribe(listener: (items: T[]) => void): Unsubscribe {
    return this.store.subscribe((snapshot) => listener([...snapshot.items]));
  }
}
