import { createStandardDeck, RANKS, shuffleDeck, SUITS, type Rank } from '../cards';
import { isSecretHand, RUN_HANDS, type RunHand } from '../hands/hand-category';
import { evaluatePlayedHand } from '../hands/played-hand';
import { nextInt, type Rng } from '../rng';
import { SeededRng, type SeededRngState } from '../seeded-rng';
import { DEFAULT_CONTENT } from './content';
import { MIDNIGHT_PASS_ID } from './fair-jokers';
import { handBase, scoreHand, type ScoreStep } from './scoring';
import type {
  BlindKind,
  BlindStartEffect,
  BossDefinition,
  ConsumableDefinition,
  ConsumableInstance,
  ConsumableOp,
  JokerDefinition,
  JokerEffect,
  JokerInstance,
  PackDefinition,
  PackItem,
  Rarity,
  RunCard,
  RunContent,
  TagEffect,
  VoucherDefinition,
} from './types';

/** Plain data only, so a config can be stored with the run and replayed. */
export interface RunConfig {
  readonly antes: number;
  /** Base target per ante (index 0 = ante 1). */
  readonly anteTargets: readonly number[];
  readonly blindTargetMultiplier: Readonly<Record<BlindKind, number>>;
  readonly blindReward: Readonly<Record<BlindKind, number>>;
  readonly moneyPerHandLeft: number;
  /** $1 for every `interestStep` held at the end of a round, up to `interestCap`. */
  readonly interestStep: number;
  readonly interestCap: number;
  readonly handSize: number;
  readonly hands: number;
  readonly discards: number;
  readonly maxCardsPerAction: number;
  readonly jokerSlots: number;
  readonly consumableSlots: number;
  /** Cards destroyed by consumables can never take the deck below this size. */
  readonly minDeckSize: number;
  readonly startingMoney: number;
  readonly shopJokerOffers: number;
  /** Distinct consumables offered per shop visit. */
  readonly shopConsumableOffers: number;
  /** First reroll of a shop visit costs this much; each further reroll costs `rerollCostStep` more. */
  readonly rerollBaseCost: number;
  readonly rerollCostStep: number;
  /** Distinct packs offered per shop visit. */
  readonly shopPackOffers: number;
  /** Vouchers offered per shop visit (never one already bought). */
  readonly shopVoucherOffers: number;
  /** Each joker offer comes with an edition one time in this many (0 = never). */
  readonly editionOneIn: number;
  /** Relative chance of each rarity when the shop or a joker pack draws a joker. */
  readonly rarityWeights: Readonly<Record<Rarity, number>>;
  /** Ranks the deck starts without. */
  readonly removedRanks?: readonly Rank[];
  /** Omitted for saved runs and seeds from the original 60-card catalog. */
  readonly unlockedJokers?: readonly string[];
  readonly earnsUnlocks?: true;
  readonly challenge?: 'one_hand' | 'seal_fair';
  /** Local metadata. It does not participate in any random draw. */
  readonly historyId?: string;
  /** What the player chose (`buildRunConfig`), to show it and to start another run like this one. */
  readonly setup?: { readonly deckId: string; readonly difficultyId: string };
}

/** Bumped when the saved shape of `RunState` changes; older saves are discarded. */
export const RUN_STATE_VERSION = 6;

export const DEFAULT_RUN_CONFIG: RunConfig = {
  antes: 8,
  anteTargets: [250, 750, 2200, 5800, 14000, 29000, 54000, 92000],
  blindTargetMultiplier: { small: 1, big: 1.4, boss: 1.8 },
  blindReward: { small: 3, big: 4, boss: 5 },
  moneyPerHandLeft: 1,
  interestStep: 5,
  interestCap: 4,
  handSize: 8,
  hands: 4,
  discards: 3,
  maxCardsPerAction: 5,
  jokerSlots: 5,
  consumableSlots: 2,
  minDeckSize: 20,
  startingMoney: 4,
  shopJokerOffers: 2,
  shopConsumableOffers: 2,
  rerollBaseCost: 3,
  rerollCostStep: 1,
  shopPackOffers: 2,
  shopVoucherOffers: 1,
  editionOneIn: 8,
  rarityWeights: { common: 60, uncommon: 30, rare: 9, legendary: 1 },
};

export type ShopOffer =
  | {
      readonly kind: 'joker';
      readonly jokerId: string;
      /** Includes the edition's surcharge. */
      readonly price: number;
      readonly sold: boolean;
      readonly edition?: string;
    }
  | {
      readonly kind: 'consumable';
      readonly consumableId: string;
      readonly price: number;
      readonly sold: boolean;
    }
  | {
      readonly kind: 'pack';
      readonly packId: string;
      readonly price: number;
      readonly sold: boolean;
    }
  | {
      readonly kind: 'voucher';
      readonly voucherId: string;
      readonly price: number;
      readonly sold: boolean;
    };

/** A pack being opened: the shop is locked until its picks are taken or it is skipped. */
export interface OpenPack {
  readonly packId: string;
  readonly items: readonly (PackItem & { readonly taken: boolean })[];
  readonly picksLeft: number;
}

export type RunStatus = 'in_progress' | 'won' | 'lost' | 'abandoned';

export interface RunState {
  readonly version: number;
  readonly seed: string;
  readonly config: RunConfig;
  readonly status: RunStatus;
  /** Set once a won run goes on past its last ante. It can only end lost or abandoned. */
  readonly endless?: true;
  /** `blindSelect`: after the shop, play the next blind or skip it for its tag. */
  readonly phase: 'blind' | 'shop' | 'blindSelect' | 'ended';
  readonly ante: number;
  /** Current blind, or the next one while in the shop or choosing. */
  readonly blind: BlindKind;
  /** Boss of the current ante (known from its small blind). */
  readonly bossId: string;
  /** Tag offered for skipping each blind of this ante (null if the content has none left). */
  readonly blindTags: { readonly small: string | null; readonly big: string | null };
  /** Ids of the tags won that still wait for their moment (next shop or boss), oldest first. */
  readonly tags: readonly string[];
  readonly target: number;
  readonly roundScore: number;
  readonly previousHand?: RunHand;
  readonly roundHandsPlayed?: number;
  readonly discardedSeal?: true;
  readonly lastJokerSaleAt?: number;
  readonly midnightPass?: 'available' | 'spent';
  readonly bossCopyCards?: readonly RunCard[];
  /** Cleared by the first hand played after skipping one or more blinds. */
  readonly firstAfterSkip?: true;
  /** Shared by all rescue jokers, even if a spent joker was sold. */
  readonly lastChanceUsed?: true;
  /** Full deck composition. Each blind starts from a fresh shuffle of it. */
  readonly deck: readonly RunCard[];
  readonly drawPile: readonly RunCard[];
  readonly hand: readonly RunCard[];
  /** Cards in hand for the current blind (the boss can reduce it). */
  readonly handSize: number;
  readonly handsLeft: number;
  readonly discardsLeft: number;
  readonly money: number;
  readonly jokers: readonly JokerInstance[];
  readonly consumables: readonly ConsumableInstance[];
  /** Ids of the vouchers bought so far (their modifiers are already in `config`). */
  readonly vouchers: readonly string[];
  /** Set while a bought pack is open. */
  readonly openPack: OpenPack | null;
  readonly handLevels: Readonly<Record<RunHand, number>>;
  readonly handsPlayed: number;
  /** Times each hand type was played in the run. */
  readonly handPlays: Readonly<Record<RunHand, number>>;
  readonly bestHandScore: number;
  readonly shop: readonly ShopOffer[];
  readonly rerollCost: number;
  /** Rerolls left at $0 in this shop (from tags). Read the price with `nextRerollCost`. */
  readonly freeRerolls: number;
  /** Independent PRNG sub-streams, so buying in the shop never changes the cards dealt later. */
  readonly rng: {
    readonly deck: SeededRngState;
    readonly shop: SeededRngState;
    readonly boss: SeededRngState;
    /** Packs, vouchers and pack contents: kept apart so `shop` draws never move. */
    readonly pack: SeededRngState;
    /** Luck while scoring (`ctx.roll`): kept apart so a roll never moves the shop or the packs. */
    readonly score: SeededRngState;
    /** Tags offered per ante, and the edition a tag gives. */
    readonly tag: SeededRngState;
  };
  readonly nextJokerNumber: number;
  /** Next consumable instance id is `c<n>`. */
  readonly nextConsumableNumber: number;
  /** Next card created during the run gets an id from this counter. */
  readonly nextCardNumber: number;
}

