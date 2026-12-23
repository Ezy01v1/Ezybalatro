import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONTENT,
  DEFAULT_RUN_CONFIG,
  MAX_RETRIGGERS,
  createRun,
  createSeededRng,
  hasUniqueIds,
  jokerSlotsFor,
  maxCardsPlayable,
  nextInt,
  nextRerollCost,
  replayRun,
  runReducer,
  shuffle,
  type Rng,
  type RunAction,
  type RunConfig,
  type RunEvent,
  type RunState,
} from '../index';
import { deepFreeze } from '../testing/holdem-fixtures';

/** Low targets so random play gets past the first antes and visits shops and bosses. */
const GENTLE: RunConfig = {
  ...DEFAULT_RUN_CONFIG,
  anteTargets: [60, 120, 200, 300, 450, 650, 900, 1200],
  startingMoney: 10,
};

/**
 * Sells or applies a random consumable of the inventory (targets chosen at random from the hand,
 * as many as the consumable asks for). Null when the random pick would be illegal (an Ace that
 * cannot go up, a deck too small to scrap): the caller then does something else.
 */
function consumableAction(rng: Rng, state: RunState): RunAction | null {
  const instance = state.consumables[nextInt(rng, state.consumables.length)]!;
  if (nextInt(rng, 8) === 0) return { type: 'sellConsumable', instanceId: instance.instanceId };
  const def = DEFAULT_CONTENT.consumables.find((c) => c.id === instance.consumableId)!;
  const cardIds = def.targets
    ? shuffle(rng, state.hand)
        .slice(0, def.targets.min + nextInt(rng, def.targets.max - def.targets.min + 1))
        .map((c) => c.id)
    : undefined;
  const action: RunAction = {
    type: 'applyConsumable',
    instanceId: instance.instanceId,
    ...(cardIds ? { cardIds } : {}),
  };
  return runReducer(state, action).ok ? action : null;
}

/** The jokers that repeat cards or roll dice. */
const SCORING_JOKERS: ReadonlySet<string> = new Set(
  DEFAULT_CONTENT.jokers
    .filter((j) => j.retriggers || /^(spark|loaded_die|lucky_coin)$/.test(j.id))
    .map((j) => j.id),
);

/** A joker or consumable pack cannot be opened while its slots are full. */
function packNeedsFullSlot(
  state: RunState,
  packId: string,
  jokersFull: boolean,
  consumablesFull: boolean,
): boolean {
  const kind = DEFAULT_CONTENT.packs.find((p) => p.id === packId)?.kind;
  return (kind === 'joker' && jokersFull) || (kind === 'consumable' && consumablesFull);
}

/** With a pack open: pick a random option that fits (or skip). */
function packAction(rng: Rng, state: RunState): RunAction {
  const jokersFull = state.jokers.length >= jokerSlotsFor(state);
  const consumablesFull = state.consumables.length >= state.config.consumableSlots;
  const fits = state.openPack!.items.flatMap((item, i) =>
    item.taken ||
    (item.kind === 'joker' && jokersFull) ||
    (item.kind === 'consumable' && consumablesFull)
      ? []
      : [i],
  );
  if (fits.length === 0 || nextInt(rng, 5) === 0) return { type: 'skipPack' };
  return { type: 'pickFromPack', itemIndex: fits[nextInt(rng, fits.length)]! };
}

