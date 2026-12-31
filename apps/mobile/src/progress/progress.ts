import {
  isSecretHand,
  JOKER_UNLOCKS,
  RUN_HANDS,
  type JokerUnlock,
  type RunHand,
  type RunEvent,
  type RunState,
  type JokerInstance,
  type RunCard,
  type ScoreStep,
} from '@naipes/engine';
import { shareCode } from '@/game/seed';

export interface HandRecord {
  readonly seed: string;
  readonly ante: number;
  readonly level: number;
  readonly cards: readonly RunCard[];
  readonly scoringIds: readonly string[];
  readonly jokers: readonly JokerInstance[];
  readonly chips: number;
  readonly mult: number;
  readonly steps: readonly ScoreStep[];
}

export const HISTORY_LIMIT = 24;

export interface RunHistoryEntry {
  readonly id: string;
  readonly seed: string;
  readonly status: 'won' | 'lost' | 'abandoned';
  readonly endless: boolean;
  readonly ante: number;
  readonly score: number;
}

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
  readonly bestHand: { readonly score: number; readonly type: RunHand } | null;
  readonly handPlays: Readonly<Record<RunHand, number>>;
  /** Ids of the jokers owned at least once, and of those owned at the end of a won run. */
  readonly jokers: readonly string[];
  readonly jokersWon: readonly string[];
  /** Ids of the bosses beaten at least once. */
  readonly bosses: readonly string[];
  readonly unlocked: readonly string[];
  readonly history: readonly RunHistoryEntry[];
  readonly weeklyBests: Readonly<Record<string, number>>;
  readonly recordDetail?: HandRecord;
}

export const EMPTY_PROGRESS: Progress = {
  won: 0,
  lost: 0,
  abandoned: 0,
  streak: 0,
  bestStreak: 0,
  bestAnte: 0,
  bestHand: null,
  handPlays: Object.fromEntries(RUN_HANDS.map((h) => [h, 0])) as Record<RunHand, number>,
  jokers: [],
  jokersWon: [],
  bosses: [],
  unlocked: [],
  history: [],
  weeklyBests: {},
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

function remember(p: Progress, run: RunState, status: RunHistoryEntry['status']): Progress {
  const seed = shareCode(run);
  const id = run.config.historyId ?? `${seed}/${run.handsPlayed}/${p.won + p.lost + p.abandoned}`;
  const entry: RunHistoryEntry = {
    id,
    seed,
    status: run.endless ? 'won' : status,
    endless: !!run.endless,
    ante: run.ante,
    score: Number.isFinite(run.bestHandScore) ? run.bestHandScore : 0,
  };
  const history = [entry, ...p.history.filter((item) => item.id !== id)].slice(0, HISTORY_LIMIT);
  if (!run.config.challenge) return { ...p, history };
  const { [seed]: previous = 0, ...otherWeeks } = p.weeklyBests;
  const weeklyBests = Object.fromEntries([
    [seed, Math.max(previous, entry.score)],
    ...Object.entries(otherWeeks).slice(0, 11),
  ]);
  return { ...p, history, weeklyBests };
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
  const scored = events.find((event) => event.type === 'handScored');
  const roundWon = events.some((event) => event.type === 'roundWon');
  for (const event of events) {
    if (event.type === 'handScored') {
      const { handType: type, score } = event;
      const record = Number.isFinite(score) && score > (p.bestHand?.score ?? 0);
      p = {
        ...p,
        bestAnte: Math.max(p.bestAnte, before.ante),
        handPlays: { ...p.handPlays, [type]: p.handPlays[type] + 1 },
        bestHand: record ? { score, type } : p.bestHand,
        ...(record
          ? {
              recordDetail: {
                seed: shareCode(before),
                ante: before.ante,
                level: before.handLevels[type],
                cards: event.playedIds.flatMap((id) =>
                  before.hand.filter((card) => card.id === id),
                ),
                scoringIds: event.scoringIds,
                jokers: before.jokers,
                chips: event.chips,
                mult: event.mult,
                steps: event.steps,
              },
            }
          : {}),
      };
    } else if (event.type === 'roundWon' && before.blind === 'boss')
      p = { ...p, bosses: add(p.bosses, [before.bossId]) };
  }
  if (before.config.earnsUnlocks) {
    const firstHand = !!scored && !before.previousHand;
    const boss = roundWon && before.blind === 'boss';
    const sealedScorers = scored
      ? before.hand.filter((card) => card.seal && scored.scoringIds.includes(card.id)).length
      : 0;
    const conditions: Record<JokerUnlock, boolean> = {
      sealedDiscardWin: roundWon && !!before.discardedSeal,
      saleFirstHandWin: roundWon && firstHand && before.lastJokerSaleAt === before.handsPlayed,
      secretBoss: boss && !!scored && isSecretHand(scored.handType),
      skipWin: roundWon && firstHand && !!before.firstAfterSkip,
      levelFive: Object.values(after.handLevels).some((level) => level >= 5),
      sealedScorer: sealedScorers >= 1,
      anteFour: after.ante >= 4,
      threeSealedScorers: sealedScorers >= 3,
      oneHandBoss: boss && firstHand,
      threeHandTypes: RUN_HANDS.filter((hand) => after.handPlays[hand] > 0).length >= 3,
    };
    const unlocked = add(
      p.unlocked,
      Object.entries(JOKER_UNLOCKS)
        .filter(([, requirement]) => conditions[requirement])
        .map(([id]) => id),
    );
    if (p.unlocked !== unlocked) p = { ...p, unlocked };
  }
  if (before.status === 'in_progress' && after.status !== 'in_progress') {
    if (after.status === 'abandoned') p = abandon(p, before);
    // Endless mode only ends lost, but its run was already counted as won.
    else {
      if (!before.endless) p = finish(p, after.status);
      p = remember(p, after, after.status);
    }
    if (after.status === 'won') p = { ...p, jokersWon: add(p.jokersWon, owned) };
  }
  return p;
}

/** A run left behind (abandoned or replaced by a new one). Not counted if no hand was played or it was already won. */
export function abandon(progress: Progress, run: RunState): Progress {
  if (run.handsPlayed === 0) return progress;
  return remember(run.endless ? progress : finish(progress, 'abandoned'), run, 'abandoned');
}

export const runsPlayed = (p: Progress) => p.won + p.lost + p.abandoned;

/** Hand type played most often, or null before the first hand. */
export function favoriteHand(p: Progress): RunHand | null {
  const best = RUN_HANDS.reduce((a, b) => (p.handPlays[b] > p.handPlays[a] ? b : a));
  return p.handPlays[best] > 0 ? best : null;
}
