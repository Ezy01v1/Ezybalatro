import { DEFAULT_CONTENT } from '@naipes/engine';
import { render, screen } from '@testing-library/react-native';
import { JokerRail } from '@/components/roguelike/JokerRail';
import { BOSS_ART, JOKER_ART } from '@/components/shared/joker-drawings';

const hidden = { includeHiddenElements: true };

describe('joker illustrations', () => {
  it('every joker and every boss has its own drawing, and there are no leftovers', () => {
    expect(Object.keys(JOKER_ART).sort()).toEqual(DEFAULT_CONTENT.jokers.map((j) => j.id).sort());
    expect(Object.keys(BOSS_ART).sort()).toEqual(DEFAULT_CONTENT.bosses.map((b) => b.id).sort());
    const drawings = [...Object.values(JOKER_ART), ...Object.values(BOSS_ART)].map((d) =>
      d.rows.join(),
    );
    expect(new Set(drawings).size).toBe(drawings.length);
  });

  it('every drawing fills a 16×16 grid with letters of the legend', () => {
    for (const { rows, colors } of [...Object.values(JOKER_ART), ...Object.values(BOSS_ART)]) {
      expect(rows).toHaveLength(16);
      for (const row of rows) expect(row).toHaveLength(16);
      const used = new Set(rows.join('').replaceAll('.', ''));
      expect(Object.keys(colors).sort()).toEqual([...used].sort());
    }
  });

  it('the rail draws the joker next to its written name', async () => {
    await render(
      <JokerRail jokers={[{ instanceId: 'j1', jokerId: 'ember', state: {} }]} slots={5} />,
    );
    expect(screen.getByTestId('joker-art-ember', hidden)).toBeTruthy();
    expect(screen.getByText('Brasa')).toBeTruthy();
  });

  it('an unknown joker still shows its slot', async () => {
    await render(
      <JokerRail jokers={[{ instanceId: 'j1', jokerId: 'gone', state: {} }]} slots={5} />,
    );
    expect(screen.queryByTestId('joker-art-gone', hidden)).toBeNull();
    expect(screen.getByTestId('joker-j1')).toBeTruthy();
  });
});