function randomAction(rng: Rng, state: RunState): RunAction {
  const roll = nextInt(rng, 100);
  if (state.phase === 'shop' && state.openPack) return packAction(rng, state);
  if (state.phase === 'shop') {
    const jokersFull = state.jokers.length >= jokerSlotsFor(state);
    const consumablesFull = state.consumables.length >= state.config.consumableSlots;
    const affordable = state.shop.flatMap((o, i) =>
      !o.sold &&
      o.price <= state.money &&
      !(o.kind === 'joker' && jokersFull) &&
      !(o.kind === 'consumable' && consumablesFull) &&
      !(o.kind === 'pack' && packNeedsFullSlot(state, o.packId, jokersFull, consumablesFull))
        ? [i]
        : [],
    );
    // Card-changing consumables are bought first: their operations need plenty of coverage.
    const cardChangers = affordable.filter((i) => {
      const offer = state.shop[i]!;
      return offer.kind === 'consumable' && ['twin', 'scrap'].includes(offer.consumableId);
    });
    // Echo and luck jokers, and any joker with an edition, are bought first too: the 5c scoring
    // paths (repeats, rolls, editions) need plenty of coverage.
    const scoringExtras = affordable.filter((i) => {
      const offer = state.shop[i]!;
      return (
        offer.kind === 'joker' && (offer.edition !== undefined || SCORING_JOKERS.has(offer.jokerId))
      );
    });
    const pool =
      cardChangers.length > 0 && roll < 30
        ? cardChangers
        : scoringExtras.length > 0 && roll < 60
          ? scoringExtras
          : affordable;
    if (roll < 60 && pool.length > 0)
      return { type: 'buy', offerIndex: pool[nextInt(rng, pool.length)]! };
    if (roll < 50 && state.jokers.length >= 2)
      return { type: 'moveJoker', from: 0, to: state.jokers.length - 1 };
    if (roll < 55 && state.jokers.length > 0)
      return { type: 'sellJoker', instanceId: state.jokers[0]!.instanceId };
    if (roll < 62 && state.money >= nextRerollCost(state)) return { type: 'reroll' };
    if (roll < 80 && state.consumables.length > 0)
      return consumableAction(rng, state) ?? { type: 'leaveShop' };
    return { type: 'leaveShop' };
  }
  if (state.phase === 'blindSelect') {
    if (roll < 20 && state.consumables.length > 0) {
      const action = consumableAction(rng, state);
      if (action) return action;
    }
    return { type: state.blind !== 'boss' && roll < 55 ? 'skipBlind' : 'startBlind' };
  }
  if (roll > 95) return { type: 'sortHand', by: roll % 2 === 0 ? 'rank' : 'suit' };
  if (roll > 65 && state.consumables.length > 0) {
    const action = consumableAction(rng, state);
    if (action) return action;
  }
  const count = 1 + nextInt(rng, Math.min(5, state.hand.length));
  const cardIds = shuffle(rng, state.hand)
    .slice(0, count)
    .map((c) => c.id);
  if (roll < 25 && state.discardsLeft > 0) return { type: 'discard', cardIds };
  // A boss can cap how many cards a play takes.
  return { type: 'play', cardIds: cardIds.slice(0, maxCardsPlayable(state)) };
}

/** Plays a random run to the end; checks invariants on the way. Returns the final state and the log. */
function playRandomRun(seed: string, config: RunConfig, saveLoadAt: number) {
  const rng = createSeededRng(seed, 'player');
  let state = deepFreeze(createRun(seed, config).state);
  const actions: RunAction[] = [];
  for (let i = 0; i < 400 && state.status === 'in_progress'; i++) {
    if (i === saveLoadAt) state = deepFreeze(JSON.parse(JSON.stringify(state)) as RunState); // save + load
    const action = randomAction(rng, state);
    const result = runReducer(state, action);
    if (!result.ok)
      throw new Error(`Generated an illegal action ${action.type}: ${result.error.code}`);
    actions.push(action);
    const previous = state;
    state = deepFreeze(result.state);

    // Scoring luck lives in its own stream: playing a hand that does not end the blind only moves
    // `score` and `deck`, never what the shop or the packs will deal.
    if (action.type === 'play' && state.phase === 'blind' && state.blind === previous.blind) {
      expect(state.rng.shop).toEqual(previous.rng.shop);
      expect(state.rng.pack).toEqual(previous.rng.pack);
      expect(state.rng.boss).toEqual(previous.rng.boss);
    }

    // Invariant 2 for the run: every card of the deck is in exactly one place (hand, draw pile, or played/discarded).
    const inPlay = [...state.hand, ...state.drawPile];
    expect(hasUniqueIds(state.deck)).toBe(true);
    expect(hasUniqueIds(inPlay)).toBe(true);
    // Modified and copied cards stay identical in the deck and in the hand / draw pile.
    for (const c of inPlay) expect(state.deck.find((d) => d.id === c.id)).toEqual(c);
    expect(state.deck.length).toBeGreaterThanOrEqual(config.minDeckSize);
    // Copies made by consumables can leave the hand over the limit, one card per copy at most.
    // The limit is the hand size of the current blind: jokers can raise it above the config.
    expect(state.hand.length).toBeLessThanOrEqual(state.handSize + state.nextCardNumber - 1);
    expect(state.consumables.length).toBeLessThanOrEqual(state.config.consumableSlots);
    expect(state.jokers.length).toBeLessThanOrEqual(jokerSlotsFor(state));
    expect(new Set(state.jokers.map((j) => j.jokerId)).size).toBe(state.jokers.length);
    expect(state.openPack === null || state.phase === 'shop').toBe(true);
    expect(new Set(state.vouchers).size).toBe(state.vouchers.length);
    expect(new Set(state.consumables.map((c) => c.instanceId)).size).toBe(state.consumables.length);
    expect(state.freeRerolls === 0 || state.phase === 'shop').toBe(true);
    expect(state.money).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(state.roundScore)).toBe(true);
  }
  return { state, actions };
}

