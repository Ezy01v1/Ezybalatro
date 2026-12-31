import { describe, expect, it } from 'vitest';
import { RUN_HANDS } from '../hands/hand-category';
import { CONSUMABLES, DEFAULT_CONTENT, EDITIONS, ENHANCEMENTS, PACKS, VOUCHERS } from './content';

const CARD_OPS = [
  'enhanceCards',
  'sealCards',
  'changeSuit',
  'shiftRank',
  'destroyCards',
  'duplicateCard',
];

describe('consumables content', () => {
  it('has 29 entries (12 studies + 17 card consumables)', () => {
    expect(CONSUMABLES).toHaveLength(29);
  });

  it('has unique ids', () => {
    const ids = CONSUMABLES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('costs at least 1', () => {
    for (const c of CONSUMABLES) expect(c.cost).toBeGreaterThanOrEqual(1);
  });

  it('has valid target ranges or null', () => {
    for (const c of CONSUMABLES) {
      if (c.targets === null) continue;
      expect(c.targets.min).toBeGreaterThanOrEqual(1);
      expect(c.targets.min).toBeLessThanOrEqual(c.targets.max);
      expect(c.targets.max).toBeLessThanOrEqual(5);
    }
  });

  it('only enhances cards with existing enhancements', () => {
    const known = new Set(ENHANCEMENTS.map((e) => e.id));
    for (const c of CONSUMABLES) {
      for (const op of c.ops) {
        if (op.op === 'enhanceCards') expect(known.has(op.enhancement)).toBe(true);
      }
    }
  });

  it('has one study per hand type, exactly once', () => {
    const levelled = CONSUMABLES.flatMap((c) =>
      c.ops.flatMap((op) => (op.op === 'levelUpHand' ? [op.hand] : [])),
    );
    expect([...levelled].sort()).toEqual([...RUN_HANDS].sort());
    for (const hand of RUN_HANDS) {
      const study = CONSUMABLES.find((c) => c.id === `study_${hand}`);
      expect(study).toMatchObject({ cost: 3, targets: null, ops: [{ op: 'levelUpHand', hand }] });
    }
  });

  it('needs targets for card ops and none for levelUpHand', () => {
    for (const c of CONSUMABLES) {
      for (const op of c.ops) {
        if (CARD_OPS.includes(op.op)) expect(c.targets).not.toBeNull();
        if (op.op === 'levelUpHand') expect(c.targets).toBeNull();
      }
    }
  });

  it('allows duplicateCard only with a single target', () => {
    for (const c of CONSUMABLES) {
      if (c.ops.some((op) => op.op === 'duplicateCard')) {
        expect(c.targets?.max).toBe(1);
      }
    }
  });

  it('defines the expected enhancement, suit and other consumables', () => {
    const byId = new Map(CONSUMABLES.map((c) => [c.id, c]));
    const expectEnh: Array<[string, string, number]> = [
      ['reinforce', 'reinforced', 3],
      ['charge', 'charged', 4],
      ['gild', 'gilded', 3],
      ['weigh', 'heavy', 3],
      ['anchor_card', 'anchor', 4],
      ['volatilize', 'volatile', 5],
    ];
    for (const [id, enhancement, cost] of expectEnh) {
      expect(byId.get(id)).toEqual({
        id,
        cost,
        targets: { min: 1, max: 2 },
        ops: [{ op: 'enhanceCards', enhancement }],
      });
    }
    for (const suit of ['s', 'h', 'd', 'c'] as const) {
      expect(byId.get(`paint_${suit}`)).toEqual({
        id: `paint_${suit}`,
        cost: 3,
        targets: { min: 1, max: 3 },
        ops: [{ op: 'changeSuit', suit }],
      });
    }
    expect(byId.get('elevate')).toEqual({
      id: 'elevate',
      cost: 3,
      targets: { min: 1, max: 2 },
      ops: [{ op: 'shiftRank', delta: 1 }],
    });
    expect(byId.get('scrap')).toEqual({
      id: 'scrap',
      cost: 2,
      targets: { min: 1, max: 2 },
      ops: [{ op: 'destroyCards' }],
    });
    expect(byId.get('twin')).toEqual({
      id: 'twin',
      cost: 4,
      targets: { min: 1, max: 1 },
      ops: [{ op: 'duplicateCard' }],
    });
  });

  it('is wired into DEFAULT_CONTENT', () => {
    expect(DEFAULT_CONTENT.consumables).toBe(CONSUMABLES);
  });
});

describe('packs content', () => {
  it('has the 3 MVP packs with their ids, kinds and costs', () => {
    expect(PACKS.map((p) => [p.id, p.kind, p.cost, p.size, p.picks])).toEqual([
      ['pack_joker', 'joker', 6, 3, 1],
      ['pack_consumable', 'consumable', 4, 3, 1],
      ['pack_card', 'card', 5, 3, 1],
    ]);
  });

  it('has unique ids and picks within the size', () => {
    expect(new Set(PACKS.map((p) => p.id)).size).toBe(PACKS.length);
    for (const p of PACKS) {
      expect(p.picks).toBeGreaterThanOrEqual(1);
      expect(p.size).toBeGreaterThanOrEqual(p.picks);
    }
  });

  it('is wired into DEFAULT_CONTENT', () => {
    expect(DEFAULT_CONTENT.packs).toBe(PACKS);
  });
});

describe('vouchers content', () => {
  it('has the 6 MVP vouchers with their ids, costs and modifiers', () => {
    expect(VOUCHERS.map((v) => [v.id, v.cost, v.modifiers])).toEqual([
      ['extra_hand', 10, [{ key: 'hands', delta: 1 }]],
      ['extra_discard', 8, [{ key: 'discards', delta: 1 }]],
      ['joker_slot', 10, [{ key: 'jokerSlots', delta: 1 }]],
      ['consumable_slot', 6, [{ key: 'consumableSlots', delta: 1 }]],
      ['cheap_reroll', 6, [{ key: 'rerollBaseCost', delta: -1 }]],
      ['interest_cap', 8, [{ key: 'interestCap', delta: 1 }]],
    ]);
  });

  it('has unique ids and non-empty, non-zero modifiers', () => {
    expect(new Set(VOUCHERS.map((v) => v.id)).size).toBe(VOUCHERS.length);
    for (const v of VOUCHERS) {
      expect(v.modifiers.length).toBeGreaterThanOrEqual(1);
      for (const m of v.modifiers) expect(m.delta).not.toBe(0);
    }
  });

  it('is wired into DEFAULT_CONTENT', () => {
    expect(DEFAULT_CONTENT.vouchers).toBe(VOUCHERS);
  });
});

describe('editions content', () => {
  it('has foil, holo, poly and ample with unique ids and positive surcharges', () => {
    expect(EDITIONS.map((e) => e.id)).toEqual(['foil', 'holo', 'poly', 'ample']);
    for (const e of EDITIONS) expect(Number.isInteger(e.cost) && e.cost > 0).toBe(true);
  });

  it('each edition scores something or opens a slot', () => {
    for (const e of EDITIONS) {
      expect(e.effect !== undefined || (e.extraJokerSlots ?? 0) > 0).toBe(true);
    }
  });

  it('is part of the default content', () => {
    expect(DEFAULT_CONTENT.editions).toBe(EDITIONS);
  });
});

describe('jokers and bosses content (5d)', () => {
  const NEW_JOKERS = [
    'crowd',
    'thin_deck',
    'student',
    'first_light',
    'boss_hunter',
    'rising_tide',
    'big_tip',
    'extra_pocket',
    'boss_breather',
    'ensemble',
    'level_scholar',
    'snowball',
    'full_hand',
    'low_roller',
    'echo_ace',
    'grand_prism',
    'banker',
    'foursome',
    'twin_echo',
    'war_chest',
    'star_dealer',
    'golden_age',
    'last_stand',
  ];

  it('ships 90 jokers with unique ids and a valid rarity each', () => {
    const jokers = DEFAULT_CONTENT.jokers;
    expect(jokers).toHaveLength(90);
    expect(new Set(jokers.map((j) => j.id)).size).toBe(90);
    const count = (r: string) => jokers.filter((j) => j.rarity === r).length;
    expect([count('common'), count('uncommon'), count('rare'), count('legendary')]).toEqual([
      35, 35, 15, 5,
    ]);
    for (const id of NEW_JOKERS) expect(jokers.some((j) => j.id === id)).toBe(true);
  });

  it('prices every joker between 3 and 14, legendaries at 12 or more', () => {
    for (const joker of DEFAULT_CONTENT.jokers) {
      expect(joker.cost).toBeGreaterThanOrEqual(3);
      expect(joker.cost).toBeLessThanOrEqual(14);
      if (joker.rarity === 'legendary') expect(joker.cost).toBeGreaterThanOrEqual(12);
    }
  });

  it('ships 13 bosses with unique ids: 11 regular and 2 final', () => {
    const bosses = DEFAULT_CONTENT.bosses;
    expect(bosses).toHaveLength(13);
    expect(new Set(bosses.map((b) => b.id)).size).toBe(13);
    const final = bosses.filter((b) => b.tier === 'final');
    expect(final.map((b) => b.id).sort()).toEqual(['miser', 'sovereign']);
    expect(bosses.filter((b) => (b.tier ?? 'regular') === 'regular')).toHaveLength(11);
    expect(bosses.every((b) => b.tier !== undefined)).toBe(true);
  });

  it('gives every boss at least one rule, and only finals multiply the target', () => {
    for (const boss of DEFAULT_CONTENT.bosses) {
      const rules = Object.keys(boss).filter((key) => key !== 'id' && key !== 'tier');
      expect(rules.length).toBeGreaterThan(0);
      if (boss.targetMultiplier !== undefined) expect(boss.tier).toBe('final');
    }
  });
});
