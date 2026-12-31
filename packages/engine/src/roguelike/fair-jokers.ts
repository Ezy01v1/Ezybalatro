import { isSecretHand } from '../hands/hand-category';
import type { JokerDefinition } from './types';

export const JOKER_UNLOCKS = {
  sealed_receipt: 'sealedDiscardWin',
  clearance: 'saleFirstHandWin',
  underground_press: 'secretBoss',
  backstage: 'skipWin',
  rehearsal: 'levelFive',
  garland: 'sealedScorer',
  keeper: 'anteFour',
  filigree: 'threeSealedScorers',
  timbal: 'oneHandBoss',
  cartographer: 'threeHandTypes',
} as const;

/** Order is part of the compact shared-seed format for the expansion. */
export const LOCKED_JOKER_IDS = Object.keys(JOKER_UNLOCKS);
export const MIDNIGHT_PASS_ID = 'midnight_pass';

const definitions: readonly JokerDefinition[] = [
  // Commons make early hands and simple economy more reliable.
  {
    id: 'playground',
    rarity: 'common',
    cost: 4,
    onCardScored: (_, __, c) => (c.rank <= 5 ? { chips: 8 } : undefined),
  },
  {
    id: 'watchman',
    rarity: 'common',
    cost: 4,
    onHandScored: (_, c) => (c.roundHandsPlayed === 1 ? { chips: 28 } : undefined),
  },
  {
    id: 'ticket_booth',
    rarity: 'common',
    cost: 4,
    onRoundEnd: (_, c) => (c.handsLeft >= 2 ? { money: 2 } : undefined),
  },
  {
    id: 'chronicler',
    rarity: 'common',
    cost: 4,
    onHandScored: (_, c) => (c.handLevel >= 3 ? { chips: 32 } : undefined),
  },
  {
    id: 'embroiderer',
    rarity: 'common',
    cost: 4,
    onCardScored: (_, __, c) => (c.seal ? { chips: 10 } : undefined),
  },
  {
    id: 'step',
    rarity: 'common',
    cost: 4,
    onHandScored: (_, c) => (c.handType === 'straight' ? { chips: 36 } : undefined),
  },
  {
    id: 'needle',
    rarity: 'common',
    cost: 4,
    onCardHeld: (_, __, c) => (c.rank === 2 ? { mult: 3 } : undefined),
  },
  {
    id: 'embers',
    rarity: 'common',
    cost: 4,
    onHandScored: (_, c) => (c.discardsLeft === 0 ? { mult: 7 } : undefined),
  },
  {
    id: 'corridor',
    rarity: 'common',
    cost: 4,
    onHandScored: (_, c) => (c.played.length === 3 ? { chips: 26 } : undefined),
  },
  {
    id: 'hinge',
    rarity: 'common',
    cost: 5,
    onCardScored: (_, __, c) => (c.enhancement && c.seal ? { mult: 4 } : undefined),
  },
  {
    id: 'spyglass',
    rarity: 'common',
    cost: 4,
    onHandScored: (_, c) => (c.scoring.length === 1 ? { chips: 24 } : undefined),
  },

  // Uncommons connect systems the player can choose to build around.
  {
    id: 'mixed_table',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_, c) =>
      new Set(c.scoring.map((card) => card.suit)).size === 4 ? { mult: 15 } : undefined,
  },
  {
    id: 'sealed_receipt',
    rarity: 'uncommon',
    cost: 5,
    onDiscard: (self, c) =>
      c.blindNumber !== undefined &&
      self.state.paid !== c.blindNumber &&
      c.discarded.some((card) => card.seal)
        ? { money: 2, state: { paid: c.blindNumber } }
        : undefined,
  },
  {
    id: 'tailor',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_, c) =>
      c.scoring.filter((card) => card.enhancement).length >= 3 ? { xMult: 1.6 } : undefined,
  },
  {
    id: 'alternation',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_, c) => (c.previousHand === c.handType ? { chips: 55 } : undefined),
  },
  {
    id: 'backstage',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_, c) => (c.firstAfterSkip ? { chips: 75 } : undefined),
  },
  {
    id: 'cash_drawer',
    rarity: 'uncommon',
    cost: 5,
    onShopEnter: (_, c) => (c.money <= 7 ? { money: 2 } : undefined),
  },
  {
    id: 'spinner',
    rarity: 'uncommon',
    cost: 6,
    onCardHeld: (_, __, c) => (c.seal && !c.enhancement ? { chips: 18 } : undefined),
  },
  {
    id: 'rehearsal',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_, c) => (c.handLevel >= 5 ? { xMult: 1.5 } : undefined),
  },
  {
    id: 'garland',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_, c) =>
      new Set(c.scoring.flatMap((card) => (card.seal ? [card.seal] : []))).size >= 2
        ? { mult: 16 }
        : undefined,
  },
  {
    id: 'afterglow',
    rarity: 'uncommon',
    cost: 6,
    onRoundEnd: (_, c) => (c.discardsLeft >= 2 && c.handsLeft >= 1 ? { money: 3 } : undefined),
  },
  {
    id: 'keeper',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_, c) => (c.deckSize >= 56 ? { chips: 70 } : undefined),
  },
  {
    id: 'rent',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_, c) => (c.money <= 5 ? { mult: 14 } : undefined),
  },
  {
    id: 'second_clock',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_, c) => (c.roundHandsPlayed === 2 ? { xMult: 1.7 } : undefined),
  },

  {
    id: 'clearance',
    rarity: 'rare',
    cost: 8,
    chargesOnSale: true,
    onHandScored: (self, c) =>
      c.roundHandsPlayed === 1 && self.state.soldAt === c.handsPlayed - 1
        ? { xMult: 2.5 }
        : undefined,
  },
  {
    id: 'filigree',
    rarity: 'rare',
    cost: 9,
    onHandScored: (_, c) =>
      c.scoring.filter((card) => card.seal).length >= 3 ? { xMult: 2.4 } : undefined,
  },
  {
    id: 'timbal',
    rarity: 'rare',
    cost: 9,
    onHandScored: (_, c) =>
      c.blind === 'boss' && c.roundHandsPlayed === 1 ? { xMult: 2.2 } : undefined,
  },
  {
    id: 'cartographer',
    rarity: 'rare',
    cost: 9,
    onHandScored: (_, c) => (isSecretHand(c.handType) ? { xMult: 3 } : undefined),
  },
  {
    id: 'relay',
    rarity: 'rare',
    cost: 9,
    retriggers: (_, c, card) => (c.scoring[0]?.id === card.id && card.seal === 'echo' ? 2 : 0),
  },
  {
    id: 'underground_press',
    rarity: 'legendary',
    cost: 14,
    copiesBossCard: true,
    midnightOnly: true,
  },
];

export const FAIR_JOKERS: readonly JokerDefinition[] = definitions.map((joker) => ({
  ...joker,
  fairExpansion: true,
  ...(joker.id in JOKER_UNLOCKS
    ? { unlock: JOKER_UNLOCKS[joker.id as keyof typeof JOKER_UNLOCKS] }
    : {}),
}));
