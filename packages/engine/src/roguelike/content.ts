import type { Rank } from '../cards';
import type {
  BossDefinition,
  ConsumableDefinition,
  EditionDefinition,
  EnhancementDefinition,
  HandTypeStats,
  JokerDefinition,
  RunContent,
  PackDefinition,
  SealDefinition,
  TagDefinition,
  VoucherDefinition,
} from './types';
import { HAND_CATEGORIES, SECRET_HANDS, type RunHand } from '../hands/hand-category';
import { FAIR_JOKERS } from './fair-jokers';

/**
 * Roguelike content as data. Values are original and meant to be tuned with the balance simulation.
 * Display names and descriptions do not live here (UI texts are centralized in the app); the
 * comments show the proposed es-419 names.
 */

/** Chips each card adds when it scores. */
export const CARD_CHIPS: Readonly<Record<Rank, number>> = {
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 7,
  8: 8,
  9: 9,
  10: 10,
  11: 10,
  12: 10,
  13: 10,
  14: 11,
};

export const HAND_TYPES: Readonly<Record<RunHand, HandTypeStats>> = {
  high_card: { chips: 5, mult: 1, chipsPerLevel: 10, multPerLevel: 1 },
  pair: { chips: 12, mult: 2, chipsPerLevel: 15, multPerLevel: 1 },
  two_pair: { chips: 24, mult: 2, chipsPerLevel: 20, multPerLevel: 1 },
  three_of_a_kind: { chips: 32, mult: 3, chipsPerLevel: 20, multPerLevel: 2 },
  straight: { chips: 36, mult: 4, chipsPerLevel: 30, multPerLevel: 2 },
  flush: { chips: 40, mult: 4, chipsPerLevel: 20, multPerLevel: 2 },
  full_house: { chips: 48, mult: 4, chipsPerLevel: 25, multPerLevel: 2 },
  four_of_a_kind: { chips: 70, mult: 7, chipsPerLevel: 30, multPerLevel: 3 },
  straight_flush: { chips: 110, mult: 8, chipsPerLevel: 40, multPerLevel: 4 },
  five_of_a_kind: { chips: 130, mult: 11, chipsPerLevel: 35, multPerLevel: 3 },
  flush_house: { chips: 140, mult: 12, chipsPerLevel: 40, multPerLevel: 4 },
  flush_five: { chips: 170, mult: 15, chipsPerLevel: 50, multPerLevel: 4 },
};

const isFace = (rank: Rank) => rank >= 11 && rank <= 13;
/** Hands that contain others: a flush house is also a flush, a full house, a trio and a pair. */
const hasFour = (type: RunHand) =>
  ['four_of_a_kind', 'five_of_a_kind', 'flush_five'].includes(type);
const hasThree = (type: RunHand) =>
  ['three_of_a_kind', 'full_house', 'flush_house'].includes(type) || hasFour(type);
const hasPair = (type: RunHand) => ['pair', 'two_pair'].includes(type) || hasThree(type);
const hasFlush = (type: RunHand) =>
  ['flush', 'straight_flush', 'flush_house', 'flush_five'].includes(type);

/**
 * MVP jokers (20). The first 5 are the reference set for each kind of effect: flat +mult, ×mult,
 * suit condition, scaling and economy. Comments: proposed es-419 name and effect.
 */
