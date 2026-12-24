/** Poker hand categories, weakest first. The index is the category strength. */
export const HAND_CATEGORIES = [
  'high_card',
  'pair',
  'two_pair',
  'three_of_a_kind',
  'straight',
  'flush',
  'full_house',
  'four_of_a_kind',
  'straight_flush',
] as const;

export type HandCategory = (typeof HAND_CATEGORIES)[number];

export function categoryStrength(category: HandCategory): number {
  return HAND_CATEGORIES.indexOf(category);
}

/**
 * Roguelike only, weakest first: hands that need repeated cards, so a standard deck never makes
 * them. They stay hidden until played. Hold'em does not know them.
 */
export const SECRET_HANDS = ['five_of_a_kind', 'flush_house', 'flush_five'] as const;

export type SecretHand = (typeof SECRET_HANDS)[number];

/** Every hand type of the roguelike, weakest first. */
export const RUN_HANDS = [...HAND_CATEGORIES, ...SECRET_HANDS] as const;

export type RunHand = (typeof RUN_HANDS)[number];

export const isSecretHand = (hand: RunHand): hand is SecretHand =>
  (SECRET_HANDS as readonly RunHand[]).includes(hand);
