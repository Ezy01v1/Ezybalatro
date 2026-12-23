import { DEFAULT_CONTENT } from '@naipes/engine';
import { render, screen } from '@testing-library/react-native';
import { JokerRail } from '@/components/roguelike/JokerRail';
import { JOKER_ART } from '@/components/shared/joker-drawings';

const hidden = { includeHiddenElements: true };

describe('joker illustrations', () => {
  it('every joker has its own drawing, and there are no leftovers', () => {
    expect(Object.keys(JOKER_ART).sort()).toEqual(DEFAULT_CONTENT.jokers.map((j) => j.id).sort());
    const drawings = Object.values(JOKER_ART).map((shapes) => JSON.stringify(shapes));
    expect(new Set(drawings).size).toBe(drawings.length);
  });

  it('paths only hold valid numbers', () => {
    for (const shapes of Object.values(JOKER_ART))
      for (const { d } of shapes) expect(d).toMatch(/^M[-\d.\sa-zA-Z]+$/);
    expect(JSON.stringify(JOKER_ART)).not.toContain('NaN');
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
