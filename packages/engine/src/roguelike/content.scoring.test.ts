import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONTENT,
  HAND_CATEGORIES,
  MAX_RETRIGGERS,
  SeededRng,
  parseCards,
  scoreHand,
  type HandCategory,
  type JokerInstance,
  type RunCard,
  type ScoreInput,
} from '../index';
import { nextInt } from '../rng';

const LEVEL_1 = Object.fromEntries(HAND_CATEGORIES.map((h) => [h, 1])) as Record<
  HandCategory,
  number
>;
const joker = (jokerId: string, n = 1): JokerInstance => ({
  instanceId: `j${n}`,
  jokerId,
  state: {},
});
const input = (played: string, extra: Partial<ScoreInput> = {}): ScoreInput => ({
  played: parseCards(played),
  held: [],
  jokers: [],
  handLevels: LEVEL_1,
  handsPlayed: 1,
  money: 0,
  ...extra,
});
const rngFor = (seed: string) => SeededRng.fromSeed(seed, 'score');
/** The cards that appear in more than one step, by id. */
const repeatedIds = (steps: ReturnType<typeof scoreHand>['steps']) =>
  steps.flatMap((s) =>
    s.source.kind === 'card' && s.source.repeat !== undefined ? [s.source.cardId] : [],
  );

describe('retrigger jokers', () => {
  const FULL_HOUSE = 'Ks Kh 9c 9d 9s';

  it('Eco de la Corte repeats the face cards that score, and only them', () => {
    const result = scoreHand(input(FULL_HOUSE, { jokers: [joker('court_echo')] }));
    expect(repeatedIds(result.steps).sort()).toEqual(['Kh', 'Ks']);
    const plain = scoreHand(input(FULL_HOUSE));
    expect(result.chips).toBe(plain.chips + 20);
  });

  it('Primer Bis repeats the first scoring card only', () => {
    const result = scoreHand(input(FULL_HOUSE, { jokers: [joker('first_encore')] }));
    expect(repeatedIds(result.steps)).toEqual([result.scoringCards[0]!.id]);
  });

  it('Último Bis repeats the last scoring card only', () => {
    const result = scoreHand(input(FULL_HOUSE, { jokers: [joker('last_encore')] }));
    expect(repeatedIds(result.steps)).toEqual([result.scoringCards.at(-1)!.id]);
  });

  it('Eco del Corazón repeats scoring hearts only', () => {
    const result = scoreHand(input('Ks Kh 9c 9d 9h', { jokers: [joker('heart_echo')] }));
    expect(repeatedIds(result.steps).sort()).toEqual(['9h', 'Kh']);
  });

  it('echo jokers never go past the cap, even all together', () => {
    const jokers = ['court_echo', 'first_encore', 'last_encore', 'heart_echo'].map((id, i) =>
      joker(id, i + 1),
    );
    const result = scoreHand(input('Kh Kd 9c 9d 9h', { jokers }));
    for (const card of result.scoringCards) {
      const passes = result.steps.filter(
        (s) => s.source.kind === 'card' && s.source.cardId === card.id,
      );
      expect(passes.length).toBeLessThanOrEqual(1 + MAX_RETRIGGERS);
    }
  });
});

