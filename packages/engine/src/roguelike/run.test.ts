import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONTENT,
  DEFAULT_RUN_CONFIG,
  RUN_STATE_VERSION,
  consumableSellValue,
  createRun,
  drawJokers,
  hasUniqueIds,
  isCardDebuffed,
  jokerFits,
  jokerSellValue,
  jokerSlotsFor,
  maxCardsPlayable,
  nextInt,
  previewPlay,
  replayRun,
  runReducer,
  type ConsumableDefinition,
  type JokerDefinition,
  type RunAction,
  type RunCard,
  type RunConfig,
  type RunContent,
  type RunEvent,
  type RunState,
} from '../index';
import { SeededRng } from '../seeded-rng';
import { deepFreeze } from '../testing/holdem-fixtures';

/** Any single card beats every blind. */
const EASY: RunConfig = {
  ...DEFAULT_RUN_CONFIG,
  anteTargets: [1, 1, 1, 1, 1, 1, 1, 1],
  // Editions are tested on their own; the other shop tests want plain prices.
  editionOneIn: 0,
};

function act(
  state: RunState,
  action: RunAction,
  content?: RunContent,
): { state: RunState; events: readonly RunEvent[] } {
  const result = runReducer(deepFreeze(state), action, content);
  if (!result.ok) throw new Error(`${action.type} rejected: ${result.error.code}`);
  return result;
}

/** Leaves the shop and plays the blind on offer. */
function nextBlind(state: RunState, content?: RunContent) {
  const chosen = act(state, { type: 'leaveShop' }, content);
  const started = act(chosen.state, { type: 'startBlind' }, content);
  return { state: started.state, events: [...chosen.events, ...started.events] };
}

const errorOf = (state: RunState, action: RunAction) => {
  const result = runReducer(state, action);
  if (result.ok) throw new Error('Expected the action to be rejected');
  return result.error.code;
};

const playFirst = (state: RunState, n = 1, content?: RunContent) =>
  act(state, { type: 'play', cardIds: state.hand.slice(0, n).map((c) => c.id) }, content);

describe('createRun', () => {
  it('starts at ante 1, small blind, with a full hand', () => {
    const { state, events } = createRun('seed');
    expect([state.status, state.phase, state.ante, state.blind]).toEqual([
      'in_progress',
      'blind',
      1,
      'small',
    ]);
    expect([
      state.hand.length,
      state.drawPile.length,
      state.handsLeft,
      state.discardsLeft,
      state.money,
      state.target,
    ]).toEqual([8, 44, 4, 3, 4, 250]);
    expect(events.map((e) => e.type)).toEqual(['blindStarted', 'cardsDrawn']);
    expect(DEFAULT_CONTENT.bosses.map((b) => b.id)).toContain(state.bossId);
  });

  it('is deterministic per seed', () => {
    expect(createRun('same').state).toEqual(createRun('same').state);
    expect(createRun('one').state.hand).not.toEqual(createRun('two').state.hand);
  });

  it('rejects configs without a target per ante', () => {
    expect(() => createRun('x', { ...DEFAULT_RUN_CONFIG, anteTargets: [1] })).toThrow(RangeError);
  });
});

describe('playing and discarding', () => {
  it('validates the selection', () => {
    const { state } = createRun('seed');
    const [a, b] = state.hand;
    expect(errorOf(state, { type: 'play', cardIds: [] })).toBe('INVALID_CARDS');
    expect(errorOf(state, { type: 'play', cardIds: state.hand.slice(0, 6).map((c) => c.id) })).toBe(
      'INVALID_CARDS',
    );
    expect(errorOf(state, { type: 'play', cardIds: [a!.id, a!.id] })).toBe('INVALID_CARDS');
    expect(errorOf(state, { type: 'play', cardIds: [b!.id, 'XX'] })).toBe('INVALID_CARDS');
    expect(errorOf(state, { type: 'buy', offerIndex: 0 })).toBe('INVALID_PHASE');
    expect(errorOf(state, { type: 'leaveShop' })).toBe('INVALID_PHASE');
  });

  it('playing scores, refills the hand and spends a hand', () => {
    const { state } = createRun('seed');
    const { state: next, events } = playFirst(state, 3);
    const scored = events.find((e) => e.type === 'handScored')!;
    expect(next.roundScore).toBe(scored.type === 'handScored' ? scored.score : -1);
    expect([next.handsLeft, next.hand.length, next.drawPile.length, next.handsPlayed]).toEqual([
      3, 8, 41, 1,
    ]);
    expect(hasUniqueIds([...next.hand, ...next.drawPile])).toBe(true);
  });

  it('discarding replaces cards and spends a discard', () => {
    let { state } = createRun('seed');
    for (let i = 0; i < 3; i++)
      state = act(state, { type: 'discard', cardIds: [state.hand[0]!.id] }).state;
    expect([state.discardsLeft, state.hand.length, state.drawPile.length]).toEqual([0, 8, 41]);
    expect(errorOf(state, { type: 'discard', cardIds: [state.hand[0]!.id] })).toBe(
      'NO_DISCARDS_LEFT',
    );
  });

  it('losing: out of hands below the target ends the run', () => {
    let { state } = createRun('seed', {
      ...DEFAULT_RUN_CONFIG,
      hands: 1,
      anteTargets: Array(8).fill(1e9),
    });
    const { state: lost, events } = playFirst(state);
    state = lost;
    expect([state.status, state.phase]).toEqual(['lost', 'ended']);
    expect(events.at(-1)).toEqual({ type: 'runLost' });
    expect(errorOf(state, { type: 'abandon' })).toBe('RUN_OVER');
  });

  it('discarding the last cards of the hand with nothing left to draw ends the run as lost', () => {
    const s0 = createRun('lock').state;
    const deck = s0.deck.slice(0, 30);
    const stuck: RunState = {
      ...s0,
      deck,
      drawPile: [],
      hand: deck.slice(0, 3),
      handsLeft: 2,
      discardsLeft: 1,
    };
    const { state, events } = act(stuck, { type: 'discard', cardIds: stuck.hand.map((c) => c.id) });
    expect([state.status, state.phase, state.hand.length]).toEqual(['lost', 'ended', 0]);
    expect(events.at(-1)).toEqual({ type: 'runLost' });
    // A discard that still leaves cards in hand keeps the run going.
    const fine = act(stuck, { type: 'discard', cardIds: [stuck.hand[0]!.id] }).state;
    expect(fine.status).toBe('in_progress');
  });

  it('abandoning ends the run', () => {
    const { state } = act(createRun('seed').state, { type: 'abandon' });
    expect(state.status).toBe('abandoned');
  });
});

describe('rounds, rewards and shop', () => {
  it('beating a blind pays reward + hands left + interest and opens the shop', () => {
    const { state, events } = playFirst(createRun('seed', { ...EASY, startingMoney: 12 }).state);
    // reward 3 + 3 hands left × $1 + interest floor(12 / 5) = 2.
    expect(events).toContainEqual({
      type: 'roundWon',
      blindReward: 3,
      handsLeftBonus: 3,
      interest: 2,
      money: 20,
    });
    expect([state.phase, state.blind, state.money]).toEqual(['shop', 'big', 20]);
    expect(state.shop.map((o) => o.kind)).toEqual([
      'joker',
      'joker',
      'consumable',
      'consumable',
      'pack',
      'pack',
      'voucher',
    ]);
    const [, , a, b] = state.shop;
    expect(
      a?.kind === 'consumable' && b?.kind === 'consumable' && a.consumableId !== b.consumableId,
    ).toBe(true);
    for (const offer of [a, b]) {
      if (offer?.kind !== 'consumable') throw new Error('Expected a consumable offer');
      const def = DEFAULT_CONTENT.consumables.find((c) => c.id === offer.consumableId)!;
      expect(offer).toMatchObject({ price: def.cost, sold: false });
    }
  });

  it('keeps the joker draw order of the shop sub-stream (consumables are drawn after)', () => {
    // Re-recorded in 5c (catalog of 27 jokers) and three times in 5d (weighted draw, 50 jokers, weights per rarity): a different
    // pool or weights change which jokers a seed draws, not the order of the draws.
    const { state } = playFirst(createRun('seed', { ...EASY, startingMoney: 12 }).state);
    expect(state.shop.slice(0, 2)).toEqual([
      { kind: 'joker', jokerId: 'star_dealer', price: 14, sold: false },
      { kind: 'joker', jokerId: 'thin_deck', price: 5, sold: false },
    ]);
  });

  it('interest is capped', () => {
    const { events } = playFirst(createRun('seed', { ...EASY, startingMoney: 100 }).state);
    expect(events).toContainEqual(expect.objectContaining({ type: 'roundWon', interest: 4 }));
  });

  it('buy, sell and reorder jokers', () => {
    let state = playFirst(createRun('shop', { ...EASY, startingMoney: 50 }).state).state;
    state = act(state, { type: 'buy', offerIndex: 0 }).state;
    state = act(state, { type: 'buy', offerIndex: 1 }).state;
    expect(state.jokers.map((j) => j.instanceId)).toEqual(['j1', 'j2']);
    expect(errorOf(state, { type: 'buy', offerIndex: 0 })).toBe('INVALID_OFFER');
    expect(errorOf(state, { type: 'buy', offerIndex: 9 })).toBe('INVALID_OFFER');

    state = act(state, { type: 'moveJoker', from: 0, to: 1 }).state;
    expect(state.jokers.map((j) => j.instanceId)).toEqual(['j2', 'j1']);
    expect(errorOf(state, { type: 'moveJoker', from: 0, to: 5 })).toBe('INVALID_JOKER');

    const before = state.money;
    const soldCost = DEFAULT_CONTENT.jokers.find((j) => j.id === state.jokers[0]!.jokerId)!.cost;
    state = act(state, { type: 'sellJoker', instanceId: 'j2' }).state;
    expect(state.money).toBe(before + Math.floor(soldCost / 2));
    expect(errorOf(state, { type: 'sellJoker', instanceId: 'j2' })).toBe('INVALID_JOKER');

    state = nextBlind(state).state;
    expect([state.phase, state.blind, state.target, state.handsLeft]).toEqual([
      'blind',
      'big',
      1,
      4,
    ]);
    expect(errorOf(state, { type: 'sellJoker', instanceId: 'j1' })).toBe('INVALID_PHASE');
  });

  describe('consumable purchase', () => {
    const shopWith = (config: Partial<RunConfig> = {}) =>
      playFirst(createRun('shop', { ...EASY, startingMoney: 50, ...config }).state).state;
    const consumableOffer = (state: RunState, index: number) => {
      const offer = state.shop[index];
      if (offer?.kind !== 'consumable') throw new Error('Expected a consumable offer');
      return offer;
    };

    it('adds it to the inventory and charges the exact price', () => {
      const atShop = shopWith();
      const offer = consumableOffer(atShop, 2);
      const { state, events } = act(atShop, { type: 'buy', offerIndex: 2 });
      expect(state.consumables).toEqual([{ instanceId: 'c1', consumableId: offer.consumableId }]);
      expect(state.money).toBe(atShop.money - offer.price);
      expect(state.shop[2]).toEqual({ ...offer, sold: true });
      expect(events).toEqual([{ type: 'bought', offerIndex: 2, money: state.money }]);
      const second = act(state, { type: 'buy', offerIndex: 3 }).state;
      expect(second.consumables.map((c) => c.instanceId)).toEqual(['c1', 'c2']);
    });

    it('fails with NO_CONSUMABLE_SLOT when the inventory is full and changes nothing', () => {
      const bought = act(shopWith({ consumableSlots: 1 }), { type: 'buy', offerIndex: 2 }).state;
      const before = JSON.stringify(bought);
      const result = runReducer(bought, { type: 'buy', offerIndex: 3 });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('NO_CONSUMABLE_SLOT');
      expect(JSON.stringify(bought)).toBe(before);
      expect(bought.shop[3]).toMatchObject({ sold: false });
    });

    it('needs exactly the price: enough money passes, one less fails', () => {
      const atShop = shopWith();
      const { price } = consumableOffer(atShop, 2);
      const exact = act({ ...atShop, money: price }, { type: 'buy', offerIndex: 2 }).state;
      expect(exact.money).toBe(0);
      expect(errorOf({ ...atShop, money: price - 1 }, { type: 'buy', offerIndex: 2 })).toBe(
        'NOT_ENOUGH_MONEY',
      );
    });

    it('sells for half the price, rounded down, at least $1', () => {
      const withCost = (cost: number): RunContent => ({
        ...DEFAULT_CONTENT,
        consumables: [{ ...DEFAULT_CONTENT.consumables[0]!, id: 'x', cost }],
      });
      const instance = { instanceId: 'c1', consumableId: 'x' };
      expect(consumableSellValue(instance, withCost(3))).toBe(1);
      expect(consumableSellValue(instance, withCost(5))).toBe(2);
      expect(consumableSellValue(instance, withCost(1))).toBe(1);
      expect(consumableSellValue({ instanceId: 'c1', consumableId: 'unknown' })).toBe(1);
    });
  });

  it('money and slots are enforced', () => {
    const poor = playFirst(
      createRun('shop', {
        ...EASY,
        startingMoney: 0,
        blindReward: { small: 0, big: 0, boss: 0 },
        moneyPerHandLeft: 0,
      }).state,
    ).state;
    expect(errorOf(poor, { type: 'buy', offerIndex: 0 })).toBe('NOT_ENOUGH_MONEY');
    const oneSlot = act(
      playFirst(createRun('shop', { ...EASY, startingMoney: 50, jokerSlots: 1 }).state).state,
      { type: 'buy', offerIndex: 0 },
    ).state;
    expect(errorOf(oneSlot, { type: 'buy', offerIndex: 1 })).toBe('NO_JOKER_SLOT');
  });

  it('economy joker pays at the end of each round won', () => {
    const content: RunContent = {
      ...DEFAULT_CONTENT,
      jokers: DEFAULT_CONTENT.jokers.filter((j) => j.id === 'piggy_bank'),
    };
    let state = playFirst(
      createRun('pig', { ...EASY, startingMoney: 10 }, content).state,
      1,
      content,
    ).state;
    state = act(state, { type: 'buy', offerIndex: 0 }, content).state; // the only joker in the pool
    state = nextBlind(state, content).state;
    const before = state.money;
    const { events } = playFirst(state, 1, content);
    expect(events).toContainEqual({
      type: 'jokerTriggered',
      instanceId: 'j1',
      hook: 'onRoundEnd',
      effect: { money: 3 },
    });
    const won = events.find((e) => e.type === 'roundWon');
    // +3 from the joker, then reward 4 (big) + 3 hands left + interest on the money after the joker.
    expect(won).toEqual({
      type: 'roundWon',
      blindReward: 4,
      handsLeftBonus: 3,
      interest: Math.min(4, Math.floor((before + 3) / 5)),
      money: expect.any(Number),
    });
  });

  it('discard and shop-enter hooks run for custom jokers', () => {
    const custom: JokerDefinition = {
      id: 'collector',
      rarity: 'common',
      cost: 1,
      initialState: { discards: 0 },
      onDiscard: (self, ctx) => ({
        money: ctx.discarded.length,
        state: { discards: (self.state.discards ?? 0) + 1 },
      }),
      onShopEnter: () => ({ money: 10 }),
    };
    const content: RunContent = { ...DEFAULT_CONTENT, jokers: [custom] };
    let state = playFirst(createRun('hooks', EASY, content).state, 1, content).state;
    state = act(state, { type: 'buy', offerIndex: 0 }, content).state;
    state = nextBlind(state, content).state;
    const money = state.money;
    state = act(
      state,
      { type: 'discard', cardIds: state.hand.slice(0, 2).map((c) => c.id) },
      content,
    ).state;
    expect(state.money).toBe(money + 2);
    expect(state.jokers[0]!.state).toEqual({ discards: 1 });
    const { events } = playFirst(state, 1, content);
    expect(events).toContainEqual({
      type: 'jokerTriggered',
      instanceId: 'j1',
      hook: 'onShopEnter',
      effect: { money: 10 },
    });
  });
});

