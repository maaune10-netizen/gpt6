import type { PersistedState, PersistenceAdapter } from "@ai-experience/core";

export interface LocalStoragePersistenceOptions {
  key?: string;
  /** Storage implementation; defaults to window.localStorage when available. */
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;
  version?: number;
  onError?: (error: Error) => void;
}

/**
 * Browser persistence with cross-tab synchronisation.
 * Falls back to a no-op storage on the server so the same adapter is SSR-safe.
 */
export function createLocalStoragePersistence(
  options: LocalStoragePersistenceOptions = {},
): PersistenceAdapter {
  const key = options.key ?? "ai-experience:v1";
  const version = options.version ?? 1;
  const storage =
    options.storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);

  if (!storage) {
    return {
      id: "local-storage:ssr",
      async load() {
        return null;
      },
      async save() {},
    };
  }

  return {
    id: "local-storage",
    async load() {
      try {
        const raw = storage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as PersistedState;
        if (typeof parsed !== "object" || parsed === null) return null;
        if (parsed.version !== version) return migrate(parsed, version);
        return parsed;
      } catch (error) {
        options.onError?.(error instanceof Error ? error : new Error(String(error)));
        return null;
      }
    },
    async save(state) {
      try {
        storage.setItem(key, JSON.stringify(state));
      } catch (error) {
        options.onError?.(error instanceof Error ? error : new Error(String(error)));
        throw error;
      }
    },
    async clear() {
      storage.removeItem(key);
    },
    subscribe(listener) {
      if (typeof window === "undefined") return () => {};
      const handler = (event: StorageEvent) => {
        if (event.key !== key || !event.newValue) return;
        try {
          listener(JSON.parse(event.newValue) as PersistedState);
        } catch {
          // Ignore malformed payloads from other tabs.
        }
      };
      window.addEventListener("storage", handler);
      return () => window.removeEventListener("storage", handler);
    },
  };
}

function migrate(state: PersistedState, version: number): PersistedState {
  return { ...state, version };
}
