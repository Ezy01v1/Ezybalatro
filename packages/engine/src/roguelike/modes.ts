import type { Rank } from '../cards';
import { DEFAULT_RUN_CONFIG, roundTarget, type RunConfig } from './run';

/** Config values a deck or a difficulty may change. */
type ConfigDeltas = Partial<
  Record<
    | 'hands'
    | 'discards'
    | 'handSize'
    | 'jokerSlots'
    | 'consumableSlots'
    | 'startingMoney'
    | 'interestCap'
    | 'shopConsumableOffers',
    number
  >
>;

/** A starting deck: the same rules with other resources, or other cards. */
export interface StartingDeckDefinition {
  readonly id: string;
  readonly deltas: ConfigDeltas;
  readonly removedRanks?: readonly Rank[];
}

export interface DifficultyDefinition {
  readonly id: string;
  /** Multiplies the target of every ante. */
  readonly targetMultiplier: number;
  readonly deltas: ConfigDeltas;
  /** The small blind pays nothing. */
  readonly noSmallReward?: boolean;
}

/** The first one is the default. */
export const STARTING_DECKS: readonly StartingDeckDefinition[] = [
  { id: 'classic', deltas: {} },
  { id: 'short', deltas: { discards: -1 }, removedRanks: [2, 3, 4] },
  { id: 'savings', deltas: { startingMoney: 12, interestCap: 1, handSize: -1 } },
  { id: 'toolbox', deltas: { consumableSlots: 1, shopConsumableOffers: 1, discards: -1 } },
  { id: 'big_cast', deltas: { jokerSlots: 1, startingMoney: 6, hands: -1 } },
];

/** From easiest to hardest: each one adds to the one before. The first one is the default. */
export const DIFFICULTIES: readonly DifficultyDefinition[] = [
  { id: 'normal', targetMultiplier: 1, deltas: {} },
  { id: 'hard', targetMultiplier: 1.3, deltas: {} },
  { id: 'harder', targetMultiplier: 1.3, deltas: {}, noSmallReward: true },
  { id: 'extreme', targetMultiplier: 1.6, deltas: { discards: -1 }, noSmallReward: true },
];

/** The config of a run with this deck and difficulty. Unknown ids (older saves) mean the default. */
export function buildRunConfig(
  deckId: string = STARTING_DECKS[0]!.id,
  difficultyId: string = DIFFICULTIES[0]!.id,
): RunConfig {
  const deck = STARTING_DECKS.find((d) => d.id === deckId) ?? STARTING_DECKS[0]!;
  const difficulty = DIFFICULTIES.find((d) => d.id === difficultyId) ?? DIFFICULTIES[0]!;
  const config = { ...DEFAULT_RUN_CONFIG };
  for (const deltas of [deck.deltas, difficulty.deltas])
    for (const key of Object.keys(deltas) as (keyof ConfigDeltas)[])
      Object.assign(config, { [key]: config[key] + deltas[key]! });
  return {
    ...config,
    anteTargets: config.anteTargets.map((t) => roundTarget(t * difficulty.targetMultiplier)),
    blindReward: difficulty.noSmallReward
      ? { ...config.blindReward, small: 0 }
      : config.blindReward,
    ...(deck.removedRanks ? { removedRanks: deck.removedRanks } : {}),
    setup: { deckId: deck.id, difficultyId: difficulty.id },
  };
}