describe('progression', () => {
  it('goes small → big → boss through 8 antes and wins after the last boss', () => {
    let state = createRun('long', EASY).state;
    const seen: string[] = [];
    while (state.status === 'in_progress') {
      seen.push(`${state.ante}-${state.blind}`);
      state = playFirst(state).state;
      if (state.phase === 'shop') state = nextBlind(state).state;
    }
    expect(state.status).toBe('won');
    expect(seen).toHaveLength(24);
    expect(seen.slice(0, 4)).toEqual(['1-small', '1-big', '1-boss', '2-small']);
  });

  it('boss rules come from data', () => {
    const content: RunContent = {
      ...DEFAULT_CONTENT,
      bosses: [{ id: 'test', handsDelta: -2, discardsDelta: -99, debuffSuit: 'h' }],
    };
    let state = createRun('boss', EASY, content).state;
    for (let i = 0; i < 2; i++) {
      state = playFirst(state, 1, content).state;
      state = nextBlind(state, content).state;
    }
    expect([state.blind, state.bossId, state.handsLeft, state.discardsLeft]).toEqual([
      'boss',
      'test',
      2,
      0,
    ]);
  });

  it('buying in the shop does not change the cards dealt next (independent PRNG streams)', () => {
    const atShop = playFirst(createRun('streams', { ...EASY, startingMoney: 50 }).state).state;
    const bought = nextBlind(act(atShop, { type: 'buy', offerIndex: 0 }).state).state;
    const skipped = nextBlind(atShop).state;
    expect(bought.hand).toEqual(skipped.hand);
    expect(bought.drawPile).toEqual(skipped.drawPile);
  });
});

