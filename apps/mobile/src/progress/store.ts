import {
  LOCKED_JOKER_IDS,
  RUN_HANDS,
  type RunHand,
  type RunEvent,
  type RunState,
} from '@naipes/engine';
import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import {
  abandon,
  advance,
  EMPTY_PROGRESS,
  HISTORY_LIMIT,
  type HandRecord,
  type Progress,
  type RunHistoryEntry,
} from './progress';

const KEY = 'roguelike.progress';

const count = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
const ids = (value: unknown) =>
  Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string'))] : [];
const isHand = (value: unknown): value is RunHand =>
  (RUN_HANDS as readonly unknown[]).includes(value);
const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object';

function readRecord(value: unknown): HandRecord | undefined {
  if (
    !object(value) ||
    typeof value.seed !== 'string' ||
    !count(value.ante) ||
    !count(value.level) ||
    !count(value.chips) ||
    !count(value.mult)
  )
    return undefined;
  if (
    !Array.isArray(value.cards) ||
    !value.cards.every(
      (card) =>
        object(card) &&
        typeof card.id === 'string' &&
        typeof card.rank === 'number' &&
        typeof card.suit === 'string',
    )
  )
    return undefined;
  if (
    !Array.isArray(value.jokers) ||
    !value.jokers.every(
      (joker) =>
        object(joker) && typeof joker.jokerId === 'string' && typeof joker.instanceId === 'string',
    )
  )
    return undefined;
  if (
    !Array.isArray(value.scoringIds) ||
    !Array.isArray(value.steps) ||
    !value.steps.every(
      (step) =>
        object(step) &&
        object(step.source) &&
        object(step.effect) &&
        typeof step.chips === 'number' &&
        typeof step.mult === 'number',
    )
  )
    return undefined;
  return value as unknown as HandRecord;
}

function readHistory(value: unknown): RunHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, HISTORY_LIMIT).flatMap((entry): RunHistoryEntry[] => {
    if (
      !object(entry) ||
      typeof entry.id !== 'string' ||
      typeof entry.seed !== 'string' ||
      (entry.status !== 'won' && entry.status !== 'lost' && entry.status !== 'abandoned')
    )
      return [];
    return [
      {
        id: entry.id,
        seed: entry.seed,
        status: entry.status,
        endless: entry.endless === true,
        ante: count(entry.ante),
        score: count(entry.score),
      },
    ];
  });
}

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
  const recordDetail = readRecord(raw.recordDetail);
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
    handPlays: Object.fromEntries(RUN_HANDS.map((h) => [h, count(plays[h])])) as Record<
      RunHand,
      number
    >,
    jokers: ids(raw.jokers),
    jokersWon: ids(raw.jokersWon),
    bosses: ids(raw.bosses),
    unlocked: ids(raw.unlocked).filter((id) => LOCKED_JOKER_IDS.includes(id)),
    history: readHistory(raw.history),
    weeklyBests: object(raw.weeklyBests)
      ? Object.fromEntries(
          Object.entries(raw.weeklyBests)
            .filter(([seed]) => /^SEMANA-\d+-[US]$/.test(seed))
            .slice(0, 12)
            .map(([seed, score]) => [seed, count(score)]),
        )
      : {},
    ...(recordDetail && count(best?.score) > 0 && isHand(best?.type) ? { recordDetail } : {}),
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
