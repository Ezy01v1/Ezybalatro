import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';

const KEY = 'app.settings';

interface Saved {
  readonly sound: boolean;
  readonly haptics: boolean;
  /** The tutorial was finished or skipped: it no longer opens by itself. */
  readonly tutorialDone: boolean;
}

const DEFAULTS: Saved = { sound: true, haptics: true, tutorialDone: false };

/** Reads what was saved, value by value: anything missing or unreadable keeps its default. */
export function loadSettings(): Saved {
  try {
    const raw = JSON.parse(Storage.getItemSync(KEY) ?? '{}') as Record<string, unknown> | null;
    const read = (key: keyof Saved) => {
      const value = raw?.[key];
      return typeof value === 'boolean' ? value : DEFAULTS[key];
    };
    return {
      sound: read('sound'),
      haptics: read('haptics'),
      tutorialDone: read('tutorialDone'),
    };
  } catch {
    return DEFAULTS;
  }
}

export interface SettingsStore extends Saved {
  set(change: Partial<Saved>): void;
}

/** Preferences of this phone. Kept apart from the run: starting or losing one never touches them. */
export const useSettings = create<SettingsStore>((set, get) => ({
  ...loadSettings(),
  set(change) {
    set(change);
    const { sound, haptics, tutorialDone } = get();
    try {
      Storage.setItemSync(KEY, JSON.stringify({ sound, haptics, tutorialDone }));
    } catch {
      // Not saved: it still applies until the app closes.
    }
  },
}));