describe('MVP content and shop', () => {
  it('ships 52 jokers and 13 bosses with unique ids', () => {
    expect(DEFAULT_CONTENT.jokers).toHaveLength(52);
    expect(DEFAULT_CONTENT.bosses).toHaveLength(13);
    expect(new Set(DEFAULT_CONTENT.jokers.map((j) => j.id)).size).toBe(52);
  });

  it('reroll costs more each time in the same shop and resets in the next one', () => {
    let state = playFirst(createRun('reroll', { ...EASY, startingMoney: 40 }).state).state;
    const money = state.money;
    const first = act(state, { type: 'reroll' });
    expect(first.events).toContainEqual(
      expect.objectContaining({ type: 'shopRerolled', nextCost: 4 }),
    );
    state = act(first.state, { type: 'reroll' }).state;
    expect([state.money, state.rerollCost]).toEqual([money - 3 - 4, 5]);
    state = nextBlind(state).state;
    state = playFirst(state).state;
    expect(state.rerollCost).toBe(3);
    const broke = { ...state, money: 2 };
    expect(errorOf(broke, { type: 'reroll' })).toBe('NOT_ENOUGH_MONEY');
    expect(errorOf(createRun('x').state, { type: 'reroll' })).toBe('INVALID_PHASE');
  });

  it('sorts the hand by rank or suit', () => {
    const { state } = createRun('sort');
    const byRank = act(state, { type: 'sortHand', by: 'rank' }).state.hand.map((c) => c.rank);
    expect(byRank).toEqual([...byRank].sort((a, b) => b - a));
    const bySuit = act(state, { type: 'sortHand', by: 'suit' }).state.hand.map((c) => c.suit);
    const order = ['s', 'h', 'd', 'c'];
    expect(bySuit).toEqual([...bySuit].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
  });

  it('previews the hand type and base score without playing', () => {
    const { state } = createRun('preview');
    const [a] = state.hand;
    const preview = previewPlay(state, [a!.id]);
    expect(preview).toEqual({
      handType: 'high_card',
      level: 1,
      chips: 5,
      mult: 1,
      scoringIds: [a!.id],
    });
    expect(previewPlay(state, [])).toBeNull();
    expect(previewPlay(state, ['XX'])).toBeNull();
  });

  it('boss "press" shrinks the hand and "mask" debuffs face cards', () => {
    const toBoss = (bossId: string) => {
      const content: RunContent = {
        ...DEFAULT_CONTENT,
        bosses: DEFAULT_CONTENT.bosses.filter((b) => b.id === bossId),
      };
      let state = createRun('boss', EASY, content).state;
      for (let i = 0; i < 2; i++) {
        state = playFirst(state, 1, content).state;
        state = nextBlind(state, content).state;
      }
      return { state, content };
    };
    const press = toBoss('press').state;
    expect([press.blind, press.handSize, press.hand.length]).toEqual(['boss', 7, 7]);
    const { state: mask, content } = toBoss('mask');
    const face = mask.deck.find((c) => c.rank === 12)!;
    expect(isCardDebuffed(mask, face, content)).toBe(true);
    expect(
      isCardDebuffed(
        mask,
        mask.deck.find((c) => c.rank === 9)!,
        content,
      ),
    ).toBe(false);
  });

  it('saved states carry the schema version', () => {
    expect(createRun('v').state.version).toBe(RUN_STATE_VERSION);
    expect(RUN_STATE_VERSION).toBe(6);
  });

  it('starts with an empty inventory and counters at 1', () => {
    const { state } = createRun('inv');
    expect([state.consumables, state.nextConsumableNumber, state.nextCardNumber]).toEqual([
      [],
      1,
      1,
    ]);
    expect([state.config.consumableSlots, state.config.minDeckSize]).toEqual([2, 20]);
  });
});

describe('applying and selling consumables', () => {
  const inventory = (state: RunState, ...consumableIds: string[]): RunState => ({
    ...state,
    consumables: consumableIds.map((consumableId, i) => ({
      instanceId: `c${i + 1}`,
      consumableId,
    })),
  });
  /** Same state, with card `id` changed in both the hand and the deck (as a consumable would). */
  const patchCard = (state: RunState, id: string, patch: Partial<RunCard>): RunState => {
    const swap = (cards: readonly RunCard[]) =>
      cards.map((c) => (c.id === id ? { ...c, ...patch } : c));
    return { ...state, hand: swap(state.hand), deck: swap(state.deck) };
  };
  const inBlind = () => createRun('consume').state;
  const inShop = () => playFirst(createRun('consume', EASY).state).state;
  const errorCode = (state: RunState, action: RunAction, content?: RunContent) => {
    const result = runReducer(deepFreeze(state), action, content);
    if (result.ok) throw new Error('Expected the action to be rejected');
    return result.error.code;
  };
  const use = (instanceId: string, ...cardIds: string[]): RunAction => ({
    type: 'applyConsumable',
    instanceId,
    cardIds,
  });
  const withContent = (...consumables: ConsumableDefinition[]): RunContent => ({
    ...DEFAULT_CONTENT,
    consumables,
  });

  describe('studies (no targets)', () => {
    it('raise that hand type by one level in the shop and free the slot', () => {
      const state = inventory(inShop(), 'study_pair');
      const { state: next, events } = act(state, { type: 'applyConsumable', instanceId: 'c1' });
      expect(next.handLevels.pair).toBe(state.handLevels.pair + 1);
      expect(next.handLevels.flush).toBe(state.handLevels.flush);
      expect(next.consumables).toEqual([]);
      expect(events).toEqual([
        { type: 'consumableUsed', instanceId: 'c1', consumableId: 'study_pair', cardIds: [] },
      ]);
    });

    it('also work during a blind', () => {
      const state = inventory(inBlind(), 'study_flush', 'study_pair');
      const { state: next } = act(state, {
        type: 'applyConsumable',
        instanceId: 'c1',
        cardIds: [],
      });
      expect(next.handLevels.flush).toBe(2);
      expect(next.consumables).toEqual([{ instanceId: 'c2', consumableId: 'study_pair' }]);
    });

    it('reject cards with INVALID_CARDS', () => {
      const state = inventory(inBlind(), 'study_pair');
      expect(errorCode(state, use('c1', state.hand[0]!.id))).toBe('INVALID_CARDS');
    });
  });

  describe('card consumables', () => {
    it('paint_h changes the suit in the hand and in the deck and keeps the ids', () => {
      const base = inventory(inBlind(), 'paint_h');
      const ids = base.hand
        .filter((c) => c.suit !== 'h')
        .slice(0, 2)
        .map((c) => c.id);
      const { state, events } = act(base, use('c1', ...ids));
      for (const id of ids) {
        expect(state.hand.find((c) => c.id === id)?.suit).toBe('h');
        expect(state.deck.find((c) => c.id === id)?.suit).toBe('h');
      }
      expect(state.hand.map((c) => c.id)).toEqual(base.hand.map((c) => c.id));
      expect(state.deck.map((c) => c.id)).toEqual(base.deck.map((c) => c.id));
      expect(state.hand.map((c) => c.rank)).toEqual(base.hand.map((c) => c.rank));
      expect(state.hand.filter((c) => !ids.includes(c.id))).toEqual(
        base.hand.filter((c) => !ids.includes(c.id)),
      );
      expect(state.consumables).toEqual([]);
      expect(events).toEqual([
        { type: 'consumableUsed', instanceId: 'c1', consumableId: 'paint_h', cardIds: ids },
      ]);
    });

    it('reinforce marks the card and it scores +25 chips more when played', () => {
      const base = inventory(inBlind(), 'reinforce');
      const id = base.hand[0]!.id;
      const chipsOf = (state: RunState) => {
        const { events } = act(state, { type: 'play', cardIds: [id] });
        const scored = events.find((e) => e.type === 'handScored');
        if (scored?.type !== 'handScored') throw new Error('No hand scored');
        return scored.chips;
      };
      const { state } = act(base, use('c1', id));
      expect(state.hand.find((c) => c.id === id)?.enhancement).toBe('reinforced');
      expect(state.deck.find((c) => c.id === id)?.enhancement).toBe('reinforced');
      expect(chipsOf(state)).toBe(chipsOf(base) + 25);
    });

    it('elevate turns a 9 into a 10 and keeps the id', () => {
      const base = inventory(inBlind(), 'elevate');
      const id = base.hand[0]!.id;
      const { state } = act(patchCard(base, id, { rank: 9 }), use('c1', id));
      expect(state.hand.find((c) => c.id === id)?.rank).toBe(10);
      expect(state.deck.find((c) => c.id === id)?.rank).toBe(10);
    });

    it('elevate on an Ace fails with INVALID_CARDS and changes nothing', () => {
      const base = inventory(inBlind(), 'elevate');
      const [five, ace] = [base.hand[0]!.id, base.hand[1]!.id];
      const state = patchCard(patchCard(base, five, { rank: 5 }), ace, { rank: 14 });
      const before = JSON.stringify(state);
      expect(errorCode(state, use('c1', ace))).toBe('INVALID_CARDS');
      // The valid card goes first: the failed action must not leak its change.
      expect(errorCode(state, use('c1', five, ace))).toBe('INVALID_CARDS');
      expect(JSON.stringify(state)).toBe(before);
    });

    it('a shiftRank of -1 on a 2 fails with INVALID_CARDS', () => {
      const lower: ConsumableDefinition = {
        id: 'lower',
        cost: 3,
        targets: { min: 1, max: 1 },
        ops: [{ op: 'shiftRank', delta: -1 }],
      };
      const content = withContent(lower);
      const base = inventory(inBlind(), 'lower');
      const id = base.hand[0]!.id;
      expect(errorCode(patchCard(base, id, { rank: 2 }), use('c1', id), content)).toBe(
        'INVALID_CARDS',
      );
      const { state } = act(patchCard(base, id, { rank: 5 }), use('c1', id), content);
      expect(state.hand.find((c) => c.id === id)?.rank).toBe(4);
    });

    it('applies the operations of a consumable in order', () => {
      const combo: ConsumableDefinition = {
        id: 'combo',
        cost: 3,
        targets: { min: 1, max: 1 },
        ops: [
          { op: 'shiftRank', delta: 2 },
          { op: 'changeSuit', suit: 'c' },
          { op: 'enhanceCards', enhancement: 'reinforced' },
        ],
      };
      const base = inventory(inBlind(), 'combo');
      const id = base.hand[0]!.id;
      const { state } = act(
        patchCard(base, id, { rank: 5, suit: 's' }),
        use('c1', id),
        withContent(combo),
      );
      expect(state.hand.find((c) => c.id === id)).toMatchObject({
        id,
        rank: 7,
        suit: 'c',
        enhancement: 'reinforced',
      });
    });

    it('an unknown enhancement is INVALID_CONSUMABLE', () => {
      const broken: ConsumableDefinition = {
        id: 'broken',
        cost: 3,
        targets: { min: 1, max: 1 },
        ops: [{ op: 'enhanceCards', enhancement: 'nope' }],
      };
      const base = inventory(inBlind(), 'broken');
      expect(errorCode(base, use('c1', base.hand[0]!.id), withContent(broken))).toBe(
        'INVALID_CONSUMABLE',
      );
    });

    it('validates the selected cards', () => {
      const base = inventory(inBlind(), 'paint_s'); // 1 to 3 cards
      const [a, b, c, d] = base.hand.map((x) => x.id) as [string, string, string, string];
      expect(errorCode(base, use('c1'))).toBe('INVALID_CARDS');
      expect(errorCode(base, { type: 'applyConsumable', instanceId: 'c1' })).toBe('INVALID_CARDS');
      expect(errorCode(base, use('c1', a, b, c, d))).toBe('INVALID_CARDS');
      expect(errorCode(base, use('c1', a, a))).toBe('INVALID_CARDS');
      expect(errorCode(base, use('c1', a, 'XX'))).toBe('INVALID_CARDS');
      // In the deck but not in the hand (it is in the draw pile).
      expect(errorCode(base, use('c1', base.drawPile[0]!.id))).toBe('INVALID_CARDS');
      expect(act(base, use('c1', a, b, c)).state.consumables).toEqual([]);
    });

    it('cannot be used in the shop', () => {
      const state = inventory(inShop(), 'paint_s');
      expect(errorCode(state, use('c1', state.deck[0]!.id))).toBe('INVALID_PHASE');
      expect(errorCode(state, { type: 'applyConsumable', instanceId: 'c1' })).toBe('INVALID_PHASE');
    });
  });

  it('an unknown instance is INVALID_CONSUMABLE', () => {
    const state = inventory(inBlind(), 'study_pair');
    expect(errorCode(state, { type: 'applyConsumable', instanceId: 'c9' })).toBe(
      'INVALID_CONSUMABLE',
    );
    expect(errorCode(state, { type: 'sellConsumable', instanceId: 'c9' })).toBe(
      'INVALID_CONSUMABLE',
    );
  });

  it('an instance whose definition is not in the content is INVALID_CONSUMABLE', () => {
    const state = inventory(inBlind(), 'ghost');
    expect(errorCode(state, { type: 'applyConsumable', instanceId: 'c1' })).toBe(
      'INVALID_CONSUMABLE',
    );
  });

  it('a failing operation after a successful one leaves the state intact', () => {
    const broken: ConsumableDefinition = {
      id: 'broken_combo',
      cost: 3,
      targets: { min: 1, max: 1 },
      ops: [
        { op: 'levelUpHand', hand: 'pair' },
        { op: 'shiftRank', delta: 1 },
      ],
    };
    const base = inventory(inBlind(), 'broken_combo');
    const id = base.hand[0]!.id;
    const state = deepFreeze(patchCard(base, id, { rank: 14 }));
    const before = JSON.stringify(state);
    const result = runReducer(state, use('c1', id), withContent(broken));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INVALID_CARDS');
    expect(JSON.stringify(state)).toBe(before);
    expect(state.handLevels.pair).toBe(1);
    expect(state.consumables).toHaveLength(1);
  });

  it('asks for an exact number of cards in plain words', () => {
    const base = inventory(inBlind(), 'twin');
    const [a, b] = base.hand.map((c) => c.id) as [string, string];
    const result = runReducer(base, use('c1', a, b));
    if (result.ok) throw new Error('Expected the action to be rejected');
    expect(result.error.message).toBe('Select exactly 1 card from your hand');
  });

  it('copies the target ids into the consumableUsed event', () => {
    const base = inventory(inBlind(), 'paint_s');
    const id = base.hand[0]!.id;
    // Build the action once and keep a reference to the very array it carries.
    const action = use('c1', id);
    const actionIds = action.type === 'applyConsumable' ? action.cardIds : undefined;
    if (!actionIds) throw new Error('Expected an action with card ids');
    const { events } = act(base, action);
    const used = events.find((e) => e.type === 'consumableUsed');
    if (used?.type !== 'consumableUsed') throw new Error('No consumableUsed event');
    expect(used.cardIds).toEqual([id]);
    expect(used.cardIds).not.toBe(actionIds);
  });

  describe('destroying and duplicating cards', () => {
    const inEasyBlind = (...consumableIds: string[]) =>
      inventory(createRun('consume', EASY).state, ...consumableIds);
    const everywhere = (state: RunState) => [...state.deck, ...state.hand, ...state.drawPile];
    const piles = (state: RunState) => [...state.hand, ...state.drawPile];

    it('scrap on 2 cards shrinks the deck, refills the hand and the cards are gone for good', () => {
      const base = inventory(inBlind(), 'scrap');
      const ids = [base.hand[0]!.id, base.hand[1]!.id];
      const drawnIds = base.drawPile.slice(0, 2).map((c) => c.id);
      const { state, events } = act(base, use('c1', ...ids));
      expect(state.deck).toHaveLength(50);
      expect(state.hand).toHaveLength(state.handSize);
      expect(state.drawPile).toHaveLength(base.drawPile.length - 2);
      for (const id of ids) expect(everywhere(state).some((c) => c.id === id)).toBe(false);
      expect(state.hand.slice(-2).map((c) => c.id)).toEqual(drawnIds);
      expect(events).toEqual([
        { type: 'consumableUsed', instanceId: 'c1', consumableId: 'scrap', cardIds: ids },
        { type: 'cardsDrawn', cardIds: drawnIds },
      ]);
      expect(hasUniqueIds(piles(state))).toBe(true);
    });

    it('destroyed cards do not come back in the next blind', () => {
      const base = inEasyBlind('scrap');
      const id = base.hand[0]!.id;
      const afterScrap = act(base, use('c1', id)).state;
      const shop = playFirst(afterScrap).state;
      const next = nextBlind(shop).state;
      expect(next.hand.length + next.drawPile.length).toBe(51);
      expect(everywhere(next).some((c) => c.id === id)).toBe(false);
    });

    it('fails with INVALID_CARDS when the deck would drop below minDeckSize, changing nothing', () => {
      const base = inventory(createRun('consume').state, 'scrap');
      const tight = deepFreeze({ ...base, config: { ...base.config, minDeckSize: 51 } });
      const before = JSON.stringify(tight);
      expect(errorCode(tight, use('c1', tight.hand[0]!.id, tight.hand[1]!.id))).toBe(
        'INVALID_CARDS',
      );
      expect(JSON.stringify(tight)).toBe(before);
      // One card still fits (52 - 1 = 51).
      expect(act(tight, use('c1', tight.hand[0]!.id)).state.deck).toHaveLength(51);
    });

    /** A thinned deck whose draw pile is already empty and with few cards left in hand. */
    const dryHand = (state: RunState, inHand: number): RunState => {
      const deck = state.deck.slice(0, 30);
      return { ...state, deck, drawPile: [], hand: deck.slice(0, inHand), handsLeft: 2 };
    };

    it('scrap is refused with WOULD_EMPTY_HAND when it would leave the hand empty, changing nothing', () => {
      const base = deepFreeze(inventory(dryHand(inBlind(), 2), 'scrap'));
      const before = JSON.stringify(base);
      expect(errorCode(base, use('c1', ...base.hand.map((c) => c.id)))).toBe('WOULD_EMPTY_HAND');
      expect(JSON.stringify(base)).toBe(before);
      // One card still leaves a card in hand.
      const { state } = act(base, use('c1', base.hand[0]!.id));
      expect(state.hand).toHaveLength(1);
      expect(state.status).toBe('in_progress');
    });

    it('destroying the whole hand deals a completely new one', () => {
      const wipe: ConsumableDefinition = {
        id: 'wipe',
        cost: 3,
        targets: { min: 1, max: 8 },
        ops: [{ op: 'destroyCards' }],
      };
      const base = inventory(inBlind(), 'wipe');
      const ids = base.hand.map((c) => c.id);
      const drawnIds = base.drawPile.slice(0, 8).map((c) => c.id);
      const { state, events } = act(base, use('c1', ...ids), withContent(wipe));
      expect(state.hand.map((c) => c.id)).toEqual(drawnIds);
      expect(state.deck).toHaveLength(44);
      expect(state.drawPile).toHaveLength(base.drawPile.length - 8);
      expect(events[1]).toEqual({ type: 'cardsDrawn', cardIds: drawnIds });
    });

    it('twin adds an exact copy with a new id to the deck and to the hand', () => {
      const base = inventory(inBlind(), 'twin');
      const id = base.hand[2]!.id;
      const patched = patchCard(base, id, { enhancement: 'reinforced' });
      const original = patched.hand[2]!;
      const { state, events } = act(patched, use('c1', id));
      expect(state.deck).toHaveLength(53);
      expect(state.hand).toHaveLength(9);
      expect(state.nextCardNumber).toBe(2);
      const copy = state.hand.at(-1)!;
      expect(copy).toEqual({ ...original, id: 'x1' });
      expect(copy.enhancement).toBe('reinforced');
      expect(state.deck.at(-1)).toEqual(copy);
      expect(state.hand.find((c) => c.id === id)).toEqual(original);
      expect(state.drawPile).toEqual(patched.drawPile);
      expect(events).toEqual([
        { type: 'consumableUsed', instanceId: 'c1', consumableId: 'twin', cardIds: [id] },
      ]);
    });

    it('a second twin creates x2 and the ids stay unique', () => {
      const base = inventory(inBlind(), 'twin', 'twin');
      const first = act(base, use('c1', base.hand[0]!.id)).state;
      const second = act(first, use('c2', first.hand[0]!.id)).state;
      expect(second.hand.slice(-2).map((c) => c.id)).toEqual(['x1', 'x2']);
      expect(second.nextCardNumber).toBe(3);
      expect(second.deck).toHaveLength(54);
      expect(hasUniqueIds(second.deck)).toBe(true);
      expect(hasUniqueIds(piles(second))).toBe(true);
    });

    it('a copy can be played, and the next blind shuffles all 53 cards', () => {
      const base = inEasyBlind('twin');
      const afterTwin = act(base, use('c1', base.hand[0]!.id)).state;
      const { state: shop, events } = act(afterTwin, { type: 'play', cardIds: ['x1'] });
      expect(events.find((e) => e.type === 'handScored')).toMatchObject({ playedIds: ['x1'] });
      expect(shop.phase).toBe('shop');
      const next = nextBlind(shop).state;
      expect(next.hand.length + next.drawPile.length).toBe(53);
      expect(next.hand).toHaveLength(next.handSize);
      expect(hasUniqueIds(piles(next))).toBe(true);
      expect(piles(next).some((c) => c.id === 'x1')).toBe(true);
    });

    it('does not refill the hand beyond handSize after a copy', () => {
      const base = inventory(inBlind(), 'twin');
      const afterTwin = act(base, use('c1', base.hand[0]!.id)).state;
      const { state } = act(afterTwin, { type: 'discard', cardIds: [afterTwin.hand[1]!.id] });
      expect(state.hand).toHaveLength(8);
    });
  });

  describe('selling', () => {
    it('in a blind adds the sell value and removes the instance', () => {
      const base = inventory(inBlind(), 'paint_s', 'study_pair');
      const { state, events } = act(base, { type: 'sellConsumable', instanceId: 'c2' });
      const value = consumableSellValue(base.consumables[1]!);
      expect(value).toBe(1);
      expect(state.money).toBe(base.money + value);
      expect(state.consumables).toEqual([{ instanceId: 'c1', consumableId: 'paint_s' }]);
      expect(events).toEqual([{ type: 'consumableSold', instanceId: 'c2', money: state.money }]);
    });

    it('works in the shop too', () => {
      const base = inventory(inShop(), 'study_pair');
      const { state } = act(base, { type: 'sellConsumable', instanceId: 'c1' });
      expect(state.money).toBe(base.money + 1);
      expect(state.consumables).toEqual([]);
    });

    it('selling the same instance twice fails', () => {
      const once = act(inventory(inBlind(), 'study_pair'), {
        type: 'sellConsumable',
        instanceId: 'c1',
      }).state;
      expect(errorCode(once, { type: 'sellConsumable', instanceId: 'c1' })).toBe(
        'INVALID_CONSUMABLE',
      );
    });
  });

  it('both actions fail with RUN_OVER once the run has ended', () => {
    const over = act(inventory(inBlind(), 'study_pair'), { type: 'abandon' }).state;
    expect(errorCode(over, { type: 'applyConsumable', instanceId: 'c1' })).toBe('RUN_OVER');
    expect(errorCode(over, { type: 'sellConsumable', instanceId: 'c1' })).toBe('RUN_OVER');
  });
});

describe('save/load with card-changing consumables', () => {
  it('keeps playing after a JSON round trip and replays to the same state', () => {
    // Exactly paint, twin and scrap in the pool, three offers: the shop always sells all three.
    const content: RunContent = {
      ...DEFAULT_CONTENT,
      consumables: DEFAULT_CONTENT.consumables.filter((c) =>
        ['paint_h', 'twin', 'scrap'].includes(c.id),
      ),
    };
    const config: RunConfig = {
      ...EASY,
      startingMoney: 50,
      consumableSlots: 3,
      shopConsumableOffers: 3,
    };
    const actions: RunAction[] = [];
    const step = (state: RunState, action: RunAction) => {
      actions.push(action);
      return act(state, action, content).state;
    };

    let state = createRun('save-load', config, content).state;
    state = step(state, { type: 'play', cardIds: [state.hand[0]!.id] });
    expect(state.phase).toBe('shop');
    state.shop.forEach((offer, i) => {
      if (offer.kind === 'consumable') state = step(state, { type: 'buy', offerIndex: i });
    });
    expect(state.consumables.map((c) => c.consumableId).sort()).toEqual([
      'paint_h',
      'scrap',
      'twin',
    ]);
    state = step(state, { type: 'leaveShop' });
    state = step(state, { type: 'startBlind' });

    const instanceOf = (id: string) =>
      state.consumables.find((c) => c.consumableId === id)!.instanceId;
    state = step(state, {
      type: 'applyConsumable',
      instanceId: instanceOf('paint_h'),
      cardIds: [state.hand[0]!.id],
    });
    state = step(state, {
      type: 'applyConsumable',
      instanceId: instanceOf('twin'),
      cardIds: [state.hand[1]!.id],
    });
    state = step(state, {
      type: 'applyConsumable',
      instanceId: instanceOf('scrap'),
      cardIds: [state.hand[2]!.id],
    });
    expect(state.nextCardNumber).toBe(2);
    expect(state.deck).toHaveLength(52);

    // Save + load, then keep playing from the loaded state.
    state = JSON.parse(JSON.stringify(state)) as RunState;
    expect(hasUniqueIds([...state.hand, ...state.drawPile])).toBe(true);
    state = step(state, { type: 'play', cardIds: [state.hand[0]!.id] });
    expect(hasUniqueIds([...state.hand, ...state.drawPile])).toBe(true);
    expect(hasUniqueIds(state.deck)).toBe(true);

    expect(replayRun({ seed: 'save-load', config, actions }, content).state).toEqual(state);
  });
});

describe('packs and vouchers in the shop', () => {
  const atShop = (seed = 'shop', config: Partial<RunConfig> = {}) =>
    playFirst(createRun(seed, { ...EASY, startingMoney: 50, ...config }).state).state;

  it('lays out jokers, consumables, two packs and one voucher', () => {
    const { shop } = atShop();
    expect(shop.map((o) => o.kind)).toEqual([
      'joker',
      'joker',
      'consumable',
      'consumable',
      'pack',
      'pack',
      'voucher',
    ]);
    const packs = shop.filter((o) => o.kind === 'pack');
    expect(new Set(packs.map((o) => (o.kind === 'pack' ? o.packId : ''))).size).toBe(2);
    for (const offer of shop) {
      const cost =
        offer.kind === 'pack'
          ? DEFAULT_CONTENT.packs.find((p) => p.id === offer.packId)?.cost
          : offer.kind === 'voucher'
            ? DEFAULT_CONTENT.vouchers.find((v) => v.id === offer.voucherId)?.cost
            : offer.price;
      expect(offer.price).toBe(cost);
      expect(offer.sold).toBe(false);
    }
  });

  it('keeps the joker-then-consumable draw order, and the Maestro seed buyable at offer 0', () => {
    const ids = (seed: string) =>
      atShop(seed)
        .shop.slice(0, 4)
        .map((o) =>
          o.kind === 'joker' ? o.jokerId : o.kind === 'consumable' ? o.consumableId : o.kind,
        );
    // Re-recorded in 5c (catalog of 27 jokers), 5d (rarity weights) with the copying jokers (8 rares) and with the
    // seals (4 more consumables). Consumables are drawn after the jokers.
    expect(ids('shop')).toEqual(['war_chest', 'boss_breather', 'study_two_pair', 'paint_s']);
    expect(ids('E2E-9')).toEqual(['tip_jar', 'thin_deck', 'gild', 'study_high_card']);
    // The Maestro flow buys offer 0 with what the first blind pays: it must be a joker it can afford.
    const state = atShop('E2E-9');
    expect(state.shop[0]).toMatchObject({ kind: 'joker', jokerId: 'tip_jar', price: 4 });
    expect(state.shop[0]!.price).toBeLessThanOrEqual(state.money);
  });

  it('sorts packs and vouchers from the pack stream only', () => {
    const before = createRun('shop', { ...EASY, startingMoney: 50 }).state;
    const after = atShop();
    expect(after.rng.pack).not.toEqual(before.rng.pack);
    const rerolled = act(after, { type: 'reroll' }).state;
    expect(rerolled.rng.pack).toEqual(after.rng.pack);
    expect(rerolled.rng.shop).not.toEqual(after.rng.shop);
  });

  it('reroll keeps the packs and the voucher and only changes jokers and consumables', () => {
    const shop = atShop();
    const rerolled = act(shop, { type: 'reroll' }).state;
    expect(rerolled.shop.slice(4)).toEqual(shop.shop.slice(4));
    expect(rerolled.shop.map((o) => o.kind)).toEqual(shop.shop.map((o) => o.kind));
  });

  it('offers no voucher when none are left in the catalog', () => {
    const noVouchers: RunContent = { ...DEFAULT_CONTENT, vouchers: [] };
    const state = playFirst(
      createRun('shop', { ...EASY, startingMoney: 50 }, noVouchers).state,
      1,
      noVouchers,
    ).state;
    expect(state.shop.some((o) => o.kind === 'voucher')).toBe(false);
  });

  it('never offers a voucher that was already bought', () => {
    const all = DEFAULT_CONTENT.vouchers.map((v) => v.id);
    const created = createRun('shop', { ...EASY, startingMoney: 50 }).state;
    const state = playFirst({ ...created, vouchers: all }).state;
    expect(state.shop.some((o) => o.kind === 'voucher')).toBe(false);
    const partly = playFirst({ ...created, vouchers: all.slice(1) }).state;
    expect(partly.shop.filter((o) => o.kind === 'voucher')).toEqual([
      { kind: 'voucher', voucherId: all[0], price: DEFAULT_CONTENT.vouchers[0]!.cost, sold: false },
    ]);
  });

  it('starts with no vouchers, no open pack and a pack stream, in state version 6', () => {
    const { state } = createRun('x');
    expect(RUN_STATE_VERSION).toBe(6);
    expect([state.version, state.vouchers, state.openPack]).toEqual([6, [], null]);
    expect(state.rng.pack).toBeDefined();
  });
});

describe('vouchers', () => {
  const only = (
    id: string,
    modifiers?: RunContent['vouchers'][number]['modifiers'],
  ): RunContent => ({
    ...DEFAULT_CONTENT,
    vouchers: DEFAULT_CONTENT.vouchers
      .filter((v) => v.id === id)
      .map((v) => (modifiers ? { ...v, modifiers } : v)),
  });
  const shopWith = (
    id: string,
    config: Partial<RunConfig> = {},
    modifiers?: Parameters<typeof only>[1],
  ) => {
    const content = only(id, modifiers);
    const created = createRun('vouchers', { ...EASY, startingMoney: 50, ...config }, content).state;
    return { content, state: playFirst(created, 1, content).state };
  };
  const VOUCHER_INDEX = 6;
  const buyVoucher = (state: RunState, content: RunContent) =>
    act(state, { type: 'buy', offerIndex: VOUCHER_INDEX }, content);

  it('charges the exact price, marks the offer sold and records the voucher', () => {
    const { state, content } = shopWith('extra_hand');
    const bought = buyVoucher(state, content);
    expect(bought.state.money).toBe(state.money - 10);
    expect(bought.state.shop[VOUCHER_INDEX]).toMatchObject({ kind: 'voucher', sold: true });
    expect(bought.state.vouchers).toEqual(['extra_hand']);
    expect(bought.events.map((e) => e.type)).toEqual(['bought', 'voucherBought']);
    expect(bought.events[1]).toEqual({ type: 'voucherBought', voucherId: 'extra_hand' });
  });

  it('extra_hand and extra_discard count from the next blind, not the current one', () => {
    for (const [id, key, left] of [
      ['extra_hand', 'hands', 'handsLeft'],
      ['extra_discard', 'discards', 'discardsLeft'],
    ] as const) {
      const { state, content } = shopWith(id);
      const bought = buyVoucher(state, content).state;
      expect(bought.config[key]).toBe(DEFAULT_RUN_CONFIG[key] + 1);
      expect(bought[left]).toBe(state[left]);
      const next = nextBlind(bought, content).state;
      expect(next[left]).toBe(DEFAULT_RUN_CONFIG[key] + 1);
    }
  });

  it('joker_slot and consumable_slot make room for one more', () => {
    const jokers = shopWith('joker_slot', { jokerSlots: 1 });
    const full = act(jokers.state, { type: 'buy', offerIndex: 0 }, jokers.content).state;
    expect(errorOf(full, { type: 'buy', offerIndex: 1 })).toBe('NO_JOKER_SLOT');
    const roomy = buyVoucher(full, jokers.content).state;
    expect(roomy.config.jokerSlots).toBe(2);
    expect(act(roomy, { type: 'buy', offerIndex: 1 }, jokers.content).state.jokers).toHaveLength(2);

    const items = shopWith('consumable_slot', { consumableSlots: 1 });
    const filled = act(items.state, { type: 'buy', offerIndex: 2 }, items.content).state;
    expect(errorOf(filled, { type: 'buy', offerIndex: 3 })).toBe('NO_CONSUMABLE_SLOT');
    const wider = buyVoucher(filled, items.content).state;
    expect(wider.config.consumableSlots).toBe(2);
    expect(
      act(wider, { type: 'buy', offerIndex: 3 }, items.content).state.consumables,
    ).toHaveLength(2);
  });

  it('interest_cap raises the interest paid when a blind is beaten', () => {
    const interestAfterNextWin = (id: string | null) => {
      const { state, content } = shopWith(id ?? 'extra_hand');
      const ready = id ? buyVoucher(state, content).state : state;
      const playing = nextBlind(ready, content).state;
      const won = playFirst(playing, 1, content);
      const paid = won.events.find((e) => e.type === 'roundWon');
      return paid?.type === 'roundWon' ? paid.interest : -1;
    };
    expect(interestAfterNextWin(null)).toBe(DEFAULT_RUN_CONFIG.interestCap);
    expect(interestAfterNextWin('interest_cap')).toBe(DEFAULT_RUN_CONFIG.interestCap + 1);
  });

  it('cheap_reroll lowers the base and the current reroll cost, never below 0', () => {
    const { state, content } = shopWith('cheap_reroll');
    const cheaper = buyVoucher(state, content).state;
    expect([cheaper.config.rerollBaseCost, cheaper.rerollCost]).toEqual([2, state.rerollCost - 1]);

    const free = shopWith('cheap_reroll', {}, [{ key: 'rerollBaseCost', delta: -99 }]);
    const zero = buyVoucher(free.state, free.content).state;
    expect([zero.config.rerollBaseCost, zero.rerollCost]).toEqual([0, 0]);
  });

  it('does not mutate the previous config and rejects poor or repeated purchases', () => {
    const { state, content } = shopWith('extra_hand');
    const bought = buyVoucher(state, content).state;
    expect(state.config.hands).toBe(DEFAULT_RUN_CONFIG.hands);
    expect(bought.config).not.toBe(state.config);
    expect(errorOf({ ...state, money: 9 }, { type: 'buy', offerIndex: VOUCHER_INDEX })).toBe(
      'NOT_ENOUGH_MONEY',
    );
    const result = runReducer(bought, { type: 'buy', offerIndex: VOUCHER_INDEX }, content);
    expect(result.ok ? 'ok' : result.error.code).toBe('INVALID_OFFER');
  });

  it('is reproduced by replayRun', () => {
    const content = only('extra_hand');
    const config = { ...EASY, startingMoney: 50 };
    const first = createRun('vouchers', config, content).state.hand[0]!.id;
    const actions: RunAction[] = [
      { type: 'play', cardIds: [first] },
      { type: 'buy', offerIndex: VOUCHER_INDEX },
      { type: 'leaveShop' },
      { type: 'startBlind' },
    ];
    const replayed = replayRun({ seed: 'vouchers', config, actions }, content).state;
    expect(replayed.config.hands).toBe(DEFAULT_RUN_CONFIG.hands + 1);
    expect(replayed.vouchers).toEqual(['extra_hand']);
    expect(replayed.handsLeft).toBe(DEFAULT_RUN_CONFIG.hands + 1);
  });

  it('never offers a bought voucher again', () => {
    const { state, content } = shopWith('extra_hand');
    const bought = buyVoucher(state, content).state;
    const next = playFirst(nextBlind(bought, content).state, 1, content).state;
    expect(next.phase).toBe('shop');
    expect(next.shop.some((o) => o.kind === 'voucher')).toBe(false);
  });
});

describe('packs', () => {
  const PACK_INDEX = 4;
  const withPack = (id: string, extra: Partial<RunContent> = {}): RunContent => ({
    ...DEFAULT_CONTENT,
    packs: DEFAULT_CONTENT.packs.filter((p) => p.id === id),
    ...extra,
  });
  const shopWith = (content: RunContent, config: Partial<RunConfig> = {}) =>
    playFirst(
      createRun('packs', { ...EASY, startingMoney: 50, ...config }, content).state,
      1,
      content,
    ).state;
  const openPack = (id: string, config: Partial<RunConfig> = {}) => {
    const content = withPack(id);
    const state = shopWith(content, config);
    return { content, state, opened: act(state, { type: 'buy', offerIndex: PACK_INDEX }, content) };
  };
  const pick = (itemIndex: number): RunAction => ({ type: 'pickFromPack', itemIndex });
  const codeOf = (state: RunState, action: RunAction, content: RunContent) => {
    const result = runReducer(state, action, content);
    return result.ok ? 'ok' : result.error.code;
  };

  it('opens each kind of pack with `size` distinct options, charging the price', () => {
    for (const def of DEFAULT_CONTENT.packs) {
      const { state, opened } = openPack(def.id);
      expect(opened.state.money).toBe(state.money - def.cost);
      expect(opened.state.shop[PACK_INDEX]).toMatchObject({ kind: 'pack', sold: true });
      expect(opened.events.map((e) => e.type)).toEqual(['bought', 'packOpened']);
      const open = opened.state.openPack!;
      expect([open.packId, open.picksLeft, open.items.length]).toEqual([
        def.id,
        def.picks,
        def.size,
      ]);
      expect(open.items.every((i) => !i.taken && i.kind === def.kind)).toBe(true);
      const keys = open.items.map((i) =>
        i.kind === 'joker'
          ? i.jokerId
          : i.kind === 'consumable'
            ? i.consumableId
            : `${i.rank}${i.suit}`,
      );
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('card packs only offer enhanced cards from the content', () => {
    const { opened } = openPack('pack_card');
    const known = DEFAULT_CONTENT.enhancements.map((e) => e.id);
    for (const item of opened.state.openPack!.items) {
      expect(item.kind === 'card' && known.includes(item.enhancement)).toBe(true);
    }
  });

  it('joker packs never offer a joker already owned', () => {
    const content = withPack('pack_joker');
    const state = shopWith(content);
    const owned = act(state, { type: 'buy', offerIndex: 0 }, content).state;
    const items = act(owned, { type: 'buy', offerIndex: PACK_INDEX }, content).state.openPack!
      .items;
    const ownedId = owned.jokers[0]!.jokerId;
    expect(items.some((i) => i.kind === 'joker' && i.jokerId === ownedId)).toBe(false);
  });

  it('is deterministic and draws only from the pack stream', () => {
    const first = openPack('pack_joker');
    const second = openPack('pack_joker');
    expect(first.opened.state.openPack).toEqual(second.opened.state.openPack);
    expect(first.opened.state.rng.shop).toEqual(first.state.rng.shop);
    expect(first.opened.state.rng.pack).not.toEqual(first.state.rng.pack);
  });

  it('picking a joker, a consumable or a card puts it where it belongs and closes the pack', () => {
    const joker = openPack('pack_joker');
    const afterJoker = act(joker.opened.state, pick(0), joker.content);
    const item = joker.opened.state.openPack!.items[0]!;
    const def = DEFAULT_CONTENT.jokers.find((j) => item.kind === 'joker' && j.id === item.jokerId)!;
    expect(afterJoker.state.jokers).toEqual([
      { instanceId: 'j1', jokerId: def.id, state: { ...def.initialState } },
    ]);
    expect(afterJoker.state.openPack).toBeNull();
    expect(afterJoker.events).toEqual([{ type: 'packPicked', itemIndex: 0 }]);

    const consumable = openPack('pack_consumable');
    const picked = consumable.opened.state.openPack!.items[1]!;
    const afterConsumable = act(consumable.opened.state, pick(1), consumable.content).state;
    expect(afterConsumable.consumables).toEqual([
      { instanceId: 'c1', consumableId: picked.kind === 'consumable' ? picked.consumableId : '' },
    ]);

    const card = openPack('pack_card');
    const chosen = card.opened.state.openPack!.items[2]!;
    const afterCard = act(card.opened.state, pick(2), card.content).state;
    expect(afterCard.deck).toHaveLength(53);
    expect(afterCard.deck[52]).toEqual({
      id: 'x1',
      ...(chosen.kind === 'card'
        ? { suit: chosen.suit, rank: chosen.rank, enhancement: chosen.enhancement }
        : {}),
    });
    expect(hasUniqueIds(afterCard.deck)).toBe(true);
    expect(afterCard.nextCardNumber).toBe(2);
  });

  it('takes several picks, marks taken items and refuses the same item twice', () => {
    const content = withPack('pack_consumable');
    const two: RunContent = { ...content, packs: [{ ...content.packs[0]!, picks: 2 }] };
    const opened = act(shopWith(two), { type: 'buy', offerIndex: PACK_INDEX }, two).state;
    const once = act(opened, pick(0), two).state;
    expect(once.openPack!.picksLeft).toBe(1);
    expect(once.openPack!.items.map((i) => i.taken)).toEqual([true, false, false]);
    expect(codeOf(once, pick(0), two)).toBe('INVALID_PACK_ITEM');
    const twice = act(once, pick(2), two).state;
    expect(twice.openPack).toBeNull();
    expect(twice.consumables).toHaveLength(2);
  });

  it('skipping closes the pack, also after a partial pick', () => {
    const { opened, content } = openPack('pack_joker');
    const skipped = act(opened.state, { type: 'skipPack' }, content);
    expect(skipped.state.openPack).toBeNull();
    expect(skipped.events).toEqual([{ type: 'packSkipped' }]);
    expect(skipped.state.jokers).toEqual([]);

    const two: RunContent = { ...content, packs: [{ ...content.packs[0]!, picks: 2 }] };
    const reopened = act(shopWith(two), { type: 'buy', offerIndex: PACK_INDEX }, two).state;
    const partly = act(reopened, pick(0), two).state;
    expect(act(partly, { type: 'skipPack' }, two).state.openPack).toBeNull();
  });

  it('refuses to open a pack with no free slot, without charging', () => {
    const jokers = withPack('pack_joker');
    const full = act(
      shopWith(jokers, { jokerSlots: 1 }),
      { type: 'buy', offerIndex: 0 },
      jokers,
    ).state;
    expect(codeOf(full, { type: 'buy', offerIndex: PACK_INDEX }, jokers)).toBe('NO_JOKER_SLOT');

    const items = withPack('pack_consumable');
    const stocked = act(
      shopWith(items, { consumableSlots: 1 }),
      { type: 'buy', offerIndex: 2 },
      items,
    ).state;
    expect(codeOf(stocked, { type: 'buy', offerIndex: PACK_INDEX }, items)).toBe(
      'NO_CONSUMABLE_SLOT',
    );
  });

  it('fails a pick with no free slot, keeping the pack open and the state unchanged', () => {
    const { opened, content } = openPack('pack_joker', { jokerSlots: 1 });
    const crowded: RunState = {
      ...opened.state,
      jokers: [{ instanceId: 'j9', jokerId: 'tip_jar', state: {} }],
    };
    expect(codeOf(crowded, pick(0), content)).toBe('NO_JOKER_SLOT');

    const { opened: itemPack, content: itemContent } = openPack('pack_consumable', {
      consumableSlots: 1,
    });
    const stocked: RunState = {
      ...itemPack.state,
      consumables: [{ instanceId: 'c9', consumableId: 'study_pair' }],
    };
    expect(codeOf(stocked, pick(0), itemContent)).toBe('NO_CONSUMABLE_SLOT');
    // The reducer never mutates: the open pack is still all untaken.
    expect(stocked.openPack!.items.every((i) => !i.taken)).toBe(true);
  });

  it('locks the shop while a pack is open', () => {
    const { opened, content } = openPack('pack_joker');
    const locked: RunAction[] = [
      { type: 'buy', offerIndex: 0 },
      { type: 'reroll' },
      { type: 'leaveShop' },
      { type: 'sellJoker', instanceId: 'j1' },
      { type: 'applyConsumable', instanceId: 'c1' },
      { type: 'sellConsumable', instanceId: 'c1' },
      { type: 'moveJoker', from: 0, to: 1 },
    ];
    for (const action of locked) expect(codeOf(opened.state, action, content)).toBe('PACK_OPEN');
    expect(act(opened.state, { type: 'abandon' }, content).state.status).toBe('abandoned');
  });

  it('rejects picks and skips without an open pack and picks out of range', () => {
    const { state, opened, content } = openPack('pack_joker');
    expect(codeOf(state, pick(0), content)).toBe('NO_PACK_OPEN');
    expect(codeOf(state, { type: 'skipPack' }, content)).toBe('NO_PACK_OPEN');
    expect(codeOf(opened.state, pick(-1), content)).toBe('INVALID_PACK_ITEM');
    expect(codeOf(opened.state, pick(99), content)).toBe('INVALID_PACK_ITEM');
  });

  it('offers what the catalog has and refuses a pack with nothing to offer', () => {
    const two: RunContent = {
      ...withPack('pack_joker'),
      jokers: DEFAULT_CONTENT.jokers.slice(0, 2),
    };
    // No jokers on sale (they would be left out of the pack), so both catalog jokers are candidates.
    const state = shopWith(two, { shopJokerOffers: 0 });
    const twoPackIndex = state.shop.findIndex((o) => o.kind === 'pack');
    expect(
      act(state, { type: 'buy', offerIndex: twoPackIndex }, two).state.openPack!.items,
    ).toHaveLength(2);

    const one: RunContent = {
      ...withPack('pack_joker'),
      jokers: DEFAULT_CONTENT.jokers.slice(0, 1),
    };
    const owned: RunState = {
      ...shopWith(one),
      jokers: [{ instanceId: 'j1', jokerId: one.jokers[0]!.id, state: {} }],
    };
    // With one joker in the catalog the shop has only one joker offer, so the pack moves up.
    const packIndex = owned.shop.findIndex((o) => o.kind === 'pack');
    expect(codeOf(owned, { type: 'buy', offerIndex: packIndex }, one)).toBe('INVALID_OFFER');
  });

  it('survives a save and load with the pack open', () => {
    const { opened, content } = openPack('pack_card');
    const loaded = JSON.parse(JSON.stringify(opened.state)) as RunState;
    expect(loaded.openPack).toEqual(opened.state.openPack);
    expect(act(loaded, pick(0), content).state.deck).toHaveLength(53);
  });

  it('is reproduced by replayRun', () => {
    const content = withPack('pack_card');
    const config = { ...EASY, startingMoney: 50 };
    const first = createRun('packs', config, content).state.hand[0]!.id;
    const actions: RunAction[] = [
      { type: 'play', cardIds: [first] },
      { type: 'buy', offerIndex: PACK_INDEX },
      pick(1),
      { type: 'leaveShop' },
      { type: 'startBlind' },
    ];
    const once = replayRun({ seed: 'packs', config, actions }, content).state;
    const again = replayRun({ seed: 'packs', config, actions }, content).state;
    expect(once).toEqual(again);
    expect(once.deck).toHaveLength(53);
  });

  it('joker packs never offer a joker that is on sale in the shop, so no joker is owned twice', () => {
    for (let n = 0; n < 40; n++) {
      const content = withPack('pack_joker');
      const config = { ...EASY, startingMoney: 100 };
      const created = createRun(`dupes-${n}`, config, content).state;
      const shop = playFirst(created, 1, content).state;
      const onSale = shop.shop.flatMap((o) => (o.kind === 'joker' && !o.sold ? [o.jokerId] : []));
      const opened = act(shop, { type: 'buy', offerIndex: PACK_INDEX }, content).state.openPack!;
      const offered = opened.items.map((i) => (i.kind === 'joker' ? i.jokerId : ''));
      expect(offered.filter((id) => onSale.includes(id))).toEqual([]);
    }
  });
});

describe('score stream', () => {
  const flipper: JokerDefinition = {
    id: 'flipper',
    rarity: 'common',
    cost: 1,
    onHandScored: (_self, ctx) => (ctx.roll(1, 2) ? { mult: 50 } : undefined),
  };
  const luckContent: RunContent = { ...DEFAULT_CONTENT, jokers: [flipper] };
  /** A run holding the flipper from the start (the shop is not needed). */
  const withFlipper = (seed: string): RunState => {
    const { state } = createRun(seed, DEFAULT_RUN_CONFIG, luckContent);
    return { ...state, jokers: [{ instanceId: 'j1', jokerId: 'flipper', state: {} }] };
  };

  it('has its own sub-stream, apart from shop and pack', () => {
    const { rng } = createRun('seed').state;
    expect(rng.score).toBeDefined();
    expect(rng.score).not.toEqual(rng.shop);
    expect(rng.score).not.toEqual(rng.pack);
  });

  it('a hand without luck leaves every stream except deck alone', () => {
    const before = createRun('seed').state;
    const after = playFirst(before).state;
    expect(after.phase).toBe('blind');
    expect(after.rng.score).toEqual(before.rng.score);
    expect(after.rng.shop).toEqual(before.rng.shop);
    expect(after.rng.pack).toEqual(before.rng.pack);
  });

  it('a hand with a roll advances only the score stream (and the draw)', () => {
    const before = withFlipper('seed');
    const after = playFirst(before, 1, luckContent).state;
    expect(after.phase).toBe('blind');
    expect(after.rng.score).not.toEqual(before.rng.score);
    expect(after.rng.shop).toEqual(before.rng.shop);
    expect(after.rng.pack).toEqual(before.rng.pack);
    expect(after.rng.boss).toEqual(before.rng.boss);
  });

  it('replaying the same log gives the same state, events and luck', () => {
    const log = (state: RunState) => {
      const first = playFirst(state, 1, luckContent);
      return first;
    };
    const a = log(withFlipper('same'));
    const b = log(withFlipper('same'));
    expect(a.state).toEqual(b.state);
    expect(a.events).toEqual(b.events);
    // And the whole-run replay API keeps working with the extra stream.
    const created = createRun('replay', EASY, luckContent);
    const played = playFirst(created.state, 2, luckContent);
    const replayed = replayRun(
      {
        seed: 'replay',
        config: EASY,
        actions: [{ type: 'play', cardIds: created.state.hand.slice(0, 2).map((c) => c.id) }],
      },
      luckContent,
    );
    expect(replayed.state).toEqual(played.state);
  });

  it('the saved-run version is 6', () => {
    expect(RUN_STATE_VERSION).toBe(6);
  });
});

describe('joker editions', () => {
  const WITH_EDITIONS: RunConfig = { ...EASY, startingMoney: 50, editionOneIn: 8 };
  const WITHOUT: RunConfig = { ...WITH_EDITIONS, editionOneIn: 0 };
  const shopAt = (seed: string, config = WITH_EDITIONS): RunState =>
    playFirst(createRun(seed, config).state).state;
  const seeds = Array.from({ length: 200 }, (_, i) => `ed-${i}`);
  const editionOf = (offer: RunState['shop'][number]) =>
    offer.kind === 'joker' ? offer.edition : undefined;
  const editionCost = (id: string | undefined) =>
    DEFAULT_CONTENT.editions.find((e) => e.id === id)?.cost ?? 0;

  it('does not move which cards are offered: same ids with and without editions', () => {
    const ids = (state: RunState) =>
      state.shop.map((o) =>
        o.kind === 'joker' ? o.jokerId : o.kind === 'consumable' ? o.consumableId : o.kind,
      );
    for (const seed of seeds.slice(0, 20)) {
      expect(ids(shopAt(seed))).toEqual(ids(shopAt(seed, WITHOUT)));
    }
  });

  it('some joker offers come with an edition, and their price adds its surcharge', () => {
    const found = seeds
      .flatMap((seed) => shopAt(seed).shop)
      .filter((o) => o.kind === 'joker' && o.edition !== undefined);
    expect(found.length).toBeGreaterThan(0);
    for (const offer of found) {
      if (offer.kind !== 'joker') continue;
      const cost = DEFAULT_CONTENT.jokers.find((j) => j.id === offer.jokerId)!.cost;
      expect(offer.price).toBe(cost + editionCost(offer.edition));
    }
  });

  it('never puts editions on consumables, packs or vouchers', () => {
    for (const seed of seeds.slice(0, 50)) {
      for (const offer of shopAt(seed).shop) {
        if (offer.kind !== 'joker') expect(offer).not.toHaveProperty('edition');
      }
    }
  });

  it('buying an edited offer keeps the edition on the owned joker', () => {
    const state = seeds.map((s) => shopAt(s)).find((st) => st.shop.some((o) => editionOf(o)))!;
    const index = state.shop.findIndex((o) => editionOf(o) !== undefined);
    const offer = state.shop[index]!;
    const bought = act(state, { type: 'buy', offerIndex: index }).state;
    expect(bought.jokers[0]!.edition).toBe(editionOf(offer));
    expect(bought.money).toBe(state.money - offer.price);
  });

  it('a plain offer gives a joker with no edition property', () => {
    const state = shopAt('plain', WITHOUT);
    expect(act(state, { type: 'buy', offerIndex: 0 }).state.jokers[0]).not.toHaveProperty(
      'edition',
    );
  });

  it('sells for half the price including the surcharge, at least $1', () => {
    const cheap: RunContent = {
      ...DEFAULT_CONTENT,
      jokers: [{ ...DEFAULT_CONTENT.jokers[0]!, id: 'cheap', cost: 1 }],
    };
    const instance = { instanceId: 'j1', jokerId: 'cheap', state: {} };
    expect(jokerSellValue(instance, cheap)).toBe(1);
    expect(jokerSellValue({ ...instance, edition: 'foil' }, cheap)).toBe(1); // floor(3 / 2)
    expect(jokerSellValue({ ...instance, edition: 'poly' }, cheap)).toBe(2); // floor(5 / 2)
    const six = { ...instance, jokerId: 'minimalist' };
    expect(jokerSellValue({ ...six, edition: 'holo' })).toBe(4); // floor((6 + 3) / 2)
  });

  it('a reroll rolls editions again, and the whole run replays the same', () => {
    const rerolled = seeds
      .map((seed) => act(shopAt(seed), { type: 'reroll' }).state)
      .find((st) => st.shop.some((o) => editionOf(o) !== undefined));
    expect(rerolled).toBeDefined();
    const first = createRun(seeds[0]!, WITH_EDITIONS).state;
    const log = {
      seed: seeds[0]!,
      config: WITH_EDITIONS,
      actions: [
        { type: 'play' as const, cardIds: [first.hand[0]!.id] },
        { type: 'reroll' as const },
      ],
    };
    expect(replayRun(log).state).toEqual(replayRun(log).state);
  });

  it('jokers from a pack never carry an edition', () => {
    const state = shopAt('pack');
    const open = {
      ...state,
      openPack: {
        packId: 'pack_joker',
        picksLeft: 1,
        items: [{ kind: 'joker' as const, jokerId: 'ember', taken: false }],
      },
    };
    const picked = act(open, { type: 'pickFromPack', itemIndex: 0 }).state;
    expect(picked.jokers[0]).not.toHaveProperty('edition');
  });

  describe('ample', () => {
    const ownedWithAmple = (state: RunState): RunState => ({
      ...state,
      jokers: ['ember', 'prism', 'fan', 'saver', 'figurine'].map((jokerId, i) => ({
        instanceId: `j${i + 1}`,
        jokerId,
        state: {},
        ...(i === 4 ? { edition: 'ample' } : {}),
      })),
      nextJokerNumber: 6,
    });

    it('adds a slot while the joker is owned', () => {
      const full = ownedWithAmple(shopAt('ample', WITHOUT));
      expect(jokerSlotsFor(full)).toBe(6);
      expect(jokerSlotsFor({ ...full, jokers: full.jokers.slice(0, 4) })).toBe(5);
    });

    it('lets you buy a sixth joker, then refuses a seventh', () => {
      const full = ownedWithAmple(shopAt('ample', WITHOUT));
      const sixth = act(full, { type: 'buy', offerIndex: 0 }).state;
      expect(sixth.jokers).toHaveLength(6);
      expect(errorOf({ ...sixth, money: 99 }, { type: 'buy', offerIndex: 1 })).toBe(
        'NO_JOKER_SLOT',
      );
    });

    it('selling the ample joker at 6/6 leaves a legal 5/5', () => {
      const full = ownedWithAmple(shopAt('ample', WITHOUT));
      const sixth = act(full, { type: 'buy', offerIndex: 0 }).state;
      const sold = act(sixth, { type: 'sellJoker', instanceId: 'j5' }).state;
      expect(sold.jokers).toHaveLength(5);
      expect(sold.jokers.length).toBeLessThanOrEqual(jokerSlotsFor(sold));
    });

    it('also counts for joker packs: a full rail with ample still opens one', () => {
      const full = { ...ownedWithAmple(shopAt('ample', WITHOUT)), money: 99 };
      const packIndex = full.shop.findIndex((o) => o.kind === 'pack' && o.packId === 'pack_joker');
      expect(packIndex).toBeGreaterThanOrEqual(0);
      expect(act(full, { type: 'buy', offerIndex: packIndex }).state.openPack).not.toBeNull();
    });
  });
});

describe('buying an offer that opens its own slot', () => {
  const full = (): RunState => {
    const state = playFirst(createRun('own-slot', { ...EASY, startingMoney: 50 }).state).state;
    return {
      ...state,
      jokers: ['ember', 'prism', 'fan', 'saver', 'figurine'].map((jokerId, i) => ({
        instanceId: `j${i + 1}`,
        jokerId,
        state: {},
      })),
      nextJokerNumber: 6,
    };
  };
  const withOffer = (state: RunState, edition?: string): RunState => ({
    ...state,
    shop: [
      {
        kind: 'joker',
        jokerId: 'minimalist',
        price: 6,
        sold: false,
        ...(edition ? { edition } : {}),
      },
      ...state.shop.slice(1),
    ],
  });

  it('an ample offer can be bought with the rail full, and leaves it legally at 6/6', () => {
    const bought = act(withOffer(full(), 'ample'), { type: 'buy', offerIndex: 0 }).state;
    expect(bought.jokers).toHaveLength(6);
    expect(bought.jokers[5]!.edition).toBe('ample');
    expect(bought.jokers.length).toBeLessThanOrEqual(jokerSlotsFor(bought));
  });

  it('a plain or foil offer is still refused with the rail full', () => {
    expect(errorOf(withOffer(full()), { type: 'buy', offerIndex: 0 })).toBe('NO_JOKER_SLOT');
    expect(errorOf(withOffer(full(), 'foil'), { type: 'buy', offerIndex: 0 })).toBe(
      'NO_JOKER_SLOT',
    );
  });

  it('jokerFits says the same, for the UI', () => {
    const state = full();
    expect(jokerFits(state)).toBe(false);
    expect(jokerFits(state, 'foil')).toBe(false);
    expect(jokerFits(state, 'ample')).toBe(true);
    expect(jokerFits({ ...state, jokers: state.jokers.slice(1) })).toBe(true);
  });

  it('a second ample fits at 6/6 because it brings its own slot', () => {
    const owned = full();
    const sixth = {
      ...owned,
      jokers: [
        ...owned.jokers.slice(0, 4),
        { ...owned.jokers[4]!, edition: 'ample' },
        { instanceId: 'j6', jokerId: 'steady_hand', state: {} },
      ],
    };
    // 6 jokers, capacity 6: a second ample brings its own slot, so it does fit (7/7).
    expect(jokerFits(sixth, 'ample')).toBe(true);
    expect(jokerFits(sixth)).toBe(false);
  });
});

describe('rarity weights', () => {
  const joker = (id: string, rarity: JokerDefinition['rarity']): JokerDefinition => ({
    id,
    rarity,
    cost: 4,
  });
  const WEIGHTS = DEFAULT_RUN_CONFIG.rarityWeights;
  const rngFor = (n: number) => SeededRng.fromSeed(`w${n}`, 'shop');
  const MIXED = [
    joker('c1', 'common'),
    joker('u1', 'uncommon'),
    joker('r1', 'rare'),
    joker('l1', 'legendary'),
  ];

  it('the default weights are 60 / 30 / 9 / 1 and the version is 6', () => {
    expect(WEIGHTS).toEqual({ common: 60, uncommon: 30, rare: 9, legendary: 1 });
    expect(RUN_STATE_VERSION).toBe(6);
    expect(createRun('v').state.version).toBe(6);
  });

  it('a rarity with weight 0 is never drawn', () => {
    const weights = { ...WEIGHTS, legendary: 0, rare: 0 };
    for (let i = 0; i < 500; i++) {
      const drawn = drawJokers(rngFor(i), MIXED, 2, weights);
      expect(drawn.every((j) => j.rarity === 'common' || j.rarity === 'uncommon')).toBe(true);
    }
  });

  it('draws distinct jokers and at most one legendary', () => {
    const pool = [joker('l1', 'legendary'), joker('l2', 'legendary'), joker('l3', 'legendary')];
    const weights = { common: 0, uncommon: 0, rare: 0, legendary: 5 };
    for (let i = 0; i < 100; i++) {
      const drawn = drawJokers(rngFor(i), pool, 3, weights);
      expect(drawn).toHaveLength(1);
    }
    const mixed = [...pool, joker('c1', 'common'), joker('c2', 'common')];
    for (let i = 0; i < 200; i++) {
      const drawn = drawJokers(rngFor(i), mixed, 4, { ...WEIGHTS, legendary: 1000 });
      expect(new Set(drawn.map((j) => j.id)).size).toBe(drawn.length);
      expect(drawn.filter((j) => j.rarity === 'legendary').length).toBeLessThanOrEqual(1);
    }
  });

  it('when every weight is 0 it draws uniformly, still distinct', () => {
    const zero = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
    const drawn = drawJokers(rngFor(1), MIXED, 3, zero);
    expect(drawn).toHaveLength(3);
    expect(new Set(drawn.map((j) => j.id)).size).toBe(3);
  });

  it('asking for more than the pool has returns what there is', () => {
    expect(drawJokers(rngFor(2), MIXED.slice(0, 2), 5, WEIGHTS)).toHaveLength(2);
    expect(drawJokers(rngFor(3), [], 2, WEIGHTS)).toEqual([]);
  });

  it('the draw follows the weights: commons about 60 %, legendaries under 3 %', () => {
    let common = 0;
    let legendary = 0;
    const N = 3000;
    for (let i = 0; i < N; i++) {
      const [drawn] = drawJokers(rngFor(i), MIXED, 1, WEIGHTS);
      if (drawn!.rarity === 'common') common++;
      if (drawn!.rarity === 'legendary') legendary++;
    }
    expect(common / N).toBeGreaterThan(0.55);
    expect(common / N).toBeLessThan(0.65);
    expect(legendary / N).toBeLessThan(0.03);
  });

  it('with the real catalog the rarities come out at about 60 / 30 / 9 / 1 per offer slot', () => {
    // The weights are per rarity, not per joker: 22 commons do not outweigh 3 legendaries.
    const counts: Record<string, number> = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
    const N = 20000;
    for (let i = 0; i < N; i++) {
      const [drawn] = drawJokers(rngFor(i), DEFAULT_CONTENT.jokers, 1, WEIGHTS);
      counts[drawn!.rarity]! += 1;
    }
    expect(counts.common! / N).toBeGreaterThan(0.57);
    expect(counts.common! / N).toBeLessThan(0.63);
    expect(counts.uncommon! / N).toBeGreaterThan(0.27);
    expect(counts.uncommon! / N).toBeLessThan(0.33);
    expect(counts.rare! / N).toBeGreaterThan(0.07);
    expect(counts.rare! / N).toBeLessThan(0.11);
    expect(counts.legendary! / N).toBeGreaterThan(0.006);
    expect(counts.legendary! / N).toBeLessThan(0.016);
  });

  it('a shop never offers an owned joker or the same joker twice, nor two legendaries', () => {
    const content: RunContent = {
      ...DEFAULT_CONTENT,
      jokers: [...MIXED, joker('l2', 'legendary'), joker('c2', 'common'), joker('c3', 'common')],
    };
    for (let i = 0; i < 50; i++) {
      const config = { ...EASY, startingMoney: 50, shopJokerOffers: 3 };
      const created = createRun(`shop${i}`, config, content).state;
      const owned: RunState = {
        ...created,
        jokers: [{ instanceId: 'j1', jokerId: 'c1', state: {} }],
        nextJokerNumber: 2,
      };
      const atShop = playFirst(owned, 1, content).state;
      const offers = atShop.shop.filter((o) => o.kind === 'joker');
      const ids = offers.map((o) => (o.kind === 'joker' ? o.jokerId : ''));
      expect(ids).not.toContain('c1');
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.filter((id) => id.startsWith('l')).length).toBeLessThanOrEqual(1);
    }
  });

  it('a joker pack draws with the same weights', () => {
    const content: RunContent = {
      ...DEFAULT_CONTENT,
      jokers: [
        joker('c1', 'common'),
        joker('c2', 'common'),
        joker('c3', 'common'),
        joker('r1', 'rare'),
        joker('r2', 'rare'),
        joker('r3', 'rare'),
      ],
      packs: DEFAULT_CONTENT.packs.filter((p) => p.id === 'pack_joker'),
    };
    const config: Partial<RunConfig> = {
      ...EASY,
      startingMoney: 50,
      shopJokerOffers: 0,
      rarityWeights: { common: 0, uncommon: 0, rare: 1, legendary: 0 },
    };
    const atShop = playFirst(
      createRun('pack-w', config as RunConfig, content).state,
      1,
      content,
    ).state;
    const index = atShop.shop.findIndex((o) => o.kind === 'pack');
    const opened = act(atShop, { type: 'buy', offerIndex: index }, content).state.openPack!;
    expect(opened.items).toHaveLength(3);
    for (const item of opened.items)
      expect(item.kind === 'joker' && item.jokerId.startsWith('r')).toBe(true);
  });
});

describe('hand context in a run (5d)', () => {
  it('play passes the real ante, blind and deck size to the jokers', () => {
    const seen: { ante?: number; blind?: string; deckSize?: number; jokerCount?: number } = {};
    const content: RunContent = {
      ...DEFAULT_CONTENT,
      jokers: [
        {
          id: 'probe',
          rarity: 'common',
          cost: 1,
          onHandScored: (_self, ctx) => {
            Object.assign(seen, {
              ante: ctx.ante,
              blind: ctx.blind,
              deckSize: ctx.deckSize,
              jokerCount: ctx.jokerCount,
            });
            return undefined;
          },
        },
      ],
    };
    const created = createRun('ctx', { ...EASY, startingMoney: 50 }, content).state;
    const withJoker: RunState = {
      ...created,
      jokers: [{ instanceId: 'j1', jokerId: 'probe', state: {} }],
      nextJokerNumber: 2,
    };
    playFirst(withJoker, 1, content);
    expect(seen).toEqual({ ante: 1, blind: 'small', deckSize: 52, jokerCount: 1 });
  });
});

describe('onBlindStart (5d)', () => {
  const starter = (
    id: string,
    effect: (ctx: { ante: number; blind: string }) => Record<string, number> | undefined,
    calls?: string[],
  ): JokerDefinition => ({
    id,
    rarity: 'common',
    cost: 1,
    onBlindStart: (_self, ctx) => {
      calls?.push(`${ctx.ante}-${ctx.blind}`);
      return effect(ctx);
    },
  });
  const contentWith = (jokers: JokerDefinition[], bosses = DEFAULT_CONTENT.bosses): RunContent => ({
    ...DEFAULT_CONTENT,
    jokers,
    bosses,
  });
  /** A run that owns `ids` and is on its first blind; `advance` wins it and leaves the shop. */
  const owning = (ids: string[], content: RunContent): RunState => {
    const created = createRun('start', { ...EASY, startingMoney: 50 }, content).state;
    return {
      ...created,
      jokers: ids.map((jokerId, i) => ({ instanceId: `j${i + 1}`, jokerId, state: {} })),
      nextJokerNumber: ids.length + 1,
    };
  };
  const advance = (state: RunState, content: RunContent) => {
    const atShop = playFirst(state, 1, content).state;
    return nextBlind(atShop, content);
  };

  it('adds hands, discards and hand size for that blind only', () => {
    const content = contentWith([starter('plus', () => ({ hands: 1, discards: 2, handSize: 1 }))]);
    const first = advance(owning(['plus'], content), content);
    expect([first.state.handsLeft, first.state.discardsLeft, first.state.handSize]).toEqual([
      EASY.hands + 1,
      EASY.discards + 2,
      EASY.handSize + 1,
    ]);
    // The next blind starts from the config again, plus the same bonus: it does not pile up.
    const second = advance(first.state, content);
    expect([second.state.handsLeft, second.state.discardsLeft, second.state.handSize]).toEqual([
      EASY.hands + 1,
      EASY.discards + 2,
      EASY.handSize + 1,
    ]);
  });

  it('stacks across jokers', () => {
    const content = contentWith([
      starter('a', () => ({ hands: 1 })),
      starter('b', () => ({ hands: 1, handSize: 2 })),
    ]);
    const { state } = advance(owning(['a', 'b'], content), content);
    expect([state.handsLeft, state.handSize]).toEqual([EASY.hands + 2, EASY.handSize + 2]);
  });

  it('never leaves fewer than 1 hand, 0 discards or 1 card in hand, boss deltas included', () => {
    const boss = { id: 'harsh', handsDelta: -3, discardsDelta: -99, handSizeDelta: -3 };
    const content = contentWith(
      [starter('cut', () => ({ hands: -5, discards: -9, handSize: -99 }))],
      [boss],
    );
    const big = advance(owning(['cut'], content), content);
    const boss1 = advance(big.state, content).state; // the boss blind
    expect(boss1.blind).toBe('boss');
    expect([boss1.handsLeft, boss1.discardsLeft, boss1.handSize]).toEqual([1, 0, 1]);
  });

  it('receives the ante and the kind of blind', () => {
    const calls: string[] = [];
    const content = contentWith([
      starter(
        'only_big',
        (ctx) => (ctx.ante === 1 && ctx.blind === 'big' ? { hands: 1 } : undefined),
        calls,
      ),
    ]);
    const big = advance(owning(['only_big'], content), content);
    expect(calls).toEqual(['1-big']);
    expect(big.state.handsLeft).toBe(EASY.hands + 1);
    const boss = advance(big.state, content).state;
    expect(boss.handsLeft).toBe(EASY.hands);
  });

  it('fires a jokerTriggered event with the hook onBlindStart', () => {
    const content = contentWith([starter('plus', () => ({ hands: 1 }))]);
    const { events } = advance(owning(['plus'], content), content);
    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'jokerTriggered',
        instanceId: 'j1',
        hook: 'onBlindStart',
        effect: { hands: 1 },
      }),
    );
  });

  it('a joker without the hook changes nothing, and nothing fires when the shop opens', () => {
    const calls: string[] = [];
    const content = contentWith([
      starter('spy', () => ({ hands: 1 }), calls),
      { id: 'plain', rarity: 'common', cost: 1 },
    ]);
    const owned = owning(['spy', 'plain'], content);
    const atShop = playFirst(owned, 1, content).state;
    expect(calls).toEqual([]);
    const started = nextBlind(atShop, content);
    expect(calls).toEqual(['1-big']);
    expect(started.state.handsLeft).toBe(EASY.hands + 1);
    const noHook = contentWith([{ id: 'plain', rarity: 'common', cost: 1 }]);
    expect(advance(owning(['plain'], noHook), noHook).state.handsLeft).toBe(EASY.hands);
  });
});

