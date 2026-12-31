import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';

const KEY = 'app.settings';

interface Saved {
  readonly sound: boolean;
  readonly musicVolume: number;
  readonly haptics: boolean;
  /** The tutorial was finished or skipped: it no longer opens by itself. */
  readonly tutorialDone: boolean;
}

const DEFAULTS: Saved = { sound: true, musicVolume: 40, haptics: true, tutorialDone: false };

/** Reads what was saved, value by value: anything missing or unreadable keeps its default. */
export function loadSettings(): Saved {
  try {
    const raw = JSON.parse(Storage.getItemSync(KEY) ?? '{}') as Record<string, unknown> | null;
    const read = (key: Exclude<keyof Saved, 'musicVolume'>) => {
      const value = raw?.[key];
      return typeof value === 'boolean' ? value : DEFAULTS[key];
    };
    const sound = read('sound');
    // Preserve silence for existing players who turned their game audio off.
    const volume = raw?.musicVolume;
    const defaultVolume = sound ? DEFAULTS.musicVolume : 0;
    const musicVolume =
      typeof volume === 'number' && Number.isFinite(volume)
        ? Math.min(100, Math.max(0, Math.round(volume)))
        : defaultVolume;
    return {
      sound,
      musicVolume,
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
    const { sound, musicVolume, haptics, tutorialDone } = get();
    try {
      Storage.setItemSync(KEY, JSON.stringify({ sound, musicVolume, haptics, tutorialDone }));
    } catch {
      // Not saved: it still applies until the app closes.
    }
  },
}));
