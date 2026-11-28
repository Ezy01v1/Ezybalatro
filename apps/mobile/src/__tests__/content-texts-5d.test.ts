import { DEFAULT_CONTENT } from '@naipes/engine';
import { BOSS_TEXTS, JOKER_TEXTS, RARITY_TEXTS } from '@/i18n/es';

describe('texts for the 5d content', () => {
  it('every joker has a name, a short label (at most 9 characters) and a description', () => {
    for (const joker of DEFAULT_CONTENT.jokers) {
      const text = JOKER_TEXTS[joker.id];
      expect(text?.name).toBeTruthy();
      expect(text?.short).toBeTruthy();
      expect(text!.short.length).toBeLessThanOrEqual(9);
      expect(text?.description).toBeTruthy();
    }
  });

  it('every boss has a name and a rule, and there is no text for a boss that does not exist', () => {
    for (const boss of DEFAULT_CONTENT.bosses) {
      expect(BOSS_TEXTS[boss.id]?.name).toBeTruthy();
      expect(BOSS_TEXTS[boss.id]?.rule).toBeTruthy();
    }
    expect(Object.keys(BOSS_TEXTS).sort()).toEqual(DEFAULT_CONTENT.bosses.map((b) => b.id).sort());
  });

  it('covers the four rarities with a short label of at most 6 characters', () => {
    expect(Object.keys(RARITY_TEXTS).sort()).toEqual(['common', 'legendary', 'rare', 'uncommon']);
    for (const text of Object.values(RARITY_TEXTS)) {
      expect(text.name).toBeTruthy();
      expect(text.short.length).toBeGreaterThan(0);
      expect(text.short.length).toBeLessThanOrEqual(6);
    }
    for (const joker of DEFAULT_CONTENT.jokers) expect(RARITY_TEXTS[joker.rarity]).toBeTruthy();
  });
});
