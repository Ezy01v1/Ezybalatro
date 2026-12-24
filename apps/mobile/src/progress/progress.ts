import { HAND_CATEGORIES, type HandCategory, type RunEvent, type RunState } from '@naipes/engine';

/**
 * What the player has achieved across runs. Pure: the run's states and events go in, the new totals
 * come out. No game rule lives here, it only counts what the engine reports.
 */
export interface Progress {
  readonly won: number;
  readonly lost: number;
  readonly abandoned: number;
  /** Runs won in a row, now and at best. An abandoned run breaks it, like a lost one. */
  readonly streak: number;
  readonly bestStreak: number;
  readonly bestAnte: number;
  readonly bestHand: { readonly score: number; readonly type: HandCategory } | null;
  readonly handPlays: Readonly<Record<HandCategory, number>>;
  /** Ids of the jokers owned at least once, and of those owned at the end of a won run. */
  readonly jokers: readonly string[];
  readonly jokersWon: readonly string[];
  /** Ids of the bosses beaten at least once. */
  readonly bosses: readonly string[];
}

export const EMPTY_PROGRESS: Progress = {
  won: 0,
  lost: 0,
  abandoned: 0,
  streak: 0,
  bestStreak: 0,
  bestAnte: 0,
  bestHand: null,
  handPlays: Object.fromEntries(HAND_CATEGORIES.map((h) => [h, 0])) as Record<HandCategory, number>,
  jokers: [],
  jokersWon: [],
  bosses: [],
};

/** The same array when there is nothing new, so an unchanged progress is not written again. */
function add(list: readonly string[], ids: readonly string[]): readonly string[] {
  const fresh = ids.filter((id) => !list.includes(id));
  return fresh.length === 0 ? list : [...list, ...new Set(fresh)];
}

function finish(p: Progress, status: 'won' | 'lost' | 'abandoned'): Progress {
  const streak = status === 'won' ? p.streak + 1 : 0;
  return { ...p, [status]: p[status] + 1, streak, bestStreak: Math.max(p.bestStreak, streak) };
}

/** Adds one accepted action: the run before it, the run after it and its events. */
export function advance(
  progress: Progress,
  before: RunState,
  after: RunState,
  events: readonly RunEvent[],
): Progress {
  let p = progress;
  const owned = after.jokers.map((j) => j.jokerId);
  const jokers = add(p.jokers, owned);
  if (jokers !== p.jokers) p = { ...p, jokers };
  for (const event of events) {
    if (event.type === 'handScored') {
      const { handType: type, score } = event;
      p = {
        ...p,
        bestAnte: Math.max(p.bestAnte, before.ante),
        handPlays: { ...p.handPlays, [type]: p.handPlays[type] + 1 },
        bestHand: score > (p.bestHand?.score ?? 0) ? { score, type } : p.bestHand,
      };
    } else if (event.type === 'roundWon' && before.blind === 'boss')
      p = { ...p, bosses: add(p.bosses, [before.bossId]) };
  }
  if (before.status === 'in_progress' && after.status !== 'in_progress') {
    if (after.status === 'abandoned') p = abandon(p, before);
    // Endless mode only ends lost, but its run was already counted as won.
    else if (!before.endless) p = finish(p, after.status);
    if (after.status === 'won') p = { ...p, jokersWon: add(p.jokersWon, owned) };
  }
  return p;
}

/** A run left behind (abandoned or replaced by a new one). Not counted if no hand was played or it was already won. */
export function abandon(progress: Progress, run: RunState): Progress {
  return run.handsPlayed > 0 && !run.endless ? finish(progress, 'abandoned') : progress;
}

export const runsPlayed = (p: Progress) => p.won + p.lost + p.abandoned;

/** Hand type played most often, or null before the first hand. */
export function favoriteHand(p: Progress): HandCategory | null {
  const best = HAND_CATEGORIES.reduce((a, b) => (p.handPlays[b] > p.handPlays[a] ? b : a));
  return p.handPlays[best] > 0 ? best : null;
}