describe('boss rules (5d)', () => {
  const regular = (id: string, rest: Record<string, unknown> = {}) => ({
    id,
    tier: 'regular' as const,
    ...rest,
  });
  const final = (id: string, rest: Record<string, unknown> = {}) => ({
    id,
    tier: 'final' as const,
    ...rest,
  });
  const withBosses = (bosses: RunContent['bosses']): RunContent => ({ ...DEFAULT_CONTENT, bosses });
  /** The shop before the boss blind of ante 1, ready to start it with `nextBlind`. */
  const bossShop = (
    content: RunContent,
    patch: Partial<RunState> = {},
    config: Partial<RunConfig> = {},
  ) => {
    const created = createRun('boss', { ...EASY, startingMoney: 50, ...config }, content).state;
    const atShop = playFirst(created, 1, content).state;
    return { ...atShop, blind: 'boss' as const, bossId: content.bosses[0]!.id, ...patch };
  };
  const atBoss = (
    content: RunContent,
    patch: Partial<RunState> = {},
    config: Partial<RunConfig> = {},
  ) => nextBlind(bossShop(content, patch, config), content).state;
  const firstCards = (state: RunState, n: number) => state.hand.slice(0, n).map((c) => c.id);

  it('draws regular bosses before the last ante and final ones on it', () => {
    const content = withBosses([regular('r1'), regular('r2'), final('f1'), final('f2')]);
    let state = createRun('tiers', EASY, content).state;
    for (let ante = 1; ante <= 8; ante++) {
      expect(state.ante).toBe(ante);
      expect(ante === 8 ? ['f1', 'f2'] : ['r1', 'r2']).toContain(state.bossId);
      for (let blind = 0; blind < 3; blind++) {
        const played = playFirst(state, 1, content).state;
        if (played.status !== 'in_progress') break;
        state = nextBlind(played, content).state;
      }
    }
  });

  it('with no boss of the wanted tier it draws from all of them', () => {
    const content = withBosses([{ id: 'a' }, { id: 'b' }]);
    expect(['a', 'b']).toContain(createRun('untiered', EASY, content).state.bossId);
    // Only finals exist: ante 1 still gets one.
    const finals = withBosses([final('f1')]);
    expect(createRun('finals-only', EASY, finals).state.bossId).toBe('f1');
  });

  it('uses one nextInt per boss draw, over the tier pool', () => {
    const content = withBosses([regular('r1'), regular('r2'), final('f1')]);
    const { state } = createRun('stream', EASY, content);
    const rng = SeededRng.fromSeed('stream', 'boss');
    const index = nextInt(rng, 2);
    expect(state.bossId).toBe(['r1', 'r2'][index]);
    expect(state.rng.boss).toEqual(rng.getState());
  });

  describe('maxCardsPlayed', () => {
    const gag = withBosses([regular('gag', { maxCardsPlayed: 3 })]);

    it('rejects a play above the cap and accepts one at the cap', () => {
      const state = atBoss(gag);
      const rejected = runReducer(state, { type: 'play', cardIds: firstCards(state, 4) }, gag);
      expect(rejected.ok).toBe(false);
      if (!rejected.ok) expect(rejected.error.code).toBe('INVALID_CARDS');
      const ok = act(state, { type: 'play', cardIds: firstCards(state, 3) }, gag);
      expect(ok.state.handsPlayed).toBe(state.handsPlayed + 1);
    });

    it('a cap above the config limit changes nothing', () => {
      const loose = withBosses([regular('loose', { maxCardsPlayed: 9 })]);
      const state = atBoss(loose);
      expect(maxCardsPlayable(state, loose)).toBe(EASY.maxCardsPerAction);
      const ok = act(state, { type: 'play', cardIds: firstCards(state, 5) }, loose);
      expect(ok.state.handsPlayed).toBe(state.handsPlayed + 1);
    });

    it('maxCardsPlayable reports the cap only on the boss blind', () => {
      expect(maxCardsPlayable(createRun('cap', EASY, gag).state, gag)).toBe(EASY.maxCardsPerAction);
      expect(maxCardsPlayable(atBoss(gag), gag)).toBe(3);
    });

    it('previewPlay returns null above the cap', () => {
      const state = atBoss(gag);
      expect(previewPlay(state, firstCards(state, 4), gag)).toBeNull();
      expect(previewPlay(state, firstCards(state, 3), gag)).not.toBeNull();
    });
  });

  describe('handCost', () => {
    const collector = withBosses([regular('collector', { handCost: 2 })]);
    const notWinning = (money: number): RunState => ({
      ...atBoss(collector),
      money,
      target: 1_000_000,
    });

    it('takes money after scoring', () => {
      const state = notWinning(5);
      const { state: after, events } = act(
        state,
        { type: 'play', cardIds: firstCards(state, 1) },
        collector,
      );
      expect(after.money).toBe(3);
      expect(events).toContainEqual(expect.objectContaining({ type: 'handScored', bossCost: 2 }));
    });

    it('never takes more than you have', () => {
      const state = notWinning(1);
      const { state: after, events } = act(
        state,
        { type: 'play', cardIds: firstCards(state, 1) },
        collector,
      );
      expect(after.money).toBe(0);
      expect(events).toContainEqual(expect.objectContaining({ type: 'handScored', bossCost: 1 }));
      const broke = notWinning(0);
      const { events: none } = act(
        broke,
        { type: 'play', cardIds: firstCards(broke, 1) },
        collector,
      );
      expect('bossCost' in none.find((e) => e.type === 'handScored')!).toBe(false);
    });

    it('also takes it on the hand that wins the blind', () => {
      const state: RunState = { ...atBoss(collector), money: 7 };
      const { events } = act(state, { type: 'play', cardIds: firstCards(state, 1) }, collector);
      const won = events.find((e) => e.type === 'roundWon');
      if (!won || won.type !== 'roundWon') throw new Error('the blind should be won');
      const after = 7 - 2;
      expect(won.money).toBe(after + won.blindReward + won.handsLeftBonus + won.interest);
      expect(won.interest).toBe(Math.min(Math.floor(after / EASY.interestStep), EASY.interestCap));
    });

    it('a boss without it takes nothing', () => {
      const plain = withBosses([regular('plain')]);
      const state = atBoss(plain);
      const { events } = act(state, { type: 'play', cardIds: firstCards(state, 1) }, plain);
      expect('bossCost' in events.find((e) => e.type === 'handScored')!).toBe(false);
    });
  });

  describe('targetMultiplier', () => {
    // The first blind is won with the easy targets; the real ones apply from the boss blind.
    const real: Partial<RunState> = {
      config: { ...EASY, anteTargets: DEFAULT_RUN_CONFIG.anteTargets },
    };
    it('scales the boss target', () => {
      const hard = withBosses([final('hard', { targetMultiplier: 1.2 })]);
      expect(atBoss(hard, real).target).toBe(540); // 250 × 1.8 × 1.2
    });
    it('without it the target is the usual one', () => {
      const plain = withBosses([final('plain')]);
      expect(atBoss(plain, real).target).toBe(450); // 250 × 1.8
    });
  });
});