export const JOKERS: readonly JokerDefinition[] = [
  // "Brasa": +4 mult.
  { id: 'ember', rarity: 'common', cost: 4, onHandScored: () => ({ mult: 4 }) },
  // "Prisma": ×1.5 mult.
  { id: 'prism', rarity: 'uncommon', cost: 6, onHandScored: () => ({ xMult: 1.5 }) },
  // "Corazón Terco": +3 mult for each scoring heart.
  {
    id: 'stubborn_heart',
    rarity: 'common',
    cost: 5,
    onCardScored: (_self, _ctx, card) => (card.suit === 'h' ? { mult: 3 } : undefined),
  },
  // "Veterano": +1 mult for every hand played since it was bought, this one included.
  {
    id: 'veteran',
    rarity: 'uncommon',
    cost: 6,
    initialState: { hands: 0 },
    onHandScored: (self) => {
      const hands = (self.state.hands ?? 0) + 1;
      return { mult: hands, state: { hands } };
    },
  },
  // "Alcancía": +$3 at the end of every round won.
  { id: 'piggy_bank', rarity: 'common', cost: 4, onRoundEnd: () => ({ money: 3 }) },
  // "Hoja de Pica": +25 chips for each scoring spade.
  {
    id: 'spade_leaf',
    rarity: 'common',
    cost: 5,
    onCardScored: (_self, _ctx, card) => (card.suit === 's' ? { chips: 25 } : undefined),
  },
  // "Diamante en Bruto": +$1 for each scoring diamond.
  {
    id: 'rough_diamond',
    rarity: 'common',
    cost: 5,
    onCardScored: (_self, _ctx, card) => (card.suit === 'd' ? { money: 1 } : undefined),
  },
  // "Trébol Viejo": +3 mult for each scoring club.
  {
    id: 'old_clover',
    rarity: 'common',
    cost: 5,
    onCardScored: (_self, _ctx, card) => (card.suit === 'c' ? { mult: 3 } : undefined),
  },
  // "Pareja Feliz": +8 mult if the hand contains a pair.
  {
    id: 'happy_couple',
    rarity: 'common',
    cost: 4,
    onHandScored: (_self, ctx) => (hasPair(ctx.handType) ? { mult: 8 } : undefined),
  },
  // "Escalera de Caracol": +80 chips if the hand is a straight.
  {
    id: 'spiral_stair',
    rarity: 'common',
    cost: 5,
    onHandScored: (_self, ctx) =>
      ctx.handType === 'straight' || ctx.handType === 'straight_flush' ? { chips: 80 } : undefined,
  },
  // "Abanico": +60 chips if the hand is a flush.
  {
    id: 'fan',
    rarity: 'common',
    cost: 5,
    onHandScored: (_self, ctx) => (hasFlush(ctx.handType) ? { chips: 60 } : undefined),
  },
  // "Trío Dinámico": ×2 mult with three of a kind, full house or four of a kind.
  {
    id: 'dynamic_trio',
    rarity: 'uncommon',
    cost: 7,
    onHandScored: (_self, ctx) => (hasThree(ctx.handType) ? { xMult: 2 } : undefined),
  },
  // "Minimalista": +12 mult when you play 3 cards or fewer.
  {
    id: 'minimalist',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_self, ctx) => (ctx.played.length <= 3 ? { mult: 12 } : undefined),
  },
  // "Mano Firme": +2 mult for each card left in hand.
  { id: 'steady_hand', rarity: 'common', cost: 5, onCardHeld: () => ({ mult: 2 }) },
  // "Descarte Sabio": gains +3 chips for every card discarded; adds them to each hand.
  {
    id: 'wise_discard',
    rarity: 'uncommon',
    cost: 6,
    initialState: { chips: 0 },
    onDiscard: (self, ctx) => ({
      state: { chips: (self.state.chips ?? 0) + 3 * ctx.discarded.length },
    }),
    onHandScored: (self) =>
      (self.state.chips ?? 0) > 0 ? { chips: self.state.chips ?? 0 } : undefined,
  },
  // "Ahorrista": +1 mult for every $5 you hold.
  {
    id: 'saver',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_self, ctx) =>
      ctx.money >= 5 ? { mult: Math.floor(ctx.money / 5) } : undefined,
  },
  // "Último Aliento": ×3 mult on the last hand of the round.
  {
    id: 'last_breath',
    rarity: 'rare',
    cost: 8,
    onHandScored: (_self, ctx) => (ctx.handsLeft === 0 ? { xMult: 3 } : undefined),
  },
  // "As Bajo la Manga": each scoring ace gives +20 chips and +4 mult.
  {
    id: 'ace_sleeve',
    rarity: 'uncommon',
    cost: 6,
    onCardScored: (_self, _ctx, card) => (card.rank === 14 ? { chips: 20, mult: 4 } : undefined),
  },
  // "Figurín": each scoring face card (J, Q, K) gives +3 mult.
  {
    id: 'figurine',
    rarity: 'common',
    cost: 5,
    onCardScored: (_self, _ctx, card) => (isFace(card.rank) ? { mult: 3 } : undefined),
  },
  // "Propina": +$1 for each hand left when you beat a blind.
  {
    id: 'tip_jar',
    rarity: 'common',
    cost: 4,
    onRoundEnd: (_self, ctx) => (ctx.handsLeft > 0 ? { money: ctx.handsLeft } : undefined),
  },
  // "Eco de la Corte": face cards that score are played once more.
  {
    id: 'court_echo',
    rarity: 'uncommon',
    cost: 7,
    retriggers: (_self, _ctx, card) => (card.rank >= 11 && card.rank <= 13 ? 1 : 0),
  },
  // "Primer Bis": the first scoring card is played once more.
  {
    id: 'first_encore',
    rarity: 'uncommon',
    cost: 6,
    retriggers: (_self, ctx, card) => (card.id === ctx.scoring[0]?.id ? 1 : 0),
  },
  // "Último Bis": the last scoring card is played once more.
  {
    id: 'last_encore',
    rarity: 'uncommon',
    cost: 6,
    retriggers: (_self, ctx, card) => (card.id === ctx.scoring.at(-1)?.id ? 1 : 0),
  },
  // "Eco del Corazón": scoring hearts are played once more.
  {
    id: 'heart_echo',
    rarity: 'common',
    cost: 5,
    retriggers: (_self, _ctx, card) => (card.suit === 'h' ? 1 : 0),
  },
  // "Moneda de la Suerte": 1 in 4 chance of +$4 each hand.
  {
    id: 'lucky_coin',
    rarity: 'common',
    cost: 5,
    onHandScored: (_self, ctx) => (ctx.roll(1, 4) ? { money: 4 } : undefined),
  },
  // "Dado Cargado": 1 in 8 chance of ×2 mult each hand.
  {
    id: 'loaded_die',
    rarity: 'uncommon',
    cost: 7,
    onHandScored: (_self, ctx) => (ctx.roll(1, 8) ? { xMult: 2 } : undefined),
  },
  // "Chispa": each scoring card has a 1 in 3 chance of +3 mult.
  {
    id: 'spark',
    rarity: 'common',
    cost: 4,
    onCardScored: (_self, ctx) => (ctx.roll(1, 3) ? { mult: 3 } : undefined),
  },

  // ---- Phase 5d: jokers that read the context (ante, blind, joker count, deck, hand level).
  // "Multitud": +2 mult for each joker you own, itself included.
  {
    id: 'crowd',
    rarity: 'common',
    cost: 5,
    onHandScored: (_self, ctx) => ({ mult: 2 * ctx.jokerCount }),
  },
  // "Mazo Fino": +1 mult for every 2 cards the deck is below 52.
  {
    id: 'thin_deck',
    rarity: 'common',
    cost: 5,
    onHandScored: (_self, ctx) => {
      const mult = Math.floor((52 - ctx.deckSize) / 2);
      return mult > 0 ? { mult } : undefined;
    },
  },
  // "Estudioso": +15 chips for each level of the hand above 1.
  {
    id: 'student',
    rarity: 'common',
    cost: 5,
    onHandScored: (_self, ctx) =>
      ctx.handLevel > 1 ? { chips: 15 * (ctx.handLevel - 1) } : undefined,
  },
  // "Primera Luz": +1 hand on the small blind.
  {
    id: 'first_light',
    rarity: 'common',
    cost: 6,
    onBlindStart: (_self, ctx) => (ctx.blind === 'small' ? { hands: 1 } : undefined),
  },
  // "Cazajefes": +10 mult on the boss blind.
  {
    id: 'boss_hunter',
    rarity: 'common',
    cost: 5,
    onHandScored: (_self, ctx) => (ctx.blind === 'boss' ? { mult: 10 } : undefined),
  },
  // "Marea Creciente": +2 mult for each ante.
  {
    id: 'rising_tide',
    rarity: 'common',
    cost: 5,
    onHandScored: (_self, ctx) => ({ mult: 2 * ctx.ante }),
  },
  // "Gran Propina": +$3 when you win a big blind.
  {
    id: 'big_tip',
    rarity: 'common',
    cost: 5,
    onRoundEnd: (_self, ctx) => (ctx.blind === 'big' ? { money: 3 } : undefined),
  },
  // "Bolsillo Hondo": +1 card in hand on every blind.
  {
    id: 'extra_pocket',
    rarity: 'uncommon',
    cost: 7,
    onBlindStart: () => ({ handSize: 1 }),
  },
  // "Respiro": +1 discard on the boss blind.
  {
    id: 'boss_breather',
    rarity: 'uncommon',
    cost: 6,
    onBlindStart: (_self, ctx) => (ctx.blind === 'boss' ? { discards: 1 } : undefined),
  },
  // "Conjunto": ×(1 + 0.15 for each other joker), when you own at least 2.
  {
    id: 'ensemble',
    rarity: 'uncommon',
    cost: 7,
    onHandScored: (_self, ctx) =>
      ctx.jokerCount >= 2 ? { xMult: 1 + 0.15 * (ctx.jokerCount - 1) } : undefined,
  },
  // "Erudito": ×(1 + 0.1 for each level of the hand above 1).
  {
    id: 'level_scholar',
    rarity: 'uncommon',
    cost: 7,
    onHandScored: (_self, ctx) =>
      ctx.handLevel > 1 ? { xMult: 1 + 0.1 * (ctx.handLevel - 1) } : undefined,
  },
  // "Bola de Nieve": gathers +1 mult for every round won; adds what it has gathered to each hand.
  {
    id: 'snowball',
    rarity: 'uncommon',
    cost: 6,
    initialState: { mult: 0 },
    onRoundEnd: (self) => ({ state: { mult: (self.state.mult ?? 0) + 1 } }),
    onHandScored: (self) =>
      (self.state.mult ?? 0) > 0 ? { mult: self.state.mult ?? 0 } : undefined,
  },
  // "Mano Llena": +30 chips when you play 5 cards.
  {
    id: 'full_hand',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_self, ctx) => (ctx.played.length === 5 ? { chips: 30 } : undefined),
  },
  // "Cartas Bajas": each scoring card of rank 6 or less gives +4 mult.
  {
    id: 'low_roller',
    rarity: 'uncommon',
    cost: 6,
    onCardScored: (_self, _ctx, card) => (card.rank <= 6 ? { mult: 4 } : undefined),
  },
  // "Eco del As": scoring aces are played once more.
  {
    id: 'echo_ace',
    rarity: 'uncommon',
    cost: 7,
    retriggers: (_self, _ctx, card) => (card.rank === 14 ? 1 : 0),
  },
  // "Prisma Mayor": ×1.75 mult.
  { id: 'grand_prism', rarity: 'rare', cost: 10, onHandScored: () => ({ xMult: 1.75 }) },
  // "Banquero": ×(1 + 0.2 for every $10 you hold), from $10.
  {
    id: 'banker',
    rarity: 'rare',
    cost: 8,
    onHandScored: (_self, ctx) =>
      ctx.money >= 10 ? { xMult: 1 + 0.2 * Math.floor(ctx.money / 10) } : undefined,
  },
  // "Cuarteto": ×4 mult with four of a kind or a straight flush.
  {
    id: 'foursome',
    rarity: 'rare',
    cost: 8,
    onHandScored: (_self, ctx) =>
      hasFour(ctx.handType) || ctx.handType === 'straight_flush' ? { xMult: 4 } : undefined,
  },
  // "Doble Eco": with a pair or two pair, every scoring card is played once more.
  {
    id: 'twin_echo',
    rarity: 'rare',
    cost: 10,
    retriggers: (_self, ctx) => (ctx.handType === 'pair' || ctx.handType === 'two_pair' ? 1 : 0),
  },
  // "Espejo": while scoring, does the same as the joker to its right.
  { id: 'mirror', rarity: 'rare', cost: 10, copies: 'right' },
  // "El Suplente": while scoring, does the same as the first joker of the row.
  { id: 'understudy', rarity: 'rare', cost: 9, copies: 'first' },
  // "Arca de Guerra": +1 hand and +1 discard on the boss blind.
  {
    id: 'war_chest',
    rarity: 'rare',
    cost: 9,
    onBlindStart: (_self, ctx) => (ctx.blind === 'boss' ? { hands: 1, discards: 1 } : undefined),
  },
  // "Repartidor Estelar": +1 hand, +1 discard and +1 card in hand on every blind.
  {
    id: 'star_dealer',
    rarity: 'legendary',
    cost: 14,
    onBlindStart: () => ({ hands: 1, discards: 1, handSize: 1 }),
  },
  // "Edad de Oro": ×(1 + 0.2 for each ante).
  {
    id: 'golden_age',
    rarity: 'legendary',
    cost: 13,
    onHandScored: (_self, ctx) => ({ xMult: 1 + 0.2 * ctx.ante }),
  },
  // "Última Función": one hand less in every blind, but ×4 mult on the last hand of the round.
  {
    id: 'last_stand',
    rarity: 'legendary',
    cost: 12,
    onBlindStart: () => ({ hands: -1 }),
    onHandScored: (_self, ctx) => (ctx.handsLeft === 0 ? { xMult: 4 } : undefined),
  },
  // "La Reserva": +15 chips for each enhanced card left in hand.
  {
    id: 'the_reserve',
    rarity: 'common',
    cost: 4,
    onCardHeld: (_self, _ctx, card) => (card.enhancement ? { chips: 15 } : undefined),
  },
  // "Caja Chica": +$2 when a blind is won with a discard left.
  {
    id: 'petty_cash',
    rarity: 'common',
    cost: 4,
    onRoundEnd: (_self, ctx) => (ctx.discardsLeft > 0 ? { money: 2 } : undefined),
  },
  // "Lacre Fresco": +3 mult on each scoring pass of a sealed card.
  {
    id: 'fresh_wax',
    rarity: 'uncommon',
    cost: 6,
    onCardScored: (_self, _ctx, card) => (card.seal ? { mult: 3 } : undefined),
  },
  // "Contrapunto": +12 mult for a different hand type from the last one in this blind.
  {
    id: 'counterpoint',
    rarity: 'uncommon',
    cost: 6,
    onHandScored: (_self, ctx) =>
      ctx.previousHand && ctx.previousHand !== ctx.handType ? { mult: 12 } : undefined,
  },
  // "Cambio Exacto": discard exactly two cards to give the next hand +40 chips once.
  {
    id: 'exact_change',
    rarity: 'uncommon',
    cost: 5,
    onDiscard: (self, ctx) => {
      const nextHand = ctx.handsPlayed + 1;
      if (ctx.discarded.length === 2 && self.state.nextHand !== nextHand)
        return { state: { nextHand } };
    },
    onHandScored: (self, ctx) =>
      self.state.nextHand === ctx.handsPlayed ? { chips: 40 } : undefined,
  },
  // "Puerta Trasera": ×2 mult on the first hand of the blind played after a skip.
  {
    id: 'back_door',
    rarity: 'rare',
    cost: 8,
    onHandScored: (_self, ctx) => (ctx.firstAfterSkip ? { xMult: 2 } : undefined),
  },
  { id: 'private_auction', rarity: 'rare', cost: 8, firstPackDiscount: 2 },
  { id: 'borrowed_time', rarity: 'legendary', cost: 13, grantsLastChance: true },
  ...FAIR_JOKERS,
];

