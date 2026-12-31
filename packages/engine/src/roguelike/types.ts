import type { Card, Rank, Suit } from '../cards';
import type { RunHand } from '../hands/hand-category';

/** A card in a run's deck. Same rank/suit/id as a standard card, plus optional modifiers. */
export interface RunCard extends Card {
  readonly enhancement?: string;
  /** Seal id (see `SealDefinition`). Apart from the enhancement: a card can have both. */
  readonly seal?: string;
}

export interface JokerInstance {
  /** Unique within the run ("j1", "j2"…). */
  readonly instanceId: string;
  readonly jokerId: string;
  /** Per-instance counters (e.g. hands played since bought). Numbers only, so it serializes. */
  readonly state: Readonly<Record<string, number>>;
  /** Edition id (see `EditionDefinition`), if the joker came with one from the shop. */
  readonly edition?: string;
}

/** What a joker or an enhancement adds. Applied in this order: chips, then +mult, then ×mult. */
export interface Effect {
  readonly chips?: number;
  readonly mult?: number;
  readonly xMult?: number;
  readonly money?: number;
}

export interface JokerEffect extends Effect {
  /** Replaces the instance state. */
  readonly state?: Readonly<Record<string, number>>;
}

export interface HandContext {
  readonly handType: RunHand;
  /** The previous hand of this blind, if one has been played. */
  readonly previousHand?: RunHand;
  readonly firstAfterSkip?: boolean;
  readonly played: readonly RunCard[];
  readonly scoring: readonly RunCard[];
  readonly held: readonly RunCard[];
  readonly jokers: readonly JokerInstance[];
  /** Hands played in the run, this one included. */
  readonly handsPlayed: number;
  readonly roundHandsPlayed?: number;
  /** Hands left in this round after this one (0 = last hand). */
  readonly handsLeft: number;
  readonly discardsLeft: number;
  readonly money: number;
  /** Ante of the run (1-based). */
  readonly ante: number;
  /** Kind of blind being played. */
  readonly blind: BlindKind;
  /** Jokers owned, this one included. */
  readonly jokerCount: number;
  /** Cards in the deck (not only the hand): destroyed cards count out, duplicated ones in. */
  readonly deckSize: number;
  /** Level of the hand type played. */
  readonly handLevel: number;
  /**
   * Luck: true with probability n / d, drawn from the run's score stream in evaluation order.
   * Always false when `n <= 0`, `d` is not a positive integer, or the hand is scored without a
   * generator; always true (drawing nothing) when `n >= d`.
   */
  roll(n: number, d: number): boolean;
}

export interface DiscardContext {
  readonly discarded: readonly RunCard[];
  readonly handsPlayed: number;
  readonly money: number;
  readonly blindNumber?: number;
}

export interface RoundEndContext {
  readonly blind: BlindKind;
  readonly handsLeft: number;
  readonly discardsLeft: number;
  readonly money: number;
}

export interface ShopEnterContext {
  readonly money: number;
}

export interface BlindStartContext {
  readonly ante: number;
  readonly blind: BlindKind;
}

/** Deltas for the blind that is starting (boss rules apply first; the floors are 1, 0 and 1). */
export interface BlindStartEffect {
  readonly hands?: number;
  readonly discards?: number;
  readonly handSize?: number;
}

/** How rare a joker is: the shop and the joker packs draw with `RunConfig.rarityWeights`. */
export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';
export type JokerUnlock =
  | 'sealedDiscardWin'
  | 'saleFirstHandWin'
  | 'secretBoss'
  | 'skipWin'
  | 'levelFive'
  | 'sealedScorer'
  | 'anteFour'
  | 'threeSealedScorers'
  | 'oneHandBoss'
  | 'threeHandTypes';

/**
 * A joker is data plus optional hooks. The pipeline calls whatever hooks a joker defines, so a new
 * joker is a new entry in the content list; the pipeline never changes. Hooks must be pure.
 */