describe('luck content', () => {
  const PAIR = '7h 7d';

  it('Dado Cargado: 1 in 8 for ×2 mult, following the score stream', () => {
    const seeds = Array.from({ length: 60 }, (_, i) => `die-${i}`);
    let hits = 0;
    for (const seed of seeds) {
      const expected = nextInt(rngFor(seed), 8) === 0;
      const result = scoreHand(input(PAIR, { jokers: [joker('loaded_die')], rng: rngFor(seed) }));
      expect(result.mult).toBe(expected ? 4 : 2);
      if (expected) hits++;
    }
    expect(hits).toBeGreaterThan(0);
    expect(hits).toBeLessThan(seeds.length);
  });

  it('Moneda de la Suerte: 1 in 4 for $4', () => {
    for (let i = 0; i < 40; i++) {
      const seed = `coin-${i}`;
      const expected = nextInt(rngFor(seed), 4) === 0;
      const result = scoreHand(input(PAIR, { jokers: [joker('lucky_coin')], rng: rngFor(seed) }));
      expect(result.money).toBe(expected ? 4 : 0);
    }
  });

  it('Chispa rolls once per scoring card, in order', () => {
    for (let i = 0; i < 20; i++) {
      const seed = `spark-${i}`;
      const sim = rngFor(seed);
      const hits = [0, 1].filter(() => nextInt(sim, 3) === 0).length;
      const result = scoreHand(input(PAIR, { jokers: [joker('spark')], rng: rngFor(seed) }));
      expect(result.mult).toBe(2 + 3 * hits);
    }
  });

  it('the Moneda enhancement: 1 in 2 for +20 mult when its card scores', () => {
    const [first, second] = parseCards(PAIR) as [RunCard, RunCard];
    for (let i = 0; i < 30; i++) {
      const seed = `enh-${i}`;
      const expected = nextInt(rngFor(seed), 2) === 0;
      const result = scoreHand({
        ...input(PAIR, { rng: rngFor(seed) }),
        played: [{ ...first, enhancement: 'coin' }, second],
      });
      expect(result.mult).toBe(expected ? 22 : 2);
    }
  });

  it('is reproducible: the same seed gives the same steps', () => {
    const run = () =>
      scoreHand(
        input('Ks Kh 9c 9d 9s', {
          jokers: [joker('spark', 1), joker('loaded_die', 2), joker('court_echo', 3)],
          rng: rngFor('same'),
        }),
      );
    expect(run()).toEqual(run());
  });

  it('without a generator the luck content never fires', () => {
    const result = scoreHand(
      input(PAIR, { jokers: [joker('spark', 1), joker('loaded_die', 2), joker('lucky_coin', 3)] }),
    );
    expect([result.mult, result.money]).toEqual([2, 0]);
  });
});

describe('new content is registered', () => {
  it('has 50 jokers with unique ids and 7 enhancements', () => {
    const ids = DEFAULT_CONTENT.jokers.map((j) => j.id);
    expect(ids).toHaveLength(50);
    expect(new Set(ids).size).toBe(50);
    expect(DEFAULT_CONTENT.enhancements.map((e) => e.id)).toContain('coin');
    expect(DEFAULT_CONTENT.enhancements).toHaveLength(7);
  });
});

