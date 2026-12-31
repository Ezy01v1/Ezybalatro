import {
  buildRunConfig,
  LOCKED_JOKER_IDS,
  STARTING_DECKS,
  type RunConfig,
  type RunState,
} from '@naipes/engine';
import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';

const KEY = 'roguelike.daily';
const SEED_PREFIX = 'DIARIO-';
const DAY_MS = 24 * 60 * 60 * 1000;

/** The only attempt of a day that counts. */
export interface DailyEntry {
  /** UTC day, "2026-12-24". */
  readonly day: string;
  readonly status: 'playing' | 'won' | 'lost' | 'abandoned';
  readonly ante: number;
  readonly bestHand: number;
}

/** The challenge changes at midnight UTC, like the daily refill. */
export const dailyDay = (now: Date = new Date()) => now.toISOString().slice(0, 10);
export const dailySeed = (day: string) => `${SEED_PREFIX}${day}`;
export const isDailySeed = (seed: string) => seed.startsWith(SEED_PREFIX);

/** Everyone gets the same seed and the same deck; the deck takes turns. */
export function dailyConfig(day: string): RunConfig {
  const turn = Math.floor(Date.parse(`${day}T00:00:00Z`) / DAY_MS);
  return {
    ...buildRunConfig(STARTING_DECKS[turn % STARTING_DECKS.length]!.id),
    unlockedJokers: LOCKED_JOKER_IDS,
  };
}

const STATUSES: readonly unknown[] = ['playing', 'won', 'lost', 'abandoned'];

export function loadDaily(): DailyEntry | null {
  try {
    const raw = JSON.parse(Storage.getItemSync(KEY) ?? 'null') as Partial<DailyEntry> | null;
    if (typeof raw?.day !== 'string' || !STATUSES.includes(raw.status)) return null;
    const number = (value: unknown) => (typeof value === 'number' ? value : 0);
    return {
      day: raw.day,
      status: raw.status!,
      ante: number(raw.ante),
      bestHand: number(raw.bestHand),
    };
  } catch {
    return null;
  }
}

export interface DailyStore {
  entry: DailyEntry | null;
  /** The attempt of this day starts now. */
  begin(day: string): void;
  /** An action the engine accepted, on any run: only today's attempt is followed, until it ends. */
  record(after: RunState): void;
  /** A run in progress is about to be replaced by a new one. */
  recordReplaced(run: RunState): void;
}

export const useDaily = create<DailyStore>((set, get) => {
  const save = (entry: DailyEntry) => {
    set({ entry });
    try {
      Storage.setItemSync(KEY, JSON.stringify(entry));
    } catch {
      // Not saved: it still applies until the app closes.
    }
  };
  /** The attempt `run` belongs to, while it can still change. */
  const attempt = (run: RunState) => {
    const { entry } = get();
    return entry?.status === 'playing' && run.seed === dailySeed(entry.day) ? entry : null;
  };
  return {
    entry: loadDaily(),
    begin: (day) => save({ day, status: 'playing', ante: 1, bestHand: 0 }),
    record(after) {
      const entry = attempt(after);
      if (!entry) return;
      const next: DailyEntry = {
        ...entry,
        status: after.status === 'in_progress' ? 'playing' : after.status,
        ante: after.ante,
        bestHand: after.bestHandScore,
      };
      if (
        next.status !== entry.status ||
        next.ante !== entry.ante ||
        next.bestHand !== entry.bestHand
      )
        save(next);
    },
    recordReplaced(run) {
      const entry = attempt(run);
      if (entry) save({ ...entry, status: 'abandoned' });
    },
  };
});
