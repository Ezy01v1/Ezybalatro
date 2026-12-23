import { describe, expect, it } from 'vitest';
import {
  blindTarget,
  createRun,
  DEFAULT_CONTENT,
  DEFAULT_RUN_CONFIG,
  isCardDebuffed,
  jokerSellValue,
  maxCardsPlayable,
  mostPlayedHand,
  nextRerollCost,
  replayRun,
  runReducer,
  TAGS,
  type RunAction,
  type RunConfig,
  type RunContent,
  type RunState,
} from '../index';
import { deepFreeze } from '../testing/holdem-fixtures';

const EASY: RunConfig = {
  ...DEFAULT_RUN_CONFIG,
  anteTargets: Array(8).fill(1),
  editionOneIn: 0,
};

const act = (state: RunState, action: RunAction, content?: RunContent) => {
  const result = runReducer(deepFreeze(state), action, content);
  if (!result.ok) throw new Error(`${action.type} rejected: ${result.error.code}`);
  return result;
};
const errorOf = (state: RunState, action: RunAction) => {
  const result = runReducer(state, action);
  return result.ok ? null : result.error.code;
};
const win = (state: RunState) => act(state, { type: 'play', cardIds: [state.hand[0]!.id] }).state;

/** Choosing the big blind of ante 1, with `tag` as its prize. */
function choosing(tag: string, patch: Partial<RunState> = {}, seed = 'tags'): RunState {
  const shop = win(createRun(seed, EASY).state);
  const state = act(shop, { type: 'leaveShop' }).state;
  return { ...state, blindTags: { ...state.blindTags, big: tag }, ...patch };
}
/** Skips the big blind for `tag`, beats the boss and stands in the next shop. */
const shopAfter = (tag: string, patch?: Partial<RunState>) =>
  win(act(act(choosing(tag, patch), { type: 'skipBlind' }).state, { type: 'startBlind' }).state);

describe('blind selection', () => {
  it('comes after the shop; the first blind of the run starts right away', () => {
    const first = createRun('a', EASY).state;
    expect(first.phase).toBe('blind');
    expect(errorOf(first, { type: 'skipBlind' })).toBe('INVALID_PHASE');
    expect(errorOf(first, { type: 'startBlind' })).toBe('INVALID_PHASE');

    const shop = win(first);
    expect(errorOf(shop, { type: 'skipBlind' })).toBe('INVALID_PHASE');
    const left = act(shop, { type: 'leaveShop' });
    expect(left.state).toMatchObject({ phase: 'blindSelect', blind: 'big', shop: [] });
    const started = act(left.state, { type: 'startBlind' });
    expect(started.state).toMatchObject({ phase: 'blind', blind: 'big', roundScore: 0 });
    expect(started.events[0]).toMatchObject({ type: 'blindStarted', blind: 'big' });
  });

  it('skipping moves on to the next blind without reward nor shop, and never skips the boss', () => {
    const state = choosing('second_wind');
    const { state: next, events } = act(state, { type: 'skipBlind' });
    expect(next).toMatchObject({
      phase: 'blindSelect',
      blind: 'boss',
      ante: 1,
      money: state.money,
      shop: [],
      tags: ['second_wind'],
    });
    expect(events).toEqual([{ type: 'blindSkipped', ante: 1, blind: 'big', tagId: 'second_wind' }]);
    expect(errorOf(next, { type: 'skipBlind' })).toBe('CANNOT_SKIP');
    expect(errorOf(next, { type: 'buy', offerIndex: 0 })).toBe('INVALID_PHASE');
  });

  it('the boss rule waits for the blind to start', () => {
    const boss = { ...choosing('advance'), blind: 'boss' as const, bossId: 'gag' };
    expect(maxCardsPlayable(boss)).toBe(5);
    expect(maxCardsPlayable(act(boss, { type: 'startBlind' }).state)).toBe(3);
    const fog = { ...boss, bossId: 'fog' };
    expect(fog.hand.some((c) => isCardDebuffed(fog, c))).toBe(false);
  });

  it('blindTarget announces the target each blind will have', () => {
    let state = createRun('targets', EASY).state;
    for (const blind of ['small', 'big', 'boss'] as const) {
      expect(state.target).toBe(blindTarget(state, blind));
      if (blind === 'boss') break;
      state = act(act(win(state), { type: 'leaveShop' }).state, { type: 'startBlind' }).state;
    }
    const last = { config: DEFAULT_RUN_CONFIG, ante: 8, bossId: 'miser' };
    expect(blindTarget(last, 'boss')).toBeGreaterThan(
      blindTarget({ ...last, bossId: 'sovereign' }, 'boss'),
    );
  });

  it('offers two different tags per ante, on their own stream', () => {
    const { state } = createRun('stream', EASY);
    expect(state.blindTags.small).not.toBe(state.blindTags.big);
    const noTags = { ...DEFAULT_CONTENT, tags: [] };
    const bare = createRun('stream', EASY, noTags).state;
    expect(bare.blindTags).toEqual({ small: null, big: null });
    expect({ ...bare.rng, tag: null }).toEqual({ ...state.rng, tag: null });
    expect(bare.hand).toEqual(state.hand);
    // Without tags a blind can still be skipped, for nothing.
    const choose = { ...choosing('advance'), blindTags: { small: null, big: null } };
    expect(act(choose, { type: 'skipBlind' }, noTags).state.tags).toEqual([]);
  });

  it('is reproduced by replayRun', () => {
    const first = createRun('replay', EASY).state;
    const actions: RunAction[] = [
      { type: 'play', cardIds: [first.hand[0]!.id] },
      { type: 'leaveShop' },
      { type: 'skipBlind' },
      { type: 'startBlind' },
    ];
    const once = replayRun({ seed: 'replay', config: EASY, actions });
    expect(replayRun({ seed: 'replay', config: EASY, actions })).toEqual(once);
    expect(once.state).toMatchObject({ phase: 'blind', blind: 'boss' });
  });
});