/** Card enhancements (cards get them through consumables). */
export const ENHANCEMENTS: readonly EnhancementDefinition[] = [
  // "Reforzada": +25 chips when it scores.
  { id: 'reinforced', onScored: () => ({ chips: 25 }) },
  // "Ancla": ×1.5 mult while it stays in hand.
  { id: 'anchor', onHeld: () => ({ xMult: 1.5 }) },
  // "Cargada": +4 mult when it scores.
  { id: 'charged', onScored: () => ({ mult: 4 }) },
  // "Dorada": +$2 when it scores.
  { id: 'gilded', onScored: () => ({ money: 2 }) },
  // "Pesada": +30 chips while it stays in hand.
  { id: 'heavy', onHeld: () => ({ chips: 30 }) },
  // "Volátil": ×1.3 mult when it scores.
  { id: 'volatile', onScored: () => ({ xMult: 1.3 }) },
  // "Moneda": 1 in 2 chance of +20 mult when it scores.
  { id: 'coin', onScored: (_card, ctx) => (ctx.roll(1, 2) ? { mult: 20 } : undefined) },
];

/** Card seals (cards get them through consumables). Proposed es-419 names in the comments. */
export const SEALS: readonly SealDefinition[] = [
  // "Sello Dorado": +$3 when it scores.
  { id: 'gold', onScored: () => ({ money: 3 }) },
  // "Sello de Eco": it is played once more.
  { id: 'echo', retriggers: () => 1 },
  // "Sello de Cambio": +$2 when it is discarded.
  { id: 'swap', discardMoney: 2 },
  // "Sello de Estudio": in hand when the blind is won, gives the study of the winning hand.
  { id: 'study', studyOnWin: true },
];

