import { describe, expect, it } from 'vitest';
import { DEFAULT_CONTENT } from './content';
import { parseCards } from '../cards';
import { LOCKED_JOKER_IDS, MIDNIGHT_PASS_ID } from './fair-jokers';
import {
  createRun,
  DEFAULT_RUN_CONFIG,
  midnightPassChoices,
  runReducer,
  type RunAction,
  type RunState,
} from './run';

function act(state: RunState, action: RunAction) {
  const result = runReducer(state, action);
  if (!result.ok) throw new Error(result.error.code);
  return result.state;
}

function sample(overrides: Partial<RunState> = {}): RunState {
  return {
    ...createRun('FAIR', { ...DEFAULT_RUN_CONFIG, unlockedJokers: LOCKED_JOKER_IDS }).state,
    hand: parseCards('As Ah Ac Ks Kd 4d 5s 3h'),
    target: 1,
    ...overrides,
  };
}

describe('fair expansion', () => {
  it('enforces the one-hand weekly rule even with extra-hand and rescue jokers', () => {
    const initial = sample();
    const choosing: RunState = {
      ...initial,
      phase: 'blindSelect',
      config: { ...initial.config, challenge: 'one_hand', hands: 4 },
      jokers: [
        { instanceId: 'j1', jokerId: 'star_dealer', state: {} },
        { instanceId: 'j2', jokerId: 'borrowed_time', state: {} },
      ],
    };
    const started = act(choosing, { type: 'startBlind' });
    expect(started.handsLeft).toBe(1);
    const lost = act({ ...started, target: 1e7 }, { type: 'play', cardIds: [started.hand[0]!.id] });
    expect(lost.status).toBe('lost');
    expect(lost.lastChanceUsed).toBeUndefined();
  });
  it('earns the pass once for winning the first hand after a skip and keeps its picks on reload', () => {
    const won = act(sample({ firstAfterSkip: true }), { type: 'play', cardIds: ['As'] });
    expect(won.midnightPass).toBe('available');
    expect(midnightPassChoices(won)).toHaveLength(2);
    const full = { ...won, config: { ...won.config, jokerSlots: 0 } };
    expect(runReducer(full, { type: 'openMidnightPass' })).toMatchObject({
      error: { code: 'NO_JOKER_SLOT' },
    });
    const open = act(won, { type: 'openMidnightPass' });
    expect(open.openPack).toMatchObject({ packId: MIDNIGHT_PASS_ID, picksLeft: 1 });
    const claimed = act(JSON.parse(JSON.stringify(open)) as RunState, {
      type: 'pickFromPack',
      itemIndex: 0,
    });
    expect(claimed.jokers).toHaveLength(1);
    expect(claimed.money).toBe(won.money);
    expect(claimed.midnightPass).toBe('spent');
    expect(runReducer(claimed, { type: 'openMidnightPass' }).ok).toBe(false);
  });

  it('copies a selected enhanced and sealed boss card even after the last boss and reload', () => {
    const hand = sample().hand.map((card) =>
      card.id === 'As' ? { ...card, enhancement: 'volatile', seal: 'echo' } : card,
    );
    const run = sample({
      hand,
      ante: 8,
      blind: 'boss',
      jokers: [{ instanceId: 'j1', jokerId: 'underground_press', state: {} }],
    });
    const won = act(run, { type: 'play', cardIds: ['As'] });
    expect(won.status).toBe('won');
    expect(runReducer(won, { type: 'continueEndless' }).ok).toBe(false);
    expect(runReducer(won, { type: 'resolveBossCopy', cardId: 'Ks' }).ok).toBe(false);
    const copied = act(JSON.parse(JSON.stringify(won)) as RunState, {
      type: 'resolveBossCopy',
      cardId: 'As',
    });
    expect(copied.deck.at(-1)).toMatchObject({
      id: 'x1',
      rank: 14,
      suit: 's',
      enhancement: 'volatile',
      seal: 'echo',
    });
    expect(runReducer(copied, { type: 'resolveBossCopy', cardId: 'As' }).ok).toBe(false);
    expect(act(copied, { type: 'continueEndless' }).endless).toBe(true);
  });

  it('offers the new legendary only through an eligible pass and honors profile locks in packs', () => {
    const alone = (id: string) => ({
      ...DEFAULT_CONTENT,
      jokers: DEFAULT_CONTENT.jokers.filter((joker) => joker.id === id),
    });
    const legendary = alone('underground_press');
    const won = runReducer(
      sample({ firstAfterSkip: true }),
      { type: 'play', cardIds: ['As'] },
      legendary,
    );
    if (!won.ok) throw new Error(won.error.code);
    expect(won.state.shop.some((offer) => offer.kind === 'joker')).toBe(false);
    expect(midnightPassChoices(won.state, legendary).map((j) => j.id)).toEqual([
      'underground_press',
    ]);
    const locked = { ...won.state, config: { ...won.state.config, unlockedJokers: [] } };
    expect(midnightPassChoices(locked, legendary)).toEqual([]);
    const shop: RunState = {
      ...locked,
      money: 20,
      shop: [{ kind: 'pack', packId: 'pack_joker', price: 6, sold: false }],
    };
    const pack = runReducer(shop, { type: 'buy', offerIndex: 0 }, alone('sealed_receipt'));
    expect(pack.ok && pack.state.openPack?.items.some((item) => item.kind === 'joker')).toBeFalsy();
  });
});
