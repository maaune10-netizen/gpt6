import { createStore, type Store, type Unsubscribe } from "../store";
import { DEFAULT_SETTINGS, type UserSettings } from "../types";

export interface SettingsSnapshot {
  settings: UserSettings;
}

export interface SettingsStoreOptions {
  initial?: Partial<UserSettings>;
  persist?: (settings: UserSettings) => void;
}

function mergeSettings(base: UserSettings, patch: Partial<UserSettings>): UserSettings {
  return {
    ...base,
    ...patch,
    personalization: { ...base.personalization, ...patch.personalization },
    notifications: { ...base.notifications, ...patch.notifications },
    dataControls: { ...base.dataControls, ...patch.dataControls },
    accessibility: { ...base.accessibility, ...patch.accessibility },
    voice: { ...base.voice, ...patch.voice },
  };
}

/** Observable, persisted user settings. Every switch must have a consumer. */
export class SettingsStore {
  private store: Store<SettingsSnapshot>;
  private readonly options: SettingsStoreOptions;

  constructor(options: SettingsStoreOptions = {}) {
    this.options = options;
    this.store = createStore<SettingsSnapshot>({
      settings: mergeSettings(DEFAULT_SETTINGS, options.initial ?? {}),
    });
  }

  getState = (): UserSettings => this.store.getState().settings;

  subscribe = (listener: (settings: UserSettings) => void): Unsubscribe =>
    this.store.subscribe((snapshot) => listener(snapshot.settings));

  update = (patch: Partial<UserSettings>): void => {
    const next = mergeSettings(this.store.getState().settings, patch);
    this.store.setState({ settings: next });
    this.options.persist?.(next);
  };

  reset = (): void => {
    const next = mergeSettings(DEFAULT_SETTINGS, {});
    this.store.setState({ settings: next });
    this.options.persist?.(next);
  };

  hydrate = (settings: Partial<UserSettings>): void => {
    this.store.setState({ settings: mergeSettings(DEFAULT_SETTINGS, settings) });
  };
}