/** Joker editions, rolled on shop offers. Proposed es-419 names in the comments. */
export const EDITIONS: readonly EditionDefinition[] = [
  // "Lámina": +50 chips.
  { id: 'foil', cost: 2, effect: { chips: 50 } },
  // "Aura": +10 mult.
  { id: 'holo', cost: 3, effect: { mult: 10 } },
  // "Iridiscente": ×1.5 mult.
  { id: 'poly', cost: 4, effect: { xMult: 1.5 } },
  // "Amplio": +1 joker slot while owned.
  { id: 'ample', cost: 4, extraJokerSlots: 1 },
];

const study = (hand: RunHand): ConsumableDefinition => ({
  id: `study_${hand}`,
  cost: 3,
  targets: null,
  ops: [{ op: 'levelUpHand', hand }],
});

/**
 * Consumables (29): 12 studies (one per hand type, usable in the shop) and 17 that act on cards
 * from the hand (usable during a blind). Comments: proposed es-419 name and effect.
 */
export const CONSUMABLES: readonly ConsumableDefinition[] = [
  // "Estudio de <mano>": raises that hand type by one level. One per hand category.
  ...HAND_CATEGORIES.map(study),
  // "Refuerzo": gives 1-2 cards the "Reforzada" enhancement.
  {
    id: 'reinforce',
    cost: 3,
    targets: { min: 1, max: 2 },
    ops: [{ op: 'enhanceCards', enhancement: 'reinforced' }],
  },
  // "Carga": gives 1-2 cards the "Cargada" enhancement.
  {
    id: 'charge',
    cost: 4,
    targets: { min: 1, max: 2 },
    ops: [{ op: 'enhanceCards', enhancement: 'charged' }],
  },
  // "Dorado": gives 1-2 cards the "Dorada" enhancement.
  {
    id: 'gild',
    cost: 3,
    targets: { min: 1, max: 2 },
    ops: [{ op: 'enhanceCards', enhancement: 'gilded' }],
  },
  // "Lastre": gives 1-2 cards the "Pesada" enhancement.
  {
    id: 'weigh',
    cost: 3,
    targets: { min: 1, max: 2 },
    ops: [{ op: 'enhanceCards', enhancement: 'heavy' }],
  },
  // "Anclaje": gives 1-2 cards the "Ancla" enhancement.
  {
    id: 'anchor_card',
    cost: 4,
    targets: { min: 1, max: 2 },
    ops: [{ op: 'enhanceCards', enhancement: 'anchor' }],
  },
  // "Volatilizar": gives 1-2 cards the "Volátil" enhancement.
  {
    id: 'volatilize',
    cost: 5,
    targets: { min: 1, max: 2 },
    ops: [{ op: 'enhanceCards', enhancement: 'volatile' }],
  },
  // "Tinta de Picas": turns 1-3 cards into spades.
  { id: 'paint_s', cost: 3, targets: { min: 1, max: 3 }, ops: [{ op: 'changeSuit', suit: 's' }] },
  // "Tinta de Corazones": turns 1-3 cards into hearts.
  { id: 'paint_h', cost: 3, targets: { min: 1, max: 3 }, ops: [{ op: 'changeSuit', suit: 'h' }] },
  // "Tinta de Diamantes": turns 1-3 cards into diamonds.
  { id: 'paint_d', cost: 3, targets: { min: 1, max: 3 }, ops: [{ op: 'changeSuit', suit: 'd' }] },
  // "Tinta de Tréboles": turns 1-3 cards into clubs.
  { id: 'paint_c', cost: 3, targets: { min: 1, max: 3 }, ops: [{ op: 'changeSuit', suit: 'c' }] },
  // "Ascenso": raises the rank of 1-2 cards by one.
  { id: 'elevate', cost: 3, targets: { min: 1, max: 2 }, ops: [{ op: 'shiftRank', delta: 1 }] },
  // "Chatarra": destroys 1-2 cards from the deck.
  { id: 'scrap', cost: 2, targets: { min: 1, max: 2 }, ops: [{ op: 'destroyCards' }] },
  // "Gemelo": adds a copy of 1 card to the deck.
  { id: 'twin', cost: 4, targets: { min: 1, max: 1 }, ops: [{ op: 'duplicateCard' }] },
  // "Lacre Dorado", "Lacre de Eco", "Lacre de Cambio", "Lacre de Estudio": put a seal on 1 card.
  {
    id: 'stamp_gold',
    cost: 4,
    targets: { min: 1, max: 1 },
    ops: [{ op: 'sealCards', seal: 'gold' }],
  },
  {
    id: 'stamp_echo',
    cost: 5,
    targets: { min: 1, max: 1 },
    ops: [{ op: 'sealCards', seal: 'echo' }],
  },
  {
    id: 'stamp_swap',
    cost: 3,
    targets: { min: 1, max: 1 },
    ops: [{ op: 'sealCards', seal: 'swap' }],
  },
  {
    id: 'stamp_study',
    cost: 4,
    targets: { min: 1, max: 1 },
    ops: [{ op: 'sealCards', seal: 'study' }],
  },
  // Last, so that a run that never finds a secret hand is offered the same as before they existed.
  ...SECRET_HANDS.map(study),
];

