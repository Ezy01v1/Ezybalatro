import { describe, expect, it } from 'vitest';
import { makeCard, parseCards, type Card } from '../cards';
import { HAND_CATEGORIES, RUN_HANDS, SECRET_HANDS, type RunHand } from '../hands/hand-category';
import { evaluatePlayedHand } from '../hands/played-hand';
import { CONSUMABLES } from './content';
import { handBase, scoreHand } from './scoring';
import { createRun, DEFAULT_RUN_CONFIG, mostPlayedHand, runReducer, upgradeRun } from './run';
import type { RunState } from './run';

/** Repeated cards need their own ids, like the ones a run creates. */
const cards = (text: string): Card[] => parseCards(text).map((c, i) => ({ ...c, id: `x${i}` }));
const LEVELS = Object.fromEntries(RUN_HANDS.map((h) => [h, 1])) as Record<RunHand, number>;

describe('secret hands', () => {
  it.each([
    ['Ks Kh Kd Kc Ks', 'five_of_a_kind'],
    ['Ks Ks Ks 4s 4s', 'flush_house'],
    ['Ks Ks Ks Ks Ks', 'flush_five'],
    // One card short of each is still the hand it always was.
    ['Ks Kh Kd Kc 4s', 'four_of_a_kind'],
    ['Ks Ks Ks 4s 4h', 'full_house'],
    ['Ks Ks Ks Ks 4s', 'four_of_a_kind'],
    ['Ks Ks 4s 4s 9s', 'flush'],
  ])('%s is %s', (text, type) => {
    expect(evaluatePlayedHand(cards(text)).type).toBe(type);
  });

  it('all five cards score', () => {
    for (const text of ['Ks Kh Kd Kc Ks', 'Ks Ks Ks 4s 4s', 'Ks Ks Ks Ks Ks'])
      expect(evaluatePlayedHand(cards(text)).scoringCards).toHaveLength(5);
  });

  it('are worth more than any other hand, in order', () => {
    const value = (hand: RunHand) => {
      const { chips, mult } = handBase(hand, 1);
      return chips * mult;
    };
    const top = Math.max(...HAND_CATEGORIES.map(value));
    expect(value(SECRET_HANDS[0])).toBeGreaterThan(top);
    expect(value(SECRET_HANDS[1])).toBeGreaterThan(value(SECRET_HANDS[0]));
    expect(value(SECRET_HANDS[2])).toBeGreaterThan(value(SECRET_HANDS[1]));
  });

  it('count as the hands they contain for the jokers', () => {
    const triggers = (jokerId: string, text: string) =>
      scoreHand({
        played: cards(text),
        held: [],
        jokers: [{ instanceId: 'j1', jokerId, state: {} }],
        handLevels: LEVELS,
        handsPlayed: 1,
        handsLeft: 3,
        discardsLeft: 3,
        money: 0,
        ante: 1,
        blind: 'small',
        deckSize: 52,
      }).steps.some((s) => s.source.kind === 'joker');
    expect(triggers('foursome', 'Ks Kh Kd Kc Ks')).toBe(true);
    expect(triggers('foursome', 'Ks Ks Ks 4s 4s')).toBe(false);
    expect(triggers('dynamic_trio', 'Ks Ks Ks 4s 4s')).toBe(true);
    expect(triggers('dynamic_trio', 'Ks Ks Ks Ks Ks')).toBe(true);
    expect(triggers('fan', 'Ks Ks Ks 4s 4s')).toBe(true);
    expect(triggers('fan', 'Ks Kh Kd Kc Ks')).toBe(false);
    expect(triggers('spiral_stair', 'Ks Ks Ks Ks Ks')).toBe(false);
  });
});

describe('studies of secret hands', () => {
  const RICH = { ...DEFAULT_RUN_CONFIG, startingMoney: 1e6, anteTargets: Array(8).fill(1) };
  /** Every consumable offered over many rerolls of the first shop. */
  function offered(prepare: (s: RunState) => RunState): Set<string> {
    let state = createRun('SECRET', RICH).state;
    const step = (action: Parameters<typeof runReducer>[1]) => {
      const result = runReducer(state, action);
      if (!result.ok) throw new Error(result.error.code);
      state = result.state;
    };
    step({ type: 'play', cardIds: [state.hand[0]!.id] });
    state = prepare(state);
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      step({ type: 'reroll' });
      for (const o of state.shop) if (o.kind === 'consumable') seen.add(o.consumableId);
    }
    return seen;
  }

  it('are never offered before playing the hand', () => {
    const seen = offered((s) => s);
    expect(seen.size).toBe(CONSUMABLES.length - SECRET_HANDS.length);
    for (const hand of SECRET_HANDS) expect(seen).not.toContain(`study_${hand}`);
  });

  it('are offered once that hand was played, and only that one', () => {
    const seen = offered((s) => ({ ...s, handPlays: { ...s.handPlays, flush_house: 1 } }));
    expect(seen).toContain('study_flush_house');
    expect(seen).not.toContain('study_flush_five');
  });
});

describe('runs saved before the secret hands', () => {
  it('can still be played, scored and levelled up', () => {
    const { state } = createRun('OLD', DEFAULT_RUN_CONFIG);
    const old = JSON.parse(JSON.stringify(state)) as RunState;
    for (const hand of SECRET_HANDS) {
      delete (old.handLevels as Partial<Record<RunHand, number>>)[hand];
      delete (old.handPlays as Partial<Record<RunHand, number>>)[hand];
    }
    expect(upgradeRun(old)).toEqual(state);
    const kings = Array.from({ length: 5 }, (_, i) => ({ ...makeCard(13, 's'), id: `k${i}` }));
    const result = runReducer(
      { ...upgradeRun(old), hand: kings },
      { type: 'play', cardIds: kings.map((c) => c.id) },
    );
    if (!result.ok) throw new Error(result.error.code);
    expect(result.state.handPlays.flush_five).toBe(1);
    expect(Number.isFinite(result.state.bestHandScore)).toBe(true);
  });

  it('a tie of most played hands still goes to the stronger one', () => {
    const { handPlays } = createRun('TIE').state;
    expect(mostPlayedHand({ handPlays: { ...handPlays, pair: 2, flush: 2 } })).toBe('flush');
    expect(mostPlayedHand({ handPlays: { ...handPlays, pair: 3, flush: 2 } })).toBe('pair');
  });
});