type HandScored = Extract<RunEvent, { type: 'handScored' }>;

/** How many times each card scored in a hand (its first pass plus its repeats). */
function cardPasses(event: HandScored): Map<string, number> {
  const passes = new Map<string, number>();
  for (const step of event.steps) {
    if (step.source.kind !== 'card') continue;
    passes.set(step.source.cardId, (passes.get(step.source.cardId) ?? 0) + 1);
  }
  return passes;
}

/** Did a luck joker or the coin enhancement add something this hand? */
function usedLuck(event: HandScored): boolean {
  return event.steps.some(
    (st) =>
      (st.source.kind === 'joker' && /^(spark|loaded_die|lucky_coin)$/.test(st.source.jokerId)) ||
      (st.source.kind === 'enhancement' && st.source.enhancement === 'coin'),
  );
}

describe('run properties', () => {
  it('replaying the action log gives the same final state and score (also across a save/load)', () => {
    let deepest = 0;
    let usedConsumables = 0;
    let runsWithCopies = 0;
    let runsWithScrap = 0;
    let pickedFromPacks = 0;
    let vouchersBought = 0;
    let repeatedPasses = 0;
    let editionSteps = 0;
    let luckyHands = 0;
    const tagsUsed = new Set<string>();
    fc.assert(
      fc.property(fc.string(), fc.boolean(), fc.nat({ max: 60 }), (seed, gentle, saveLoadAt) => {
        const config = gentle ? GENTLE : DEFAULT_RUN_CONFIG;
        const { state, actions } = playRandomRun(seed, config, saveLoadAt);
        deepest = Math.max(deepest, state.ante);
        if (state.nextCardNumber > 1) runsWithCopies++;
        if (state.deck.length < 52 + state.nextCardNumber - 1) runsWithScrap++;
        usedConsumables += actions.filter((a) => a.type === 'applyConsumable').length;
        pickedFromPacks += actions.filter((a) => a.type === 'pickFromPack').length;
        vouchersBought += state.vouchers.length;
        const replay = replayRun({ seed, config, actions });
        const replayed = replay.state;
        for (const event of replay.events) {
          if (event.type === 'tagUsed') tagsUsed.add(event.tagId);
          if (event.type !== 'handScored') continue;
          const passes = cardPasses(event);
          for (const count of passes.values())
            expect(count).toBeLessThanOrEqual(1 + MAX_RETRIGGERS);
          repeatedPasses += event.steps.filter(
            (st) => st.source.kind === 'card' && st.source.repeat !== undefined,
          ).length;
          editionSteps += event.steps.filter(
            (st) => st.source.kind === 'joker' && st.source.hook === 'edition',
          ).length;
          if (usedLuck(event)) luckyHands++;
        }
        expect(replayed).toEqual(state);
        expect(replayed.bestHandScore).toBe(state.bestHandScore);
      }),
      // Fixed seed: the coverage counters below are deterministic, not a matter of luck in CI. If
      // the generator or the content changes and they fail, pick another seed that passes.
      { numRuns: 150, seed: 20261126 },
    );
    expect(deepest).toBeGreaterThanOrEqual(3);
    expect(usedConsumables).toBeGreaterThan(0);
    expect(runsWithCopies).toBeGreaterThan(0);
    expect(runsWithScrap).toBeGreaterThan(0);
    expect(pickedFromPacks).toBeGreaterThan(0);
    expect(vouchersBought).toBeGreaterThan(0);
    expect(repeatedPasses).toBeGreaterThan(0);
    expect(editionSteps).toBeGreaterThan(0);
    expect(luckyHands).toBeGreaterThan(0);
    expect(tagsUsed.size).toBe(DEFAULT_CONTENT.tags.length);
  }, 60_000);

  it('the same seed and actions give the same events', () => {
    fc.assert(
      fc.property(fc.string(), (seed) => {
        const { actions } = playRandomRun(seed, GENTLE, -1);
        expect(replayRun({ seed, config: GENTLE, actions }).events).toEqual(
          replayRun({ seed, config: GENTLE, actions }).events,
        );
      }),
      { numRuns: 30 },
    );
  });
});