describe('new jokers that read the context (5d)', () => {
  const withJokers = (ids: string[], played: string, extra: Partial<ScoreInput> = {}) =>
    scoreHand(
      input(played, {
        jokers: ids.map((id, i) => joker(id, i + 1)),
        rng: rngFor('content-5d'),
        ...extra,
      }),
    );
  /** What `id` adds when it sits last, after `others`: chips, mult and the mult ratio. */
  const lift = (id: string, others: string[], played: string, extra: Partial<ScoreInput> = {}) => {
    const a = withJokers([...others, id], played, extra);
    const b = withJokers(others, played, extra);
    return { chips: a.chips - b.chips, mult: a.mult - b.mult, ratio: a.mult / b.mult };
  };
  const FLUSH = 'Ah Kh Qh 9h 5h';

  it('crowd: +2 mult for each joker you own, itself included', () => {
    expect(lift('crowd', ['ember', 'ember'], FLUSH).mult).toBe(6);
    expect(lift('crowd', [], FLUSH).mult).toBe(2);
  });

  it('thin_deck: +1 mult for every 2 cards the deck is below 52', () => {
    expect(lift('thin_deck', [], FLUSH, { deckSize: 40 }).mult).toBe(6);
    expect(lift('thin_deck', [], FLUSH, { deckSize: 41 }).mult).toBe(5);
    expect(lift('thin_deck', [], FLUSH, { deckSize: 52 }).mult).toBe(0);
    expect(lift('thin_deck', [], FLUSH, { deckSize: 60 }).mult).toBe(0);
  });

  it('student: +15 chips per hand level above 1', () => {
    const level3 = { handLevels: { ...LEVEL_1, pair: 3 } };
    expect(lift('student', [], '7h 7d', level3).chips).toBe(30);
    expect(lift('student', [], '7h 7d').chips).toBe(0);
  });

  it('boss_hunter: +10 mult on the boss blind only', () => {
    expect(lift('boss_hunter', [], FLUSH, { blind: 'boss' }).mult).toBe(10);
    expect(lift('boss_hunter', [], FLUSH, { blind: 'big' }).mult).toBe(0);
  });

  it('rising_tide: +2 mult per ante', () => {
    expect(lift('rising_tide', [], FLUSH, { ante: 4 }).mult).toBe(8);
    expect(lift('rising_tide', [], FLUSH, { ante: 1 }).mult).toBe(2);
  });

  it('ensemble: ×(1 + 0.15 per other joker), nothing when alone', () => {
    expect(lift('ensemble', [], FLUSH).ratio).toBe(1);
    expect(lift('ensemble', ['ember', 'ember'], FLUSH).ratio).toBeCloseTo(1.3, 10);
  });

  it('level_scholar: ×(1 + 0.1 per level above 1)', () => {
    const level3 = { handLevels: { ...LEVEL_1, pair: 3 } };
    expect(lift('level_scholar', [], '7h 7d', level3).ratio).toBeCloseTo(1.2, 10);
    expect(lift('level_scholar', [], '7h 7d').ratio).toBe(1);
  });

  it('full_hand: +30 chips only when 5 cards are played', () => {
    expect(lift('full_hand', [], '2c 3d 4h 5s 9c').chips).toBe(30);
    expect(lift('full_hand', [], '2c 3d 4h 9s').chips).toBe(0);
  });

  it('low_roller: +4 mult per scoring card of rank 6 or less', () => {
    expect(lift('low_roller', [], '4h 4d 9c 9s').mult).toBe(8);
    expect(lift('low_roller', [], '9h 9d').mult).toBe(0);
  });

  it('echo_ace: every scoring ace is played once more, other cards are not', () => {
    const aces = withJokers(['echo_ace'], 'Ah Ad 5c');
    expect(repeatedIds(aces.steps).sort()).toEqual(['Ad', 'Ah']);
    expect(repeatedIds(withJokers(['echo_ace'], 'Kh Kd 5c').steps)).toEqual([]);
  });

  it('grand_prism: ×1.75 mult', () => {
    expect(lift('grand_prism', ['ember'], FLUSH).ratio).toBe(1.75);
  });

  it('banker: ×(1 + 0.2 per $10 held), nothing under $10', () => {
    expect(lift('banker', [], FLUSH, { money: 25 }).ratio).toBeCloseTo(1.4, 10);
    expect(lift('banker', [], FLUSH, { money: 10 }).ratio).toBe(1.2);
    expect(lift('banker', [], FLUSH, { money: 9 }).ratio).toBe(1);
  });

  it('foursome: ×4 with four of a kind or a straight flush, nothing with three', () => {
    expect(lift('foursome', [], 'Ah Ad Ac As 2c').ratio).toBe(4);
    expect(lift('foursome', [], '5h 6h 7h 8h 9h').ratio).toBe(4);
    expect(lift('foursome', [], 'Ah Ad Ac 5s 2c').ratio).toBe(1);
  });

  it('twin_echo: every scoring card is played once more with a pair or two pair', () => {
    expect(repeatedIds(withJokers(['twin_echo'], 'Kh Kd 5c').steps).sort()).toEqual(['Kd', 'Kh']);
    expect(repeatedIds(withJokers(['twin_echo'], 'Kh Kd 5c 5s 9d').steps)).toHaveLength(4);
    expect(repeatedIds(withJokers(['twin_echo'], 'Kh Kd Kc 5s 9d').steps)).toEqual([]);
  });

  it('golden_age: ×(1 + 0.2 per ante)', () => {
    expect(lift('golden_age', [], FLUSH, { ante: 5 }).ratio).toBe(2);
    expect(lift('golden_age', [], FLUSH, { ante: 8 }).ratio).toBeCloseTo(2.6, 10);
  });

  it('last_stand: ×4 on the last hand of the round only', () => {
    expect(lift('last_stand', [], FLUSH, { handsLeft: 0 }).ratio).toBe(4);
    expect(lift('last_stand', [], FLUSH, { handsLeft: 1 }).ratio).toBe(1);
  });

  it('snowball: gives the mult it has gathered', () => {
    const base = scoreHand(input(FLUSH));
    const gathered = (mult: number): JokerInstance => ({
      instanceId: 'j1',
      jokerId: 'snowball',
      state: { mult },
    });
    const rolled = scoreHand(input(FLUSH, { jokers: [gathered(3)] }));
    expect(rolled.mult - base.mult).toBe(3);
    const fresh = scoreHand(input(FLUSH, { jokers: [gathered(0)] }));
    expect(fresh.mult).toBe(base.mult);
  });
});