export type RunAction =
  /** `cardIds` in play order (left to right). */
  | { readonly type: 'play'; readonly cardIds: readonly string[] }
  | { readonly type: 'discard'; readonly cardIds: readonly string[] }
  | { readonly type: 'buy'; readonly offerIndex: number }
  | { readonly type: 'sellJoker'; readonly instanceId: string }
  /** `cardIds` are hand cards, only for consumables that ask for targets. */
  | {
      readonly type: 'applyConsumable';
      readonly instanceId: string;
      readonly cardIds?: readonly string[];
    }
  | { readonly type: 'sellConsumable'; readonly instanceId: string }
  | { readonly type: 'moveJoker'; readonly from: number; readonly to: number }
  /** Takes one option of the open pack (the shop stays locked until the picks are used or skipped). */
  | { readonly type: 'pickFromPack'; readonly itemIndex: number }
  | { readonly type: 'skipPack' }
  | { readonly type: 'openMidnightPass' }
  | { readonly type: 'resolveBossCopy'; readonly cardId?: string }
  | { readonly type: 'reroll' }
  | { readonly type: 'leaveShop' }
  /** Plays the blind on offer (`blindSelect`). */
  | { readonly type: 'startBlind' }
  /** Gives up the blind on offer, its reward and its shop, for its tag. Never the boss. */
  | { readonly type: 'skipBlind' }
  /** Goes on after winning, with targets that grow faster every ante. Only on a won run. */
  | { readonly type: 'continueEndless' }
  /** Reorders the hand (the order matters for held-card effects). */
  | { readonly type: 'sortHand'; readonly by: 'rank' | 'suit' }
  | { readonly type: 'abandon' };

export type RunErrorCode =
  | 'RUN_OVER'
  | 'INVALID_PHASE'
  | 'INVALID_CARDS'
  | 'WOULD_EMPTY_HAND'
  | 'NO_DISCARDS_LEFT'
  | 'INVALID_OFFER'
  | 'NOT_ENOUGH_MONEY'
  | 'NO_JOKER_SLOT'
  | 'INVALID_JOKER'
  | 'NO_CONSUMABLE_SLOT'
  | 'INVALID_CONSUMABLE'
  | 'PACK_OPEN'
  | 'NO_PACK_OPEN'
  | 'INVALID_PACK_ITEM'
  | 'CANNOT_SKIP';

export type RunEvent =
  | {
      readonly type: 'blindStarted';
      readonly ante: number;
      readonly blind: BlindKind;
      readonly target: number;
      readonly bossId: string | null;
    }
  | {
      readonly type: 'blindSkipped';
      readonly ante: number;
      readonly blind: BlindKind;
      readonly tagId: string | null;
    }
  /** A tag paid (right after the skip, or when its shop or boss came). */
  | { readonly type: 'tagUsed'; readonly tagId: string }
  | { readonly type: 'cardsDrawn'; readonly cardIds: readonly string[] }
  | {
      readonly type: 'handScored';
      readonly handType: RunHand;
      readonly playedIds: readonly string[];
      readonly scoringIds: readonly string[];
      readonly steps: readonly ScoreStep[];
      readonly chips: number;
      readonly mult: number;
      readonly score: number;
      readonly roundScore: number;
      /** Money the boss took for this hand (only when more than 0). */
      readonly bossCost?: number;
    }
  | { readonly type: 'discarded'; readonly cardIds: readonly string[] }
  | { readonly type: 'lastChanceGranted'; readonly instanceId: string }
  /** A seal paid outside the scoring: money for a discard, or a study for winning the blind. */
  | {
      readonly type: 'sealTriggered';
      readonly cardId: string;
      readonly seal: string;
      readonly money?: number;
      readonly consumableId?: string;
    }
  | {
      readonly type: 'jokerTriggered';
      readonly instanceId: string;
      readonly hook: 'onDiscard' | 'onRoundEnd' | 'onShopEnter';
      readonly effect: JokerEffect;
    }
  | {
      readonly type: 'jokerTriggered';
      readonly instanceId: string;
      readonly hook: 'onBlindStart';
      readonly effect: BlindStartEffect;
    }
  | {
      readonly type: 'roundWon';
      readonly blindReward: number;
      readonly handsLeftBonus: number;
      readonly interest: number;
      readonly money: number;
    }
  | { readonly type: 'shopOpened'; readonly offers: readonly ShopOffer[] }
  | {
      readonly type: 'shopRerolled';
      readonly offers: readonly ShopOffer[];
      readonly money: number;
      readonly nextCost: number;
    }
  | { readonly type: 'bought'; readonly offerIndex: number; readonly money: number }
  | { readonly type: 'voucherBought'; readonly voucherId: string }
  | { readonly type: 'packOpened'; readonly packId: string; readonly items: readonly PackItem[] }
  | { readonly type: 'packPicked'; readonly itemIndex: number }
  | { readonly type: 'packSkipped' }
  | { readonly type: 'jokerSold'; readonly instanceId: string; readonly money: number }
  | {
      readonly type: 'consumableUsed';
      readonly instanceId: string;
      readonly consumableId: string;
      readonly cardIds: readonly string[];
    }
  | { readonly type: 'consumableSold'; readonly instanceId: string; readonly money: number }
  | { readonly type: 'runWon' }
  | { readonly type: 'runLost' }
  | { readonly type: 'runAbandoned' };

export type RunResult =
  | { readonly ok: true; readonly state: RunState; readonly events: readonly RunEvent[] }
  | {
      readonly ok: false;
      readonly error: { readonly code: RunErrorCode; readonly message: string };
    };

/** Seed + config + actions reproduce a run exactly. */
export interface RunLog {
  readonly seed: string;
  readonly config?: RunConfig;
  readonly actions: readonly RunAction[];
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };
interface Draft extends Omit<
  Mutable<RunState>,
  | 'drawPile'
  | 'hand'
  | 'jokers'
  | 'consumables'
  | 'vouchers'
  | 'tags'
  | 'handLevels'
  | 'handPlays'
  | 'shop'
  | 'rng'
> {
  drawPile: RunCard[];
  hand: RunCard[];
  jokers: JokerInstance[];
  consumables: ConsumableInstance[];
  vouchers: string[];
  tags: string[];
  handLevels: Record<RunHand, number>;
  handPlays: Record<RunHand, number>;
  shop: ShopOffer[];
  rng: {
    deck: SeededRngState;
    shop: SeededRngState;
    boss: SeededRngState;
    pack: SeededRngState;
    score: SeededRngState;
    tag: SeededRngState;
  };
}

/** The same number for every hand type. */
const perHand = (n: number) =>
  Object.fromEntries(RUN_HANDS.map((h) => [h, n])) as Record<RunHand, number>;

const BLIND_ORDER: readonly BlindKind[] = ['small', 'big', 'boss'];

export function createRun(
  seed: string,
  config: RunConfig = DEFAULT_RUN_CONFIG,
  content: RunContent = DEFAULT_CONTENT,
): { state: RunState; events: RunEvent[] } {
  if (config.anteTargets.length < config.antes)
    throw new RangeError('anteTargets must have one entry per ante');
  const events: RunEvent[] = [];
  const d: Draft = {
    version: RUN_STATE_VERSION,
    seed,
    config,
    status: 'in_progress',
    phase: 'blind',
    ante: 1,
    blind: 'small',
    bossId: '',
    blindTags: { small: null, big: null },
    tags: [],
    target: 0,
    roundScore: 0,
    deck: createStandardDeck()
      .filter((c) => !config.removedRanks?.includes(c.rank))
      .map((card, index) =>
        config.challenge === 'seal_fair' && index % 4 === 0
          ? { ...card, seal: ['gold', 'echo', 'swap', 'study'][(index / 4) % 4]! }
          : card,
      ),
    drawPile: [],
    hand: [],
    handSize: config.handSize,
    handsLeft: 0,
    discardsLeft: 0,
    money: config.startingMoney,
    jokers: [],
    consumables: [],
    vouchers: [],
    openPack: null,
    handLevels: perHand(1),
    handPlays: perHand(0),
    handsPlayed: 0,
    bestHandScore: 0,
    shop: [],
    rerollCost: config.rerollBaseCost,
    freeRerolls: 0,
    rng: {
      deck: SeededRng.fromSeed(seed, 'deck').getState(),
      shop: SeededRng.fromSeed(seed, 'shop').getState(),
      boss: SeededRng.fromSeed(seed, 'boss').getState(),
      pack: SeededRng.fromSeed(seed, 'pack').getState(),
      score: SeededRng.fromSeed(seed, 'score').getState(),
      tag: SeededRng.fromSeed(seed, 'tag').getState(),
    },
    nextJokerNumber: 1,
    nextConsumableNumber: 1,
    nextCardNumber: 1,
  };
  startAnte(d, content);
  // The first blind starts right away: there is nothing to weigh before the first shop.
  startBlind(d, content, events);
  return { state: d, events };
}