/** The 13 bosses: 11 regular (drawn before the last ante) and 2 final (ante 8). */
export const BOSSES: readonly BossDefinition[] = [
  // "La Niebla": spades do not score.
  { id: 'fog', tier: 'regular', debuffSuit: 's' },
  // "La Sequía": no discards.
  { id: 'drought', tier: 'regular', discardsDelta: -99 },
  // "El Reloj": one hand less (and one extra discard to dig for it).
  { id: 'clock', tier: 'regular', handsDelta: -1, discardsDelta: 1 },
  // "La Prensa": one card less in hand.
  { id: 'press', tier: 'regular', handSizeDelta: -1 },
  // "La Máscara": face cards (J, Q, K) do not score.
  { id: 'mask', tier: 'regular', debuffRanks: [11, 12, 13] },
  // "La Espina": hearts do not score.
  { id: 'thorn', tier: 'regular', debuffSuit: 'h' },
  // "El Carbón": diamonds do not score.
  { id: 'coal', tier: 'regular', debuffSuit: 'd' },
  // "El Musgo": clubs do not score.
  { id: 'moss', tier: 'regular', debuffSuit: 'c' },
  // "La Marea Baja": cards from 2 to 6 do not score.
  { id: 'low_tide', tier: 'regular', debuffRanks: [2, 3, 4, 5, 6] },
  // "La Mordaza": at most 3 cards per play.
  { id: 'gag', tier: 'regular', maxCardsPlayed: 3 },
  // "El Cobrador": every hand you play costs $1.
  { id: 'collector', tier: 'regular', handCost: 1 },
  // "El Soberano" (final): face cards and aces do not score, one card less in hand.
  {
    id: 'sovereign',
    tier: 'final',
    debuffRanks: [11, 12, 13, 14],
    handSizeDelta: -1,
  },
  // "El Avaro" (final): every hand costs $2, at most 4 cards per play, one hand less, target ×1.2.
  {
    id: 'miser',
    tier: 'final',
    handCost: 2,
    maxCardsPlayed: 4,
    handsDelta: -1,
    targetMultiplier: 1.2,
  },
];