describe('tags', () => {
  it('have unique ids and existing packs', () => {
    expect(new Set(TAGS.map((t) => t.id)).size).toBe(TAGS.length);
    for (const { effect } of TAGS)
      if (effect.op === 'freePack')
        expect(DEFAULT_CONTENT.packs.map((p) => p.id)).toContain(effect.packId);
  });

  it('advance pays at once', () => {
    const state = choosing('advance');
    const { state: next, events } = act(state, { type: 'skipBlind' });
    expect(next.money).toBe(state.money + 10);
    expect(next.tags).toEqual([]);
    expect(events.at(-1)).toEqual({ type: 'tagUsed', tagId: 'advance' });
  });

  it('masterclass levels up the most played hand; ties go to the stronger one', () => {
    const base = choosing('masterclass');
    const plays = { ...base.handPlays, high_card: 1, pair: 3, flush: 3 };
    expect(mostPlayedHand({ handPlays: plays })).toBe('flush');
    const next = act({ ...base, handPlays: plays }, { type: 'skipBlind' }).state;
    expect(next.handLevels).toEqual({ ...base.handLevels, flush: 3 });
  });

  it('open_display gives 3 free rerolls that do not raise the price', () => {
    let shop = shopAfter('open_display', { money: 50 });
    expect([shop.freeRerolls, nextRerollCost(shop), shop.tags]).toEqual([3, 0, []]);
    const money = shop.money;
    for (let i = 0; i < 3; i++) shop = act(shop, { type: 'reroll' }).state;
    expect(shop.money).toBe(money);
    expect(nextRerollCost(shop)).toBe(EASY.rerollBaseCost);
    shop = act(shop, { type: 'reroll' }).state;
    expect(shop.money).toBe(money - EASY.rerollBaseCost);
    // Unused ones do not carry over.
    const fresh = shopAfter('open_display');
    expect(act(fresh, { type: 'leaveShop' }).state.freeRerolls).toBe(0);
  });

  it('half_fare halves what the shop opens with, not what a reroll brings', () => {
    const plain = shopAfter('second_wind', { money: 50 });
    const cheap = shopAfter('half_fare', { money: 50 });
    expect(cheap.shop.map((o) => o.price)).toEqual(plain.shop.map((o) => Math.ceil(o.price / 2)));
    const rerolled = (s: RunState) =>
      act(s, { type: 'reroll' }).state.shop.filter((o) => o.kind === 'joker');
    expect(rerolled(cheap)).toEqual(rerolled(plain));
  });

  it.each([
    ['cast_envelope', 'pack_joker'],
    ['workshop_envelope', 'pack_consumable'],
    ['sealed_envelope', 'pack_card'],
  ])('%s adds a free %s that survives a reroll', (tag, packId) => {
    const shop = shopAfter(tag, { money: 50 });
    const free = { kind: 'pack', packId, price: 0, sold: false };
    expect(shop.shop.at(-1)).toEqual(free);
    const after = act(shop, { type: 'reroll' }).state;
    expect(after.shop.at(-1)).toEqual(free);
    const opened = act(after, { type: 'buy', offerIndex: after.shop.length - 1 }).state;
    expect(opened.openPack?.packId).toBe(packId);
    expect(opened.money).toBe(after.money);
  });

  it('artist_signature gives the first joker an edition at no surcharge', () => {
    const plain = shopAfter('second_wind');
    const shop = shopAfter('artist_signature');
    const [offer, original] = [shop.shop[0]!, plain.shop[0]!];
    if (offer.kind !== 'joker' || original.kind !== 'joker') throw new Error('expected jokers');
    expect(DEFAULT_CONTENT.editions.map((e) => e.id)).toContain(offer.edition);
    expect(offer).toEqual({ ...original, edition: offer.edition });
    expect(shop.rng.shop).toEqual(plain.rng.shop);
  });

  it('second_wind helps on the boss blind only, once', () => {
    const skipped = act(choosing('second_wind'), { type: 'skipBlind' }).state;
    const boss = act({ ...skipped, bossId: 'fog' }, { type: 'startBlind' });
    expect(boss.state).toMatchObject({ handsLeft: 5, discardsLeft: 4, tags: [] });
    expect(boss.events.map((e) => e.type)).toContain('tagUsed');
    // Won on the small blind, it waits through the big one.
    const waiting = { ...choosing('advance'), tags: ['second_wind'] };
    expect(act(waiting, { type: 'startBlind' }).state).toMatchObject({
      handsLeft: 4,
      tags: ['second_wind'],
    });
  });

  it('two tags of the same kind add up in the same shop', () => {
    const shop = shopAfter('open_display', { tags: ['open_display', 'cast_envelope'] });
    expect(shop.freeRerolls).toBe(6);
    expect(shop.shop.at(-1)).toMatchObject({ packId: 'pack_joker', price: 0 });
  });

  it('a discounted joker never sells for more than it cost', () => {
    for (const joker of DEFAULT_CONTENT.jokers) {
      const sells = jokerSellValue({ instanceId: 'j1', jokerId: joker.id, state: {} });
      expect(Math.ceil(joker.cost / 2)).toBeGreaterThanOrEqual(sells);
    }
  });
});