/** Pure run reducer: never mutates `state`; invalid actions return an error and no state. */
export function runReducer(
  state: RunState,
  action: RunAction,
  content: RunContent = DEFAULT_CONTENT,
): RunResult {
  const goesOn = state.status === 'won' && action.type === 'continueEndless';
  const resolvesCopy = state.bossCopyCards && action.type === 'resolveBossCopy';
  if (state.status !== 'in_progress' && !goesOn && !resolvesCopy)
    return fail('RUN_OVER', 'The run is over');
  const d = toDraft(state);
  const events: RunEvent[] = [];
  const error = apply(d, action, content, events);
  return error ? { ok: false, error } : { ok: true, state: d, events };
}

/** Replays a log from scratch. Throws if an action in the log is rejected. */
export function replayRun(
  log: RunLog,
  content: RunContent = DEFAULT_CONTENT,
): { state: RunState; events: RunEvent[] } {
  const created = createRun(log.seed, log.config, content);
  let state = created.state;
  const events = [...created.events];
  for (const [i, action] of log.actions.entries()) {
    const result = runReducer(state, action, content);
    if (!result.ok) throw new Error(`Action #${i} (${action.type}) rejected: ${result.error.code}`);
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}

/**
 * A saved run may come from before some hand types existed: they start at level 1, never played.
 * Everything else is the same shape (that is what `RUN_STATE_VERSION` promises).
 */
export function upgradeRun(run: RunState): RunState {
  return {
    ...run,
    handLevels: { ...perHand(1), ...run.handLevels },
    handPlays: { ...perHand(0), ...run.handPlays },
  };
}

type RunError = { code: RunErrorCode; message: string };

/** Shop actions that wait while a pack is open (`abandon` never does). */
const PACK_LOCKED: ReadonlySet<RunAction['type']> = new Set([
  'buy',
  'reroll',
  'leaveShop',
  'sellJoker',
  'applyConsumable',
  'sellConsumable',
  'moveJoker',
  'openMidnightPass',
]);

function apply(
  d: Draft,
  action: RunAction,
  content: RunContent,
  events: RunEvent[],
): RunError | null {
  if (action.type === 'resolveBossCopy') {
    if (!d.bossCopyCards) return err('INVALID_PHASE', 'No boss reward is pending');
    const card = d.bossCopyCards.find((option) => option.id === action.cardId);
    if (action.cardId !== undefined && !card) return err('INVALID_CARDS', 'Invalid boss reward');
    if (card) copyToDeck(d, card);
    delete d.bossCopyCards;
    return null;
  }
  if (d.bossCopyCards && action.type !== 'abandon')
    return err('INVALID_PHASE', 'Choose or skip the boss reward first');
  if (d.openPack && PACK_LOCKED.has(action.type))
    return err('PACK_OPEN', 'Pick from the open pack or skip it first');
  switch (action.type) {
    case 'play':
      return play(d, action.cardIds, content, events);
    case 'discard':
      return discard(d, action.cardIds, content, events);
    case 'buy':
      return buy(d, action.offerIndex, content, events);
    case 'sellJoker':
      return sellJoker(d, action.instanceId, content, events);
    case 'applyConsumable':
      return applyConsumable(d, action.instanceId, action.cardIds ?? [], content, events);
    case 'sellConsumable':
      return sellConsumable(d, action.instanceId, content, events);
    case 'moveJoker': {
      const { from, to } = action;
      const valid = (i: number) => Number.isInteger(i) && i >= 0 && i < d.jokers.length;
      if (!valid(from) || !valid(to)) return err('INVALID_JOKER', 'Joker position out of range');
      const [moved] = d.jokers.splice(from, 1);
      d.jokers.splice(to, 0, moved!);
      return null;
    }
    case 'pickFromPack':
      return pickFromPack(d, action.itemIndex, content, events);
    case 'skipPack':
      return skipPack(d, events);
    case 'openMidnightPass':
      return openMidnightPass(d, content, events);
    case 'reroll':
      return reroll(d, content, events);
    case 'sortHand':
      if (d.phase !== 'blind') return err('INVALID_PHASE', 'Not playing a blind');
      d.hand = sortCards(d.hand, action.by);
      return null;
    case 'leaveShop':
      if (d.phase !== 'shop') return err('INVALID_PHASE', 'Not in the shop');
      d.shop = [];
      d.freeRerolls = 0;
      d.phase = 'blindSelect';
      return null;
    case 'startBlind':
      if (d.phase !== 'blindSelect') return err('INVALID_PHASE', 'Not choosing a blind');
      startBlind(d, content, events);
      return null;
    case 'skipBlind':
      return skipBlind(d, content, events);
    case 'continueEndless':
      if (d.status !== 'won') return err('INVALID_PHASE', 'The run is not won yet');
      d.status = 'in_progress';
      d.endless = true;
      nextBlind(d, content, events);
      return null;
    case 'abandon':
      delete d.bossCopyCards;
      d.status = 'abandoned';
      d.phase = 'ended';
      events.push({ type: 'runAbandoned' });
      return null;
  }
}

// ---------------------------------------------------------------- blinds

function play(
  d: Draft,
  cardIds: readonly string[],
  content: RunContent,
  events: RunEvent[],
): RunError | null {
  if (d.phase !== 'blind') return err('INVALID_PHASE', 'Not playing a blind');
  const played = pickFromHand(d, cardIds);
  const maxPlay = maxCardsPlayable(d, content);
  if (!played || played.length > maxPlay)
    return err('INVALID_CARDS', `Select 1 to ${maxPlay} different cards from your hand`);

  const held = d.hand.filter((c) => !played.includes(c));
  const boss = currentBoss(d, content);
  d.handsPlayed += 1;
  d.roundHandsPlayed = (d.roundHandsPlayed ?? (d.previousHand ? 1 : 0)) + 1;
  const firstAfterSkip = d.firstAfterSkip;
  const scoreRng = new SeededRng(d.rng.score);
  const result = scoreHand(
    {
      played,
      held,
      jokers: d.jokers,
      handLevels: d.handLevels,
      handsPlayed: d.handsPlayed,
      roundHandsPlayed: d.roundHandsPlayed,
      handsLeft: d.handsLeft - 1,
      ...(d.previousHand ? { previousHand: d.previousHand } : {}),
      ...(d.firstAfterSkip ? { firstAfterSkip: true } : {}),
      discardsLeft: d.discardsLeft,
      money: d.money,
      ante: d.ante,
      blind: d.blind,
      deckSize: d.deck.length,
      rng: scoreRng,
      ...(boss ? { isDebuffed: debuffRule(boss) } : {}),
    },
    content,
  );
  d.rng.score = scoreRng.getState();
  d.previousHand = result.handType;
  delete d.firstAfterSkip;
  d.handPlays[result.handType] += 1;
  d.jokers = [...result.jokers];
  d.money += result.money;
  const bossCost = Math.min(boss?.handCost ?? 0, d.money);
  d.money -= bossCost;
  d.roundScore += result.score;
  d.bestHandScore = Math.max(d.bestHandScore, result.score);
  d.handsLeft -= 1;
  d.hand = held;
  events.push({
    type: 'handScored',
    handType: result.handType,
    playedIds: played.map((c) => c.id),
    scoringIds: result.scoringCards.map((c) => c.id),
    steps: result.steps,
    chips: result.chips,
    mult: result.mult,
    score: result.score,
    roundScore: d.roundScore,
    ...(bossCost > 0 ? { bossCost } : {}),
  });

  if (d.roundScore >= d.target) {
    if (firstAfterSkip && d.roundHandsPlayed === 1 && d.config.unlockedJokers && !d.midnightPass)
      d.midnightPass = 'available';
    if (
      d.blind === 'boss' &&
      d.jokers.some(
        (joker) => content.jokers.find((def) => def.id === joker.jokerId)?.copiesBossCard,
      )
    ) {
      const cards = result.scoringCards.filter((card) => !boss || !debuffRule(boss)(card));
      if (cards.length > 0) d.bossCopyCards = cards;
    }
    winRound(d, result.handType, content, events);
  } else {
    draw(d, events);
    if (d.hand.length === 0 || (d.handsLeft === 0 && !grantLastChance(d, content, events)))
      loseRun(d, events);
  }
  return null;
}

function discard(
  d: Draft,
  cardIds: readonly string[],
  content: RunContent,
  events: RunEvent[],
): RunError | null {
  if (d.phase !== 'blind') return err('INVALID_PHASE', 'Not playing a blind');
  if (d.discardsLeft <= 0) return err('NO_DISCARDS_LEFT', 'No discards left');
  const discarded = pickFromHand(d, cardIds);
  if (!discarded)
    return err(
      'INVALID_CARDS',
      `Select 1 to ${d.config.maxCardsPerAction} different cards from your hand`,
    );
  d.discardsLeft -= 1;
  if (discarded.some((card) => card.seal)) d.discardedSeal = true;
  d.hand = d.hand.filter((c) => !discarded.includes(c));
  events.push({ type: 'discarded', cardIds: discarded.map((c) => c.id) });
  for (const { card, seal } of activeSeals(d, discarded, content)) {
    if (!seal.discardMoney) continue;
    d.money += seal.discardMoney;
    events.push({
      type: 'sealTriggered',
      cardId: card.id,
      seal: seal.id,
      money: seal.discardMoney,
    });
  }
  runRunHook(d, content, events, 'onDiscard', (def, self) =>
    def.onDiscard?.(self, {
      discarded,
      handsPlayed: d.handsPlayed,
      money: d.money,
      blindNumber: (d.ante - 1) * BLIND_ORDER.length + BLIND_ORDER.indexOf(d.blind),
    }),
  );
  draw(d, events);
  loseIfNoCards(d, events);
  return null;
}

/** The seals of these cards that work right now: a boss that debuffs a card turns its seal off. */
function activeSeals(d: Draft, cards: readonly RunCard[], content: RunContent) {
  const boss = currentBoss(d, content);
  const debuffed = boss ? debuffRule(boss) : () => false;
  return cards.flatMap((card) => {
    const seal = card.seal ? content.seals.find((s) => s.id === card.seal) : undefined;
    return seal && !debuffed(card) ? [{ card, seal }] : [];
  });
}

function winRound(d: Draft, handType: RunHand, content: RunContent, events: RunEvent[]): void {
  const { config } = d;
  for (const { card, seal } of activeSeals(d, d.hand, content)) {
    const consumableId = `study_${handType}`;
    if (!seal.studyOnWin || !findConsumable(consumableId, content)) continue;
    if (d.consumables.length >= config.consumableSlots) break;
    d.consumables.push({ instanceId: `c${d.nextConsumableNumber++}`, consumableId });
    events.push({ type: 'sealTriggered', cardId: card.id, seal: seal.id, consumableId });
  }
  runRunHook(d, content, events, 'onRoundEnd', (def, self) =>
    def.onRoundEnd?.(self, {
      blind: d.blind,
      handsLeft: d.handsLeft,
      discardsLeft: d.discardsLeft,
      money: d.money,
    }),
  );
  const blindReward = config.blindReward[d.blind];
  const handsLeftBonus = d.handsLeft * config.moneyPerHandLeft;
  const interest = Math.min(Math.floor(d.money / config.interestStep), config.interestCap);
  d.money += blindReward + handsLeftBonus + interest;
  events.push({ type: 'roundWon', blindReward, handsLeftBonus, interest, money: d.money });

  if (d.blind === 'boss' && d.ante === config.antes && !d.endless) {
    d.status = 'won';
    d.phase = 'ended';
    events.push({ type: 'runWon' });
    return;
  }
  nextBlind(d, content, events);
}

/** Moves on to the next blind (or ante) and opens the shop before it. */
function nextBlind(d: Draft, content: RunContent, events: RunEvent[]): void {
  if (d.blind === 'boss') {
    d.ante += 1;
    d.blind = 'small';
    startAnte(d, content);
  } else {
    d.blind = BLIND_ORDER[BLIND_ORDER.indexOf(d.blind) + 1]!;
  }
  openShop(d, content, events);
}

function startBlind(d: Draft, content: RunContent, events: RunEvent[]): void {
  const { config } = d;
  d.phase = 'blind';
  const boss = currentBoss(d, content);
  d.target = blindTarget(d, d.blind, content);
  d.roundScore = 0;
  delete d.previousHand;
  delete d.roundHandsPlayed;
  delete d.discardedSeal;
  // Jokers that prepare the blind, in slot order. Deltas add up on top of the boss rule and the
  // floors apply once at the end, so a boss plus a negative joker still leaves a playable blind.
  let hands = config.hands + (boss?.handsDelta ?? 0);
  let discards = config.discards + (boss?.discardsDelta ?? 0);
  let handSize = config.handSize + (boss?.handSizeDelta ?? 0);
  for (const joker of d.jokers) {
    const effect = content.jokers
      .find((j) => j.id === joker.jokerId)
      ?.onBlindStart?.(joker, { ante: d.ante, blind: d.blind });
    if (!effect) continue;
    hands += effect.hands ?? 0;
    discards += effect.discards ?? 0;
    handSize += effect.handSize ?? 0;
    events.push({
      type: 'jokerTriggered',
      instanceId: joker.instanceId,
      hook: 'onBlindStart',
      effect,
    });
  }
  if (boss)
    usePendingTags(d, content, events, (effect) => {
      if (effect.op !== 'bossBoost') return false;
      hands += effect.hands;
      discards += effect.discards;
      return true;
    });
  d.handsLeft = config.challenge === 'one_hand' ? 1 : Math.max(1, hands);
  d.discardsLeft = Math.max(0, discards);
  d.handSize = Math.max(1, handSize);
  const rng = new SeededRng(d.rng.deck);
  d.drawPile = shuffleDeck(rng, d.deck);
  d.rng.deck = rng.getState();
  d.hand = [];
  events.push({
    type: 'blindStarted',
    ante: d.ante,
    blind: d.blind,
    target: d.target,
    bossId: boss?.id ?? null,
  });
  draw(d, events);
}

/** Draws what an ante has in store: its boss and the tags for skipping its small and big blinds. */
function startAnte(d: Draft, content: RunContent): void {
  pickBoss(d, content);
  const rng = new SeededRng(d.rng.tag);
  const [small, big] = drawDistinct(rng, content.tags, 2);
  d.blindTags = { small: small?.id ?? null, big: big?.id ?? null };
  d.rng.tag = rng.getState();
}

function skipBlind(d: Draft, content: RunContent, events: RunEvent[]): RunError | null {
  if (d.phase !== 'blindSelect') return err('INVALID_PHASE', 'Not choosing a blind');
  if (d.blind === 'boss') return err('CANNOT_SKIP', 'The boss blind cannot be skipped');
  const tagId = d.blindTags[d.blind];
  d.firstAfterSkip = true;
  events.push({ type: 'blindSkipped', ante: d.ante, blind: d.blind, tagId });
  d.blind = BLIND_ORDER[BLIND_ORDER.indexOf(d.blind) + 1]!;
  if (tagId === null) return null;
  d.tags.push(tagId);
  // The ones that pay at once; the rest stay in `d.tags`.
  usePendingTags(d, content, events, (effect) => {
    switch (effect.op) {
      case 'gainMoney':
        d.money += effect.amount;
        return true;
      case 'levelUpMostPlayed':
        d.handLevels[mostPlayedHand(d)] += effect.levels;
        return true;
      default:
        return false;
    }
  });
  return null;
}

/**
 * Offers every waiting tag, oldest first, to `apply`; the ones it takes (returns true) are spent.
 * Each moment of the run (skip, shop, boss) applies its own operations and leaves the rest.
 */
function usePendingTags(
  d: Draft,
  content: RunContent,
  events: RunEvent[],
  apply: (effect: TagEffect) => boolean,
): void {
  d.tags = d.tags.filter((id) => {
    const tag = content.tags.find((t) => t.id === id);
    if (!tag || !apply(tag.effect)) return true;
    events.push({ type: 'tagUsed', tagId: id });
    return false;
  });
}

function pickBoss(d: Draft, content: RunContent): void {
  const rng = new SeededRng(d.rng.boss);
  // The last ante (and every 8th one in endless mode) gets a final boss, the others a regular
  // one; with none of the wanted tier, any boss will do (content without tiers keeps working).
  const wanted = d.ante % d.config.antes === 0 ? 'final' : 'regular';
  const ofTier = content.bosses.filter((b) => (b.tier ?? 'regular') === wanted);
  const pool = ofTier.length > 0 ? ofTier : content.bosses;
  d.bossId = pool[nextInt(rng, pool.length)]!.id;
  d.rng.boss = rng.getState();
}

function draw(d: Draft, events: RunEvent[]): void {
  const drawn = d.drawPile.splice(0, Math.max(0, d.handSize - d.hand.length));
  d.hand.push(...drawn);
  if (drawn.length > 0) events.push({ type: 'cardsDrawn', cardIds: drawn.map((c) => c.id) });
}

function loseRun(d: Draft, events: RunEvent[]): void {
  d.status = 'lost';
  d.phase = 'ended';
  events.push({ type: 'runLost' });
}

function grantLastChance(d: Draft, content: RunContent, events: RunEvent[]): boolean {
  if (d.config.challenge === 'one_hand') return false;
  if (d.lastChanceUsed) return false;
  const joker = d.jokers.find((instance) =>
    content.jokers.some((def) => def.id === instance.jokerId && def.grantsLastChance),
  );
  if (!joker) return false;
  d.lastChanceUsed = true;
  d.handsLeft = 1;
  events.push({ type: 'lastChanceGranted', instanceId: joker.instanceId });
  return true;
}

/** Call right after `draw`: an empty hand with nothing left to draw can never play again. */
function loseIfNoCards(d: Draft, events: RunEvent[]): void {
  if (d.hand.length === 0) loseRun(d, events);
}

/** The hand cards for `cardIds`, in that order, or null if the selection is invalid. */
function pickFromHand(d: Draft, cardIds: readonly string[]): RunCard[] | null {
  if (
    cardIds.length < 1 ||
    cardIds.length > d.config.maxCardsPerAction ||
    new Set(cardIds).size !== cardIds.length
  )
    return null;
  const cards = cardIds.map((id) => d.hand.find((c) => c.id === id));
  return cards.every((c) => c !== undefined) ? (cards as RunCard[]) : null;
}

// ---------------------------------------------------------------- shop

/**
 * Random jokers (not owned, no repeats), then distinct consumables. The jokers are drawn first so
 * the shop sub-stream order of the jokers never moves (saved seeds rely on it).
 */
/** The study of a secret hand is only for whoever already played that hand in this run. */
function availableConsumables(d: Draft, content: RunContent): ConsumableDefinition[] {
  return content.consumables.filter((c) =>
    c.ops.every(
      (op) => op.op !== 'levelUpHand' || !isSecretHand(op.hand) || d.handPlays[op.hand] > 0,
    ),
  );
}

function jokerAvailable(joker: JokerDefinition, config: RunConfig, midnight = false): boolean {
  if (joker.midnightOnly && !midnight) return false;
  if (joker.fairExpansion && !config.unlockedJokers) return false;
  if (config.challenge === 'one_hand' && joker.grantsLastChance) return false;
  return !joker.unlock || (config.unlockedJokers?.includes(joker.id) ?? false);
}

export function midnightPassChoices(
  state: Pick<RunState, 'config' | 'shop' | 'jokers' | 'midnightPass' | 'seed'>,
  content: RunContent = DEFAULT_CONTENT,
): readonly JokerDefinition[] {
  if (state.midnightPass !== 'available') return [];
  const taken = new Set(state.jokers.map((joker) => joker.jokerId));
  for (const offer of state.shop)
    if (offer.kind === 'joker' && !offer.sold) taken.add(offer.jokerId);
  const pool = content.jokers.filter(
    (joker) =>
      joker.rarity === 'legendary' &&
      !taken.has(joker.id) &&
      jokerAvailable(joker, state.config, true),
  );
  return drawDistinct(SeededRng.fromSeed(state.seed, MIDNIGHT_PASS_ID), pool, 2);
}

function openMidnightPass(d: Draft, content: RunContent, events: RunEvent[]): RunError | null {
  if (d.phase !== 'shop') return err('INVALID_PHASE', 'The pass is redeemed in the shop');
  const choices = midnightPassChoices(d, content);
  if (choices.length === 0) return err('INVALID_OFFER', 'There are no eligible legendary jokers');
  if (!jokerFits(d, undefined, content)) return err('NO_JOKER_SLOT', 'All joker slots are full');
  const items = choices.map((joker) => ({
    kind: 'joker' as const,
    jokerId: joker.id,
    taken: false,
  }));
  d.midnightPass = 'spent';
  d.openPack = { packId: MIDNIGHT_PASS_ID, items, picksLeft: 1 };
  events.push({ type: 'packOpened', packId: MIDNIGHT_PASS_ID, items });
  return null;
}

function rollOffers(d: Draft, content: RunContent): ShopOffer[] {
  const rng = new SeededRng(d.rng.shop);
  const owned = new Set(d.jokers.map((j) => j.jokerId));
  const pool = content.jokers.filter((j) => !owned.has(j.id) && jokerAvailable(j, d.config));
  const offers: ShopOffer[] = [];
  for (const joker of drawJokers(rng, pool, d.config.shopJokerOffers, d.config.rarityWeights))
    offers.push({ kind: 'joker', jokerId: joker.id, price: joker.cost, sold: false });
  const consumablePool = availableConsumables(d, content);
  for (let i = 0; i < d.config.shopConsumableOffers && consumablePool.length > 0; i++) {
    const [consumable] = consumablePool.splice(nextInt(rng, consumablePool.length), 1);
    offers.push({
      kind: 'consumable',
      consumableId: consumable!.id,
      price: consumable!.cost,
      sold: false,
    });
  }
  // Editions come last, after every other draw of this visit, so they never move which cards
  // are offered (only what the next visit or reroll draws).
  if (d.config.editionOneIn > 0 && content.editions.length > 0) {
    for (const [i, offer] of offers.entries()) {
      if (offer.kind !== 'joker' || nextInt(rng, d.config.editionOneIn) !== 0) continue;
      const edition = content.editions[nextInt(rng, content.editions.length)]!;
      offers[i] = { ...offer, edition: edition.id, price: offer.price + edition.cost };
    }
  }
  d.rng.shop = rng.getState();
  return offers;
}

/**
 * Distinct packs, then vouchers not bought yet, from the pack sub-stream. Rolled once per shop
 * visit: a reroll keeps them.
 */
function rollLootOffers(d: Draft, content: RunContent): ShopOffer[] {
  const rng = new SeededRng(d.rng.pack);
  const offers: ShopOffer[] = [];
  const packPool = [...content.packs];
  for (let i = 0; i < d.config.shopPackOffers && packPool.length > 0; i++) {
    const [pack] = packPool.splice(nextInt(rng, packPool.length), 1);
    offers.push({ kind: 'pack', packId: pack!.id, price: pack!.cost, sold: false });
  }
  const voucherPool = content.vouchers.filter(
    (v) =>
      !d.vouchers.includes(v.id) &&
      (d.config.challenge !== 'one_hand' || !v.modifiers.some(({ key }) => key === 'hands')),
  );
  for (let i = 0; i < d.config.shopVoucherOffers && voucherPool.length > 0; i++) {
    const [voucher] = voucherPool.splice(nextInt(rng, voucherPool.length), 1);
    offers.push({ kind: 'voucher', voucherId: voucher!.id, price: voucher!.cost, sold: false });
  }
  d.rng.pack = rng.getState();
  return offers;
}

function openShop(d: Draft, content: RunContent, events: RunEvent[]): void {
  d.shop = [...rollOffers(d, content), ...rollLootOffers(d, content)];
  d.rerollCost = d.config.rerollBaseCost;
  d.freeRerolls = 0;
  d.phase = 'shop';
  usePendingTags(d, content, events, (effect) => applyShopTag(d, effect, content));
  const offers = [...d.shop];
  events.push({ type: 'shopOpened', offers });
  runRunHook(d, content, events, 'onShopEnter', (def, self) =>
    def.onShopEnter?.(self, { money: d.money }),
  );
}

/** The shop tags, on the offers just rolled. Returns whether the tag was spent. */
function applyShopTag(d: Draft, effect: TagEffect, content: RunContent): boolean {
  switch (effect.op) {
    case 'freeRerolls':
      d.freeRerolls += effect.count;
      return true;
    case 'freePack':
      if (!content.packs.some((p) => p.id === effect.packId)) return false;
      d.shop.push({ kind: 'pack', packId: effect.packId, price: 0, sold: false });
      return true;
    case 'shopDiscount':
      d.shop = d.shop.map((offer) => ({
        ...offer,
        price: Math.ceil((offer.price * (100 - effect.percent)) / 100),
      }));
      return true;
    case 'jokerEdition': {
      const index = d.shop.findIndex((o) => o.kind === 'joker' && !o.edition);
      const offer = d.shop[index];
      if (offer?.kind !== 'joker' || content.editions.length === 0) return false;
      const rng = new SeededRng(d.rng.tag);
      const edition = content.editions[nextInt(rng, content.editions.length)]!;
      d.rng.tag = rng.getState();
      d.shop[index] = { ...offer, edition: edition.id };
      return true;
    }
    default:
      return false;
  }
}

function buy(
  d: Draft,
  offerIndex: number,
  content: RunContent,
  events: RunEvent[],
): RunError | null {
  if (d.phase !== 'shop') return err('INVALID_PHASE', 'Not in the shop');
  const offer = d.shop[offerIndex];
  if (!offer || offer.sold) return err('INVALID_OFFER', 'No such offer');
  const price = shopOfferPrice(d, offer, content);
  if (d.money < price) return err('NOT_ENOUGH_MONEY', 'Not enough money');
  let opened: { packId: string; items: PackItem[] } | null = null;
  if (offer.kind === 'voucher') {
    const voucher = content.vouchers.find((v) => v.id === offer.voucherId);
    if (!voucher) return err('INVALID_OFFER', 'Unknown voucher');
    applyVoucher(d, voucher);
  } else if (offer.kind === 'pack') {
    const pack = content.packs.find((p) => p.id === offer.packId);
    if (!pack) return err('INVALID_OFFER', 'Unknown pack');
    if (pack.kind === 'joker' && d.jokers.length >= jokerSlotsFor(d, content))
      return err('NO_JOKER_SLOT', 'All joker slots are full');
    if (pack.kind === 'consumable' && d.consumables.length >= d.config.consumableSlots)
      return err('NO_CONSUMABLE_SLOT', 'All consumable slots are full');
    const items = rollPackItems(d, pack, content);
    if (items.length === 0) return err('INVALID_OFFER', 'This pack has nothing to offer');
    d.openPack = {
      packId: pack.id,
      items: items.map((item) => ({ ...item, taken: false })),
      picksLeft: Math.min(pack.picks, items.length),
    };
    opened = { packId: pack.id, items };
  } else if (offer.kind === 'consumable') {
    if (d.consumables.length >= d.config.consumableSlots)
      return err('NO_CONSUMABLE_SLOT', 'All consumable slots are full');
    d.consumables.push({
      instanceId: `c${d.nextConsumableNumber++}`,
      consumableId: offer.consumableId,
    });
  } else {
    if (!jokerFits(d, offer.edition, content))
      return err('NO_JOKER_SLOT', 'All joker slots are full');
    const def = content.jokers.find((j) => j.id === offer.jokerId);
    d.jokers.push({
      instanceId: `j${d.nextJokerNumber++}`,
      jokerId: offer.jokerId,
      state: { ...def?.initialState },
      ...(offer.edition ? { edition: offer.edition } : {}),
    });
  }
  d.money -= price;
  d.shop[offerIndex] = { ...offer, sold: true };
  events.push({ type: 'bought', offerIndex, money: d.money });
  if (offer.kind === 'voucher') events.push({ type: 'voucherBought', voucherId: offer.voucherId });
  if (opened) events.push({ type: 'packOpened', ...opened });
  return null;
}

// ---------------------------------------------------------------- packs

/**
 * Up to `count` distinct jokers from `pool`. Each draw picks a rarity first, by `weights` among the
 * rarities still in the pool (so 22 commons do not outweigh 3 legendaries), then a joker of that
 * rarity uniformly. At most one legendary per draw: once one is taken the others leave the pool.
 * If every weight is 0 the draw is uniform over the pool. Two `nextInt` per joker drawn (one when
 * the weights are all 0).
 */
export function drawJokers(
  rng: Rng,
  pool: readonly JokerDefinition[],
  count: number,
  weights: Readonly<Record<Rarity, number>>,
): JokerDefinition[] {
  let rest = [...pool];
  const drawn: JokerDefinition[] = [];
  const weightOf = (rarity: Rarity) => Math.max(0, weights[rarity] ?? 0);
  for (let i = 0; i < count && rest.length > 0; i++) {
    const rarities = [...new Set(rest.map((j) => j.rarity))];
    const total = rarities.reduce((sum, r) => sum + weightOf(r), 0);
    let candidates = rest;
    if (total > 0) {
      let roll = nextInt(rng, total);
      const rarity = rarities.find((r) => (roll -= weightOf(r)) < 0)!;
      candidates = rest.filter((j) => j.rarity === rarity);
    }
    const joker = candidates[nextInt(rng, candidates.length)]!;
    rest = rest.filter((j) => j !== joker);
    drawn.push(joker);
    if (joker.rarity === 'legendary') rest = rest.filter((j) => j.rarity !== 'legendary');
  }
  return drawn;
}

/** Up to `count` distinct entries of `pool`, drawn at random. */
function drawDistinct<T>(rng: Rng, pool: readonly T[], count: number): T[] {
  const rest = [...pool];
  const drawn: T[] = [];
  for (let i = 0; i < count && rest.length > 0; i++)
    drawn.push(rest.splice(nextInt(rng, rest.length), 1)[0]!);
  return drawn;
}

/**
 * The options of a freshly opened pack, drawn from the pack sub-stream: one `switch` on the pack
 * kind, never on a pack id. Fewer than `size` when the catalog has fewer candidates.
 */
function rollPackItems(d: Draft, pack: PackDefinition, content: RunContent): PackItem[] {
  const rng = new SeededRng(d.rng.pack);
  let items: PackItem[];
  switch (pack.kind) {
    case 'joker': {
      // Not owned and not on sale in the shop either: buying a joker the pack also offered
      // would own it twice.
      const taken = new Set(d.jokers.map((j) => j.jokerId));
      for (const offer of d.shop)
        if (offer.kind === 'joker' && !offer.sold) taken.add(offer.jokerId);
      const pool = content.jokers.filter((j) => !taken.has(j.id) && jokerAvailable(j, d.config));
      items = drawJokers(rng, pool, pack.size, d.config.rarityWeights).map((j) => ({
        kind: 'joker',
        jokerId: j.id,
      }));
      break;
    }
    case 'consumable':
      items = drawDistinct(rng, availableConsumables(d, content), pack.size).map((c) => ({
        kind: 'consumable',
        consumableId: c.id,
      }));
      break;
    case 'card': {
      const faces = SUITS.flatMap((suit) => RANKS.map((rank) => ({ suit, rank })));
      items =
        content.enhancements.length === 0
          ? []
          : drawDistinct(rng, faces, pack.size).map((face) => ({
              kind: 'card',
              ...face,
              enhancement: content.enhancements[nextInt(rng, content.enhancements.length)]!.id,
            }));
      break;
    }
    default:
      return unreachable(pack.kind);
  }
  d.rng.pack = rng.getState();
  return items;
}

/** Takes one option of the open pack. Fails without changing anything (the draft is dropped). */
function pickFromPack(
  d: Draft,
  itemIndex: number,
  content: RunContent,
  events: RunEvent[],
): RunError | null {
  const open = d.openPack;
  if (!open) return err('NO_PACK_OPEN', 'There is no open pack');
  const item = open.items[itemIndex];
  if (!item || item.taken) return err('INVALID_PACK_ITEM', 'No such option');
  switch (item.kind) {
    case 'joker': {
      if (d.jokers.length >= jokerSlotsFor(d, content))
        return err('NO_JOKER_SLOT', 'All joker slots are full');
      const def = content.jokers.find((j) => j.id === item.jokerId);
      d.jokers.push({
        instanceId: `j${d.nextJokerNumber++}`,
        jokerId: item.jokerId,
        state: { ...def?.initialState },
      });
      break;
    }
    case 'consumable':
      if (d.consumables.length >= d.config.consumableSlots)
        return err('NO_CONSUMABLE_SLOT', 'All consumable slots are full');
      d.consumables.push({
        instanceId: `c${d.nextConsumableNumber++}`,
        consumableId: item.consumableId,
      });
      break;
    case 'card':
      d.deck = [
        ...d.deck,
        {
          id: `x${d.nextCardNumber++}`,
          suit: item.suit,
          rank: item.rank,
          enhancement: item.enhancement,
        },
      ];
      break;
    default:
      return unreachable(item);
  }
  const items = open.items.map((it, i) => (i === itemIndex ? { ...it, taken: true } : it));
  const picksLeft = open.picksLeft - 1;
  d.openPack =
    picksLeft <= 0 || items.every((it) => it.taken) ? null : { ...open, items, picksLeft };
  events.push({ type: 'packPicked', itemIndex });
  return null;
}

function skipPack(d: Draft, events: RunEvent[]): RunError | null {
  if (!d.openPack) return err('NO_PACK_OPEN', 'There is no open pack');
  d.openPack = null;
  events.push({ type: 'packSkipped' });
  return null;
}

/**
 * The single interpreter of voucher modifiers: adds each `delta` to its config number (never below
 * 0) on a new config object. The config in `RunState` is shared with earlier states.
 */
function applyVoucher(d: Draft, voucher: VoucherDefinition): void {
  for (const { key, delta } of voucher.modifiers) {
    d.config = { ...d.config, [key]: Math.max(0, d.config[key] + delta) };
    if (key === 'rerollBaseCost') d.rerollCost = Math.max(0, d.rerollCost + delta);
  }
  d.vouchers.push(voucher.id);
}

function reroll(d: Draft, content: RunContent, events: RunEvent[]): RunError | null {
  if (d.phase !== 'shop') return err('INVALID_PHASE', 'Not in the shop');
  const cost = nextRerollCost(d);
  if (d.money < cost) return err('NOT_ENOUGH_MONEY', 'Not enough money');
  d.money -= cost;
  if (d.freeRerolls > 0) d.freeRerolls -= 1;
  else d.rerollCost += d.config.rerollCostStep;
  d.shop = [
    ...rollOffers(d, content),
    ...d.shop.filter((o) => o.kind === 'pack' || o.kind === 'voucher'),
  ];
  events.push({
    type: 'shopRerolled',
    offers: d.shop,
    money: d.money,
    nextCost: nextRerollCost(d),
  });
  return null;
}

function sellJoker(
  d: Draft,
  instanceId: string,
  content: RunContent,
  events: RunEvent[],
): RunError | null {
  if (d.phase !== 'shop') return err('INVALID_PHASE', 'Jokers are sold in the shop');
  const index = d.jokers.findIndex((j) => j.instanceId === instanceId);
  if (index === -1) return err('INVALID_JOKER', 'No such joker');
  const value = jokerSellValue(d.jokers[index]!, content);
  d.jokers.splice(index, 1);
  d.lastJokerSaleAt = d.handsPlayed;
  d.jokers = d.jokers.map((joker) =>
    content.jokers.find((def) => def.id === joker.jokerId)?.chargesOnSale
      ? { ...joker, state: { ...joker.state, soldAt: d.handsPlayed } }
      : joker,
  );
  d.money += value;
  events.push({ type: 'jokerSold', instanceId, money: d.money });
  return null;
}

// ---------------------------------------------------------------- consumables

/**
 * Uses a consumable from the inventory. Consumables without targets work in the shop and in a
 * blind; those that ask for cards only work in a blind, on cards from the hand. On error the
 * caller discards the draft, so a failed operation never leaks a change.
 */
function applyConsumable(
  d: Draft,
  instanceId: string,
  cardIds: readonly string[],
  content: RunContent,
  events: RunEvent[],
): RunError | null {
  const index = d.consumables.findIndex((c) => c.instanceId === instanceId);
  const instance = d.consumables[index];
  if (!instance) return err('INVALID_CONSUMABLE', 'No such consumable');
  const def = findConsumable(instance.consumableId, content);
  if (!def) return err('INVALID_CONSUMABLE', 'Unknown consumable');

  if (def.targets === null) {
    if (cardIds.length > 0) return err('INVALID_CARDS', 'This consumable takes no cards');
  } else {
    if (d.phase !== 'blind') return err('INVALID_PHASE', 'This consumable needs cards from a hand');
    const { min, max } = def.targets;
    if (
      cardIds.length < min ||
      cardIds.length > max ||
      new Set(cardIds).size !== cardIds.length ||
      !cardIds.every((id) => d.hand.some((c) => c.id === id))
    )
      return err(
        'INVALID_CARDS',
        min === max
          ? `Select exactly ${min} ${min === 1 ? 'card' : 'different cards'} from your hand`
          : `Select ${min} to ${max} different cards from your hand`,
      );
  }

  // The event goes first so that events of the operations (cards drawn) follow it.
  d.consumables.splice(index, 1);
  events.push({ type: 'consumableUsed', instanceId, consumableId: def.id, cardIds: [...cardIds] });
  for (const op of def.ops) {
    const error = applyOp(d, op, cardIds, content, events);
    if (error) return error;
  }
  return null;
}

/** The single interpreter of consumable operations: switches on `op.op` only, never on an id. */
function applyOp(
  d: Draft,
  op: ConsumableOp,
  targetIds: readonly string[],
  content: RunContent,
  events: RunEvent[],
): RunError | null {
  switch (op.op) {
    case 'levelUpHand':
      d.handLevels[op.hand] += 1;
      return null;
    case 'enhanceCards':
      if (!content.enhancements.some((e) => e.id === op.enhancement))
        return err('INVALID_CONSUMABLE', 'Unknown enhancement');
      return replaceCards(d, targetIds, (card) => ({ ...card, enhancement: op.enhancement }));
    case 'sealCards':
      if (!content.seals.some((s) => s.id === op.seal))
        return err('INVALID_CONSUMABLE', 'Unknown seal');
      return replaceCards(d, targetIds, (card) => ({ ...card, seal: op.seal }));
    case 'changeSuit':
      return replaceCards(d, targetIds, (card) => ({ ...card, suit: op.suit }));
    case 'shiftRank':
      return replaceCards(d, targetIds, (card) => {
        const rank = card.rank + op.delta;
        return (RANKS as readonly number[]).includes(rank) ? { ...card, rank: rank as Rank } : null;
      });
    case 'destroyCards':
      return destroyCards(d, targetIds, events);
    case 'duplicateCard':
      return duplicateCards(d, targetIds);
    default:
      return unreachable(op);
  }
}

/**
 * Swaps each target for its changed copy (same `id`) in the hand and in the deck, so the change
 * lasts for the rest of the run. `change` returns null when the card cannot take it; nothing is
 * replaced then.
 */
function replaceCards(
  d: Draft,
  ids: readonly string[],
  change: (card: RunCard) => RunCard | null,
): RunError | null {
  const changed = new Map<string, RunCard>();
  for (const id of ids) {
    const card = d.hand.find((c) => c.id === id);
    const next = card ? change(card) : null;
    if (!next) return err('INVALID_CARDS', 'A selected card cannot take that change');
    changed.set(id, next);
  }
  const swap = (card: RunCard) => changed.get(card.id) ?? card;
  d.hand = d.hand.map(swap);
  d.deck = d.deck.map(swap);
  return null;
}

/** Removes the targets from the hand and the deck for good, then refills the hand. */
function destroyCards(d: Draft, ids: readonly string[], events: RunEvent[]): RunError | null {
  if (d.deck.length - ids.length < d.config.minDeckSize)
    return err('INVALID_CARDS', `The deck cannot go below ${d.config.minDeckSize} cards`);
  const gone = new Set(ids);
  const kept = d.hand.filter((c) => !gone.has(c.id)).length;
  if (kept + Math.min(d.drawPile.length, Math.max(0, d.handSize - kept)) === 0)
    return err('WOULD_EMPTY_HAND', 'Destroying these cards would leave your hand empty');
  d.hand = d.hand.filter((c) => !gone.has(c.id));
  d.deck = d.deck.filter((c) => !gone.has(c.id));
  draw(d, events);
  return null;
}

/**
 * Adds a copy of each target (same rank, suit, enhancement and seal, new id `x<n>`) to the end of the
 * deck and of the hand. The hand may end up one card over `handSize` until cards leave it.
 */
function duplicateCards(d: Draft, ids: readonly string[]): RunError | null {
  for (const id of ids) {
    const card = d.hand.find((c) => c.id === id);
    if (!card) return err('INVALID_CARDS', 'A selected card is not in your hand');
    d.hand.push(copyToDeck(d, card));
  }
  return null;
}

function copyToDeck(d: Draft, card: RunCard): RunCard {
  const copy = { ...card, id: `x${d.nextCardNumber++}` };
  d.deck = [...d.deck, copy];
  return copy;
}

function sellConsumable(
  d: Draft,
  instanceId: string,
  content: RunContent,
  events: RunEvent[],
): RunError | null {
  const index = d.consumables.findIndex((c) => c.instanceId === instanceId);
  if (index === -1) return err('INVALID_CONSUMABLE', 'No such consumable');
  d.money += consumableSellValue(d.consumables[index]!, content);
  d.consumables.splice(index, 1);
  events.push({ type: 'consumableSold', instanceId, money: d.money });
  return null;
}

// ---------------------------------------------------------------- helpers

export function findConsumable(
  id: string,
  content: RunContent = DEFAULT_CONTENT,
): ConsumableDefinition | undefined {
  return content.consumables.find((c) => c.id === id);
}

/** Money you get for selling a consumable: half its price, rounded down, at least $1. */
export function consumableSellValue(
  consumable: ConsumableInstance,
  content: RunContent = DEFAULT_CONTENT,
): number {
  const cost = findConsumable(consumable.consumableId, content)?.cost ?? 2;
  return Math.max(1, Math.floor(cost / 2));
}

/**
 * Money you get for selling a joker: half what it cost in the shop (its edition's surcharge
 * included), rounded down, at least $1.
 */
export function jokerSellValue(
  joker: JokerInstance,
  content: RunContent = DEFAULT_CONTENT,
): number {
  const base = content.jokers.find((j) => j.id === joker.jokerId)?.cost ?? 2;
  const surcharge = content.editions.find((e) => e.id === joker.edition)?.cost ?? 0;
  return Math.max(1, Math.floor((base + surcharge) / 2));
}

/**
 * Is there room for one more joker with this edition? An edition that opens slots (`ample`) brings
 * its own, so it fits a full rail.
 */
export function jokerFits(
  state: Pick<RunState, 'config' | 'jokers'>,
  edition?: string,
  content: RunContent = DEFAULT_CONTENT,
): boolean {
  const own = content.editions.find((e) => e.id === edition)?.extraJokerSlots ?? 0;
  return state.jokers.length < jokerSlotsFor(state, content) + own;
}

/** Joker slots in use right now: the config's plus those opened by the editions of owned jokers. */
export function jokerSlotsFor(
  state: Pick<RunState, 'config' | 'jokers'>,
  content: RunContent = DEFAULT_CONTENT,
): number {
  const extra = state.jokers.reduce(
    (sum, joker) =>
      sum + (content.editions.find((e) => e.id === joker.edition)?.extraJokerSlots ?? 0),
    0,
  );
  return state.config.jokerSlots + extra;
}

/**
 * How many cards a play may have right now: the config limit, lowered by a boss rule on the boss
 * blind. The UI reads this instead of computing it.
 */
export function maxCardsPlayable(
  state: RunState | Draft,
  content: RunContent = DEFAULT_CONTENT,
): number {
  const cap = currentBoss(state, content)?.maxCardsPlayed;
  return cap === undefined
    ? state.config.maxCardsPerAction
    : Math.min(state.config.maxCardsPerAction, cap);
}

/** What the next reroll costs: $0 while there are free ones left. */
/** The price shown and paid now. Free packs do not spend the first-paid-pack discount. */
export function shopOfferPrice(
  state: Pick<RunState, 'shop' | 'jokers'>,
  offer: ShopOffer,
  content: RunContent = DEFAULT_CONTENT,
): number {
  if (offer.kind !== 'pack' || offer.sold || offer.price === 0) return offer.price;
  if (state.shop.some((item) => item.kind === 'pack' && item.sold && item.price > 0))
    return offer.price;
  const discount = state.jokers.reduce((highest, joker) => {
    const amount = content.jokers.find((def) => def.id === joker.jokerId)?.firstPackDiscount ?? 0;
    return Math.max(highest, amount);
  }, 0);
  return Math.max(0, offer.price - discount);
}

export function nextRerollCost(state: Pick<RunState, 'rerollCost' | 'freeRerolls'>): number {
  return state.freeRerolls > 0 ? 0 : state.rerollCost;
}

/** The hand type played most often in the run; a tie goes to the stronger hand. */
export function mostPlayedHand(state: Pick<RunState, 'handPlays'>): RunHand {
  // Weakest first, so on a tie the later (stronger) hand wins.
  return RUN_HANDS.reduce((best, hand) =>
    state.handPlays[hand] >= state.handPlays[best] ? hand : best,
  );
}

/** Past the last ante each target is this many times the one before, and the step itself grows. */
const ENDLESS_GROWTH = 1.7;
const ENDLESS_GROWTH_STEP = 0.2;

function anteTarget(config: RunConfig, ante: number): number {
  let target = config.anteTargets[Math.min(ante, config.antes) - 1]!;
  for (let over = 0; over < ante - config.antes; over++)
    target *= ENDLESS_GROWTH + ENDLESS_GROWTH_STEP * over;
  return target;
}

/** Target of a blind of the current ante (the boss's own multiplier included). */
export function blindTarget(
  state: Pick<RunState, 'config' | 'ante' | 'bossId'>,
  blind: BlindKind,
  content: RunContent = DEFAULT_CONTENT,
): number {
  const boss = blind === 'boss' ? content.bosses.find((b) => b.id === state.bossId) : undefined;
  return roundTarget(
    anteTarget(state.config, state.ante) *
      state.config.blindTargetMultiplier[blind] *
      (boss?.targetMultiplier ?? 1),
  );
}

function currentBoss(d: Draft | RunState, content: RunContent): BossDefinition | undefined {
  return d.blind === 'boss' && d.phase !== 'shop' && d.phase !== 'blindSelect'
    ? content.bosses.find((b) => b.id === d.bossId)
    : undefined;
}

function debuffRule(boss: BossDefinition): (card: RunCard) => boolean {
  return (card) =>
    card.suit === boss.debuffSuit || (boss.debuffRanks?.includes(card.rank) ?? false);
}

/** Is this card debuffed by the current boss? (For the UI: debuffed cards are marked.) */
export function isCardDebuffed(
  state: RunState,
  card: RunCard,
  content: RunContent = DEFAULT_CONTENT,
): boolean {
  const boss = currentBoss(state, content);
  return boss ? debuffRule(boss)(card) : false;
}

/** Rank: high to low, ties by suit. Suit: ♠ ♥ ♦ ♣, then high to low. */
function sortCards(cards: readonly RunCard[], by: 'rank' | 'suit'): RunCard[] {
  const suitIndex = (c: RunCard) => SUITS.indexOf(c.suit);
  return [...cards].sort((a, b) =>
    by === 'rank'
      ? b.rank - a.rank || suitIndex(a) - suitIndex(b)
      : suitIndex(a) - suitIndex(b) || b.rank - a.rank,
  );
}

export interface PlayPreview {
  readonly handType: RunHand;
  readonly level: number;
  /** Base chips and mult of the hand type at its level (cards and jokers add more when played). */
  readonly chips: number;
  readonly mult: number;
  readonly scoringIds: readonly string[];
}

/** What playing `cardIds` would be, before jokers: for the selection preview. Null if not playable. */
export function previewPlay(
  state: RunState,
  cardIds: readonly string[],
  content: RunContent = DEFAULT_CONTENT,
): PlayPreview | null {
  if (
    state.phase !== 'blind' ||
    cardIds.length < 1 ||
    cardIds.length > maxCardsPlayable(state, content)
  )
    return null;
  const cards = cardIds.map((id) => state.hand.find((c) => c.id === id));
  if (!cards.every((c) => c !== undefined) || new Set(cardIds).size !== cardIds.length) return null;
  const { type, scoringCards } = evaluatePlayedHand(cards as RunCard[]);
  const level = state.handLevels[type];
  return {
    handType: type,
    level,
    ...handBase(type, level, content),
    scoringIds: scoringCards.map((c) => c.id),
  };
}

/** Runs a run-level hook on every joker, left to right, applying money and state. */
function runRunHook(
  d: Draft,
  content: RunContent,
  events: RunEvent[],
  hook: 'onDiscard' | 'onRoundEnd' | 'onShopEnter',
  call: (def: JokerDefinition, self: JokerInstance) => JokerEffect | undefined,
): void {
  d.jokers.forEach((joker, i) => {
    const def = content.jokers.find((j) => j.id === joker.jokerId);
    const effect = def ? call(def, joker) : undefined;
    if (!effect) return;
    d.money += effect.money ?? 0;
    if (effect.state) d.jokers[i] = { ...joker, state: effect.state };
    events.push({ type: 'jokerTriggered', instanceId: joker.instanceId, hook, effect });
  });
}

function toDraft(state: RunState): Draft {
  return {
    ...state,
    drawPile: [...state.drawPile],
    hand: [...state.hand],
    jokers: [...state.jokers],
    consumables: [...state.consumables],
    vouchers: [...state.vouchers],
    tags: [...state.tags],
    handLevels: { ...state.handLevels },
    handPlays: { ...state.handPlays },
    shop: [...state.shop],
    rng: { ...state.rng },
  };
}

function err(code: RunErrorCode, message: string): RunError {
  return { code, message };
}

function unreachable(value: never): never {
  throw new Error(`Unhandled variant: ${JSON.stringify(value)}`);
}

function fail(code: RunErrorCode, message: string): RunResult {
  return { ok: false, error: { code, message } };
}

/** Readable targets: exact below 100, multiples of 10 below 1.000, of 50 below 10.000, of 100 above. */
export function roundTarget(value: number): number {
  const step = value < 100 ? 1 : value < 1000 ? 10 : value < 10000 ? 50 : 100;
  return Math.max(step, Math.round(value / step) * step);
}