export interface JokerDefinition {
  readonly id: string;
  readonly rarity: Rarity;
  /** Shop price. Sells for half (rounded down, at least 1). */
  readonly cost: number;
  readonly initialState?: Readonly<Record<string, number>>;
  readonly fairExpansion?: true;
  readonly unlock?: JokerUnlock;
  readonly midnightOnly?: true;
  readonly chargesOnSale?: true;
  readonly copiesBossCard?: true;
  /** Discount on this visit's first paid pack. Only the highest owned discount applies. */
  readonly firstPackDiscount?: number;
  /** A missed last hand can earn one more hand. This rescue can only occur once per run. */
  readonly grantsLastChance?: true;
  /**
   * While scoring, acts as the joker to its right or as the first of the row (see `copiedJoker`).
   * It copies the scoring hooks and the repeats, with the current state of the other joker, and
   * never makes that joker grow twice. Money, discard and blind hooks are not copied.
   */
  readonly copies?: 'right' | 'first';
  /** Once per scoring card, right after that card adds its chips. */
  onCardScored?(self: JokerInstance, ctx: HandContext, card: RunCard): JokerEffect | undefined;
  /**
   * Extra passes for a scoring card (not for cards left in hand), asked once per card before it
   * scores. Counts add up across jokers and the card's enhancement, capped at `MAX_RETRIGGERS`.
   */
  retriggers?(self: JokerInstance, ctx: HandContext, card: RunCard): number;
  /** Once per card left in hand. */
  onCardHeld?(self: JokerInstance, ctx: HandContext, card: RunCard): JokerEffect | undefined;
  /** Once per hand, after all cards. */
  onHandScored?(self: JokerInstance, ctx: HandContext): JokerEffect | undefined;
  onDiscard?(self: JokerInstance, ctx: DiscardContext): JokerEffect | undefined;
  onRoundEnd?(self: JokerInstance, ctx: RoundEndContext): JokerEffect | undefined;
  onShopEnter?(self: JokerInstance, ctx: ShopEnterContext): JokerEffect | undefined;
  /** When a blind starts, once per joker in slot order: extra hands, discards or cards in hand. */
  onBlindStart?(self: JokerInstance, ctx: BlindStartContext): BlindStartEffect | undefined;
}

/**
 * A joker edition: a bonus of its own, applied once per hand right after the joker's effect, and/or
 * extra joker slots while the joker is owned. `cost` is added to the shop price.
 */
export interface EditionDefinition {
  readonly id: string;
  /** Surcharge on the joker's shop price (and half of it, rounded down, on the sell value). */
  readonly cost: number;
  readonly effect?: Effect;
  readonly extraJokerSlots?: number;
}

/** Card modifier (e.g. extra chips when scored). Same idea as jokers, but attached to a card. */
export interface EnhancementDefinition {
  readonly id: string;
  onScored?(card: RunCard, ctx: HandContext): Effect | undefined;
  onHeld?(card: RunCard, ctx: HandContext): Effect | undefined;
  /** Extra passes for this scoring card; see `JokerDefinition.retriggers`. */
  retriggers?(card: RunCard, ctx: HandContext): number;
}

/**
 * A seal on a card. One per card, on top of its enhancement; a new one replaces the old one. A boss
 * that debuffs the card turns its seal off too.
 */
export interface SealDefinition {
  readonly id: string;
  /** Each pass of the scoring card, right after its enhancement. */
  onScored?(card: RunCard, ctx: HandContext): Effect | undefined;
  /** Extra passes for this scoring card; see `JokerDefinition.retriggers`. */
  retriggers?(card: RunCard, ctx: HandContext): number;
  /** Money for discarding the card. */
  readonly discardMoney?: number;
  /** Still in hand when the blind is won: gives the study of the winning hand, if there is room. */
  readonly studyOnWin?: true;
}

/** One operation of a consumable, applied in order. Adding a consumable never touches the reducer. */
export type ConsumableOp =
  | { readonly op: 'levelUpHand'; readonly hand: RunHand }
  | { readonly op: 'enhanceCards'; readonly enhancement: string }
  | { readonly op: 'sealCards'; readonly seal: string }
  | { readonly op: 'changeSuit'; readonly suit: Suit }
  | { readonly op: 'shiftRank'; readonly delta: number }
  | { readonly op: 'destroyCards' }
  | { readonly op: 'duplicateCard' };

/** A single-use card. Bought into the inventory, used later (in the shop or in a round). */
export interface ConsumableDefinition {
  readonly id: string;
  /** Shop price. */
  readonly cost: number;
  /**
   * Cards it asks for. `null` = asks for none, so it can be used in the shop; otherwise it can
   * only be used during a blind, on cards from the hand.
   */
  readonly targets: { readonly min: number; readonly max: number } | null;
  readonly ops: readonly ConsumableOp[];
}