/**
 * The 3 MVP packs. Each opens at once when bought; `kind` says what the options are. Comments:
 * proposed es-419 name.
 */
export const PACKS: readonly PackDefinition[] = [
  // "Sobre de Comodines": 3 jokers, take 1.
  { id: 'pack_joker', cost: 6, kind: 'joker', size: 3, picks: 1 },
  // "Sobre de Consumibles": 3 consumables, take 1.
  { id: 'pack_consumable', cost: 4, kind: 'consumable', size: 3, picks: 1 },
  // "Sobre de Cartas": 3 new enhanced cards for the deck, take 1.
  { id: 'pack_card', cost: 5, kind: 'card', size: 3, picks: 1 },
];

/** The 6 MVP vouchers: permanent rule changes, one offered per shop, never repeated. */
export const VOUCHERS: readonly VoucherDefinition[] = [
  // "Mano Extra": +1 hand per blind (from the next blind).
  { id: 'extra_hand', cost: 10, modifiers: [{ key: 'hands', delta: 1 }] },
  // "Descarte Extra": +1 discard per blind (from the next blind).
  { id: 'extra_discard', cost: 8, modifiers: [{ key: 'discards', delta: 1 }] },
  // "Palco de Comodines": +1 joker slot.
  { id: 'joker_slot', cost: 10, modifiers: [{ key: 'jokerSlots', delta: 1 }] },
  // "Bolsillo Extra": +1 consumable slot.
  { id: 'consumable_slot', cost: 6, modifiers: [{ key: 'consumableSlots', delta: 1 }] },
  // "Renovación Barata": rerolls cost $1 less.
  { id: 'cheap_reroll', cost: 6, modifiers: [{ key: 'rerollBaseCost', delta: -1 }] },
  // "Banca Generosa": interest cap +$1.
  { id: 'interest_cap', cost: 8, modifiers: [{ key: 'interestCap', delta: 1 }] },
];