describe('content of phase 5d in a run', () => {
  const REAL: RunConfig = { ...EASY, startingMoney: 50 };
  const owned = (state: RunState, ids: string[]): RunState => ({
    ...state,
    jokers: ids.map((jokerId, i) => ({ instanceId: `j${i + 1}`, jokerId, state: {} })),
    nextJokerNumber: ids.length + 1,
  });
  /** Starts a blind of the given kind owning `ids` (the shop state is patched, then left). */
  const startBlindOf = (
    ids: string[],
    blind: 'small' | 'big' | 'boss',
    patch: Partial<RunState> = {},
    config: RunConfig = REAL,
  ): RunState => {
    const atShop = owned(playFirst(createRun('real', config).state).state, ids);
    return nextBlind({ ...atShop, blind, bossId: 'fog', ...patch }).state;
  };
  const stats = (s: RunState) => [s.handsLeft, s.discardsLeft, s.handSize];
  const base = [REAL.hands, REAL.discards, REAL.handSize];

  it('first_light gives +1 hand on a small blind only', () => {
    expect(stats(startBlindOf(['first_light'], 'small'))).toEqual([
      REAL.hands + 1,
      base[1],
      base[2],
    ]);
    expect(stats(startBlindOf(['first_light'], 'big'))).toEqual(base);
  });

  it('extra_pocket gives +1 card in hand on every blind', () => {
    for (const blind of ['small', 'big', 'boss'] as const)
      expect(startBlindOf(['extra_pocket'], blind, { bossId: 'plain' }).handSize).toBe(
        REAL.handSize + 1,
      );
  });

  it('boss_breather gives +1 discard on the boss only', () => {
    expect(startBlindOf(['boss_breather'], 'boss').discardsLeft).toBe(REAL.discards + 1);
    expect(startBlindOf(['boss_breather'], 'big').discardsLeft).toBe(REAL.discards);
  });

  it('war_chest gives +1 hand and +1 discard on the boss only', () => {
    const boss = startBlindOf(['war_chest'], 'boss');
    expect([boss.handsLeft, boss.discardsLeft]).toEqual([REAL.hands + 1, REAL.discards + 1]);
    expect(stats(startBlindOf(['war_chest'], 'big'))).toEqual(base);
  });

  it('star_dealer gives +1 hand, +1 discard and +1 card on every blind, and stacks', () => {
    expect(stats(startBlindOf(['star_dealer'], 'big'))).toEqual([
      REAL.hands + 1,
      REAL.discards + 1,
      REAL.handSize + 1,
    ]);
    const stacked = startBlindOf(['star_dealer', 'war_chest'], 'boss');
    expect([stacked.handsLeft, stacked.discardsLeft]).toEqual([REAL.hands + 2, REAL.discards + 2]);
  });

  it('last_stand takes a hand at the start, never below 1', () => {
    expect(startBlindOf(['last_stand'], 'big').handsLeft).toBe(REAL.hands - 1);
    expect(startBlindOf(['last_stand'], 'big', {}, { ...REAL, hands: 1 }).handsLeft).toBe(1);
  });

  it('big_tip pays $3 on winning a big blind and nothing on others', () => {
    const tips = (blind: 'small' | 'big') => {
      const state = owned({ ...createRun('tip', REAL).state, blind }, ['big_tip']);
      return act(state, { type: 'play', cardIds: [state.hand[0]!.id] }).events.filter(
        (e) => e.type === 'jokerTriggered' && e.hook === 'onRoundEnd',
      );
    };
    expect(tips('big')).toEqual([
      expect.objectContaining({ instanceId: 'j1', effect: { money: 3 } }),
    ]);
    expect(tips('small')).toEqual([]);
  });

  it('snowball gathers +1 mult per round won', () => {
    let state = owned(createRun('snow', REAL).state, ['snowball']);
    state = act(state, { type: 'play', cardIds: [state.hand[0]!.id] }).state;
    expect(state.jokers[0]!.state).toEqual({ mult: 1 });
    state = nextBlind(state).state;
    state = act(state, { type: 'play', cardIds: [state.hand[0]!.id] }).state;
    expect(state.jokers[0]!.state).toEqual({ mult: 2 });
  });

  it('the final boss is drawn for ante 8 from the final tier', () => {
    const created = createRun('final', EASY).state;
    const beforeLast: RunState = { ...created, ante: 7, blind: 'boss', bossId: 'fog' };
    const atShop = playFirst(beforeLast).state;
    expect(atShop.ante).toBe(8);
    expect(['sovereign', 'miser']).toContain(atShop.bossId);
    for (let seed = 0; seed < 20; seed++) {
      const run = createRun(`regular-${seed}`, EASY).state;
      expect(['sovereign', 'miser']).not.toContain(run.bossId);
    }
  });

  it('the new bosses apply their rules', () => {
    const gag = startBlindOf([], 'boss', { bossId: 'gag' });
    expect(maxCardsPlayable(gag)).toBe(3);
    const collector = startBlindOf([], 'boss', { bossId: 'collector' });
    const cost = act(
      { ...collector, money: 10, target: 1_000_000 },
      {
        type: 'play',
        cardIds: [collector.hand[0]!.id],
      },
    );
    expect(cost.state.money).toBe(9);
    const real = { ...EASY, anteTargets: DEFAULT_RUN_CONFIG.anteTargets };
    expect(startBlindOf([], 'boss', { bossId: 'sovereign', config: real }).target).toBe(450);
    const miser = startBlindOf([], 'boss', { bossId: 'miser', config: real });
    expect([miser.target, miser.handsLeft]).toEqual([540, EASY.hands - 1]);
    const thorn = startBlindOf([], 'boss', { bossId: 'thorn' });
    for (const card of thorn.hand) expect(isCardDebuffed(thorn, card)).toBe(card.suit === 'h');
    const tide = startBlindOf([], 'boss', { bossId: 'low_tide' });
    for (const card of tide.hand) expect(isCardDebuffed(tide, card)).toBe(card.rank <= 6);
  });
});
