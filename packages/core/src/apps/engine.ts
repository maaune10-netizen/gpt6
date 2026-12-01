import { createStore, type Store, type Unsubscribe } from "../store";
import type { AppConnection, AppDefinition } from "../types";
import type { ApplicationsProvider } from "../providers";

export interface AppEngineState {
  apps: AppDefinition[];
  connections: Record<string, AppConnection>;
  loading: boolean;
  error: string | null;
  pendingAppId: string | null;
}

export interface AppEngineOptions {
  provider?: ApplicationsProvider;
  initialApps?: AppDefinition[];
  initialConnections?: Record<string, AppConnection>;
}

/**
 * Applications registry + connection state.
 * Without a provider, connect() surfaces an explicit "not configured" error
 * instead of pretending that an integration exists.
 */
export class AppEngine {
  private store: Store<AppEngineState>;
  private readonly options: AppEngineOptions;

  constructor(options: AppEngineOptions = {}) {
    this.options = options;
    this.store = createStore<AppEngineState>({
      apps: options.initialApps ?? [],
      connections: options.initialConnections ?? {},
      loading: Boolean(options.provider),
      error: null,
      pendingAppId: null,
    });
  }

  getState = (): AppEngineState => this.store.getState();

  subscribe = (listener: (state: AppEngineState) => void): Unsubscribe =>
    this.store.subscribe(listener);

  get isConfigured(): boolean {
    return Boolean(this.options.provider);
  }

  load = async (): Promise<void> => {
    const provider = this.options.provider;
    if (!provider) {
      this.store.setState((prev) => ({ ...prev, loading: false }));
      return;
    }
    this.store.setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [apps, connections] = await Promise.all([
        provider.listApps(),
        provider.listConnections(),
      ]);
      this.store.setState((prev) => ({
        ...prev,
        apps,
        connections: Object.fromEntries(
          connections.map((connection) => [connection.appId, connection]),
        ),
        loading: false,
      }));
    } catch (error) {
      this.store.setState((prev) => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : String(error),
      }));
    }
  };

  register = (app: AppDefinition): void => {
    this.store.setState((prev) => ({
      ...prev,
      apps: [...prev.apps.filter((existing) => existing.id !== app.id), app],
    }));
  };

  connect = async (appId: string): Promise<void> => {
    const provider = this.options.provider;
    if (!provider) {
      this.store.setState((prev) => ({
        ...prev,
        error: "Application integrations are not configured for this deployment.",
      }));
      return;
    }
    this.store.setState((prev) => ({ ...prev, pendingAppId: appId, error: null }));
    try {
      const connection = await provider.connect(appId);
      this.store.setState((prev) => ({
        ...prev,
        pendingAppId: null,
        connections: { ...prev.connections, [appId]: connection },
      }));
    } catch (error) {
      this.store.setState((prev) => ({
        ...prev,
        pendingAppId: null,
        error: error instanceof Error ? error.message : String(error),
      }));
    }
  };

  disconnect = async (appId: string): Promise<void> => {
    const provider = this.options.provider;
    if (!provider) return;
    this.store.setState((prev) => ({ ...prev, pendingAppId: appId, error: null }));
    try {
      await provider.disconnect(appId);
      this.store.setState((prev) => ({
        ...prev,
        pendingAppId: null,
        connections: {
          ...prev.connections,
          [appId]: { appId, status: "disconnected" },
        },
      }));
    } catch (error) {
      this.store.setState((prev) => ({
        ...prev,
        pendingAppId: null,
        error: error instanceof Error ? error.message : String(error),
      }));
    }
  };

  listByCategory = (): Record<string, AppDefinition[]> => {
    const groups: Record<string, AppDefinition[]> = {};
    for (const app of this.store.getState().apps) {
      const category = app.category ?? "Other";
      groups[category] = [...(groups[category] ?? []), app];
    }
    return groups;
  };
}