/** The 9 tags: the prize for skipping a small or big blind. Comments: es-419 name. */
export const TAGS: readonly TagDefinition[] = [
  // "Adelanto": +$10 now.
  { id: 'advance', effect: { op: 'gainMoney', amount: 10 } },
  // "Clase Magistral": your most played hand goes up 2 levels now.
  { id: 'masterclass', effect: { op: 'levelUpMostPlayed', levels: 2 } },
  // "Vitrina Abierta": 3 free rerolls in the next shop.
  { id: 'open_display', effect: { op: 'freeRerolls', count: 3 } },
  // "Media Tarifa": half price on what the next shop opens with.
  { id: 'half_fare', effect: { op: 'shopDiscount', percent: 50 } },
  // "Sobre del Elenco": a free joker pack in the next shop.
  { id: 'cast_envelope', effect: { op: 'freePack', packId: 'pack_joker' } },
  // "Sobre del Taller": a free consumable pack in the next shop.
  { id: 'workshop_envelope', effect: { op: 'freePack', packId: 'pack_consumable' } },
  // "Sobre Sellado": a free card pack in the next shop.
  { id: 'sealed_envelope', effect: { op: 'freePack', packId: 'pack_card' } },
  // "Firma del Artista": a joker of the next shop comes with an edition, no surcharge.
  { id: 'artist_signature', effect: { op: 'jokerEdition' } },
  // "Segundo Aire": +1 hand and +1 discard on the next boss blind.
  { id: 'second_wind', effect: { op: 'bossBoost', hands: 1, discards: 1 } },
];

export const DEFAULT_CONTENT: RunContent = {
  jokers: JOKERS,
  enhancements: ENHANCEMENTS,
  seals: SEALS,
  editions: EDITIONS,
  bosses: BOSSES,
  consumables: CONSUMABLES,
  packs: PACKS,
  vouchers: VOUCHERS,
  tags: TAGS,
  handTypes: HAND_TYPES,
};
