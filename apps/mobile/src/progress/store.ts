import { HAND_CATEGORIES, type HandCategory, type RunEvent, type RunState } from '@naipes/engine';
import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { abandon, advance, EMPTY_PROGRESS, type Progress } from './progress';

const KEY = 'roguelike.progress';

const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
const ids = (value: unknown) =>
  Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string'))] : [];
const isHand = (value: unknown): value is HandCategory =>
  (HAND_CATEGORIES as readonly unknown[]).includes(value);

/**
 * Reads the saved progress field by field. Unlike a run it is never thrown away: whatever is
 * missing or unreadable (an older version, a damaged value) counts as zero and the rest stays.
 */
export function loadProgress(): Progress {
  let raw: Record<string, unknown>;
  try {
    raw = (JSON.parse(Storage.getItemSync(KEY) ?? '{}') ?? {}) as Record<string, unknown>;
  } catch {
    return EMPTY_PROGRESS;
  }
  const best = raw.bestHand as { score?: unknown; type?: unknown } | null | undefined;
  const plays = (raw.handPlays ?? {}) as Record<string, unknown>;
  return {
    won: count(raw.won),
    lost: count(raw.lost),
    abandoned: count(raw.abandoned),
    streak: count(raw.streak),
    bestStreak: count(raw.bestStreak),
    bestAnte: count(raw.bestAnte),
    bestHand:
      count(best?.score) > 0 && isHand(best?.type)
        ? { score: count(best?.score), type: best.type }
        : null,
    handPlays: Object.fromEntries(HAND_CATEGORIES.map((h) => [h, count(plays[h])])) as Record<
      HandCategory,
      number
    >,
    jokers: ids(raw.jokers),
    jokersWon: ids(raw.jokersWon),
    bosses: ids(raw.bosses),
  };
}

export interface ProgressStore {
  progress: Progress;
  /** An action the engine accepted. */
  record(before: RunState, after: RunState, events: readonly RunEvent[]): void;
  /** A run in progress is about to be replaced by a new one. */
  recordReplaced(run: RunState): void;
}

/** Progress lives on this phone, apart from the run and from the table account. */
export const useProgress = create<ProgressStore>((set, get) => {
  const update = (next: Progress) => {
    if (next === get().progress) return;
    set({ progress: next });
    try {
      Storage.setItemSync(KEY, JSON.stringify(next));
    } catch {
      // Counting is optional: a failed save must never stop the game.
    }
  };
  return {
    progress: loadProgress(),
    record: (before, after, events) => update(advance(get().progress, before, after, events)),
    recordReplaced: (run) => update(abandon(get().progress, run)),
  };
});