/** A consumable held in the inventory. */
export interface ConsumableInstance {
  /** Unique within the run ("c1", "c2"…). */
  readonly instanceId: string;
  readonly consumableId: string;
}

/** Config numbers a voucher can change (the key is the `RunConfig` field it adds to). */
export type ModifiableConfigKey =
  'hands' | 'discards' | 'jokerSlots' | 'consumableSlots' | 'rerollBaseCost' | 'interestCap';

export interface ConfigModifier {
  readonly key: ModifiableConfigKey;
  readonly delta: number;
}

/** A permanent rule change bought in the shop: it only adds `delta`s to the run's config. */
export interface VoucherDefinition {
  readonly id: string;
  /** Shop price. */
  readonly cost: number;
  readonly modifiers: readonly ConfigModifier[];
}

export type PackKind = 'joker' | 'consumable' | 'card';

/** A pack bought in the shop: opens at once, `size` options are shown and `picks` can be taken. */
export interface PackDefinition {
  readonly id: string;
  /** Shop price. */
  readonly cost: number;
  readonly kind: PackKind;
  readonly size: number;
  readonly picks: number;
}

/** One option inside an open pack. A card gets its id only when it is picked. */
export type PackItem =
  | { readonly kind: 'joker'; readonly jokerId: string }
  | { readonly kind: 'consumable'; readonly consumableId: string }
  | {
      readonly kind: 'card';
      readonly suit: Suit;
      readonly rank: Rank;
      readonly enhancement: string;
    };

/**
 * What a tag gives. `gainMoney` and `levelUpMostPlayed` pay at once; the shop ones wait for the next
 * shop and `bossBoost` for the next boss blind.
 */
export type TagEffect =
  | { readonly op: 'gainMoney'; readonly amount: number }
  | { readonly op: 'levelUpMostPlayed'; readonly levels: number }
  /** The first `count` rerolls of the next shop cost nothing (and do not raise the price). */
  | { readonly op: 'freeRerolls'; readonly count: number }
  /** The next shop also offers this pack for $0. */
  | { readonly op: 'freePack'; readonly packId: string }
  /** What the next shop has on sale when it opens costs `percent` % less (rounded up). */
  | { readonly op: 'shopDiscount'; readonly percent: number }
  /** The first joker of the next shop without an edition gets a random one, with no surcharge. */
  | { readonly op: 'jokerEdition' }
  | { readonly op: 'bossBoost'; readonly hands: number; readonly discards: number };

/** The prize for skipping a small or big blind. One per blind, known before deciding. */
export interface TagDefinition {
  readonly id: string;
  readonly effect: TagEffect;
}

export type BlindKind = 'small' | 'big' | 'boss';

/** Boss rule as data. */
export interface BossDefinition {
  readonly id: string;
  /** `final` bosses are drawn on the last ante only, `regular` ones before it (default `regular`). */
  readonly tier?: 'regular' | 'final';
  /** At most this many cards per play (never more than `RunConfig.maxCardsPerAction`). */
  readonly maxCardsPlayed?: number;
  /** Money each hand played costs, taken after the hand scores (never below 0). */
  readonly handCost?: number;
  /** Multiplies the target of the boss blind. */
  readonly targetMultiplier?: number;
  /** Cards of this suit do not score and trigger nothing. */
  readonly debuffSuit?: Suit;
  /** Cards of these ranks do not score and trigger nothing. */
  readonly debuffRanks?: readonly Rank[];
  readonly handsDelta?: number;
  readonly discardsDelta?: number;
  /** Change to the number of cards in hand. */
  readonly handSizeDelta?: number;
}

export interface HandTypeStats {
  readonly chips: number;
  readonly mult: number;
  /** Added per level above 1. */
  readonly chipsPerLevel: number;
  readonly multPerLevel: number;
}

/** Everything that is content (and code: hooks), injected so tests and future content can extend it. */
export interface RunContent {
  readonly jokers: readonly JokerDefinition[];
  readonly enhancements: readonly EnhancementDefinition[];
  readonly seals: readonly SealDefinition[];
  readonly editions: readonly EditionDefinition[];
  readonly bosses: readonly BossDefinition[];
  readonly consumables: readonly ConsumableDefinition[];
  readonly packs: readonly PackDefinition[];
  readonly vouchers: readonly VoucherDefinition[];
  readonly tags: readonly TagDefinition[];
  readonly handTypes: Readonly<Record<RunHand, HandTypeStats>>;
}
