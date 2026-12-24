import type { JokerInstance } from '@naipes/engine';
import { render, screen } from '@testing-library/react-native';
import { JokerDetailSheet } from '@/components/roguelike/JokerDetailSheet';
import { useGame } from '@/game/store';

const row = (...ids: string[]): JokerInstance[] =>
  ids.map((jokerId, i) => ({ instanceId: `j${i + 1}`, jokerId, state: {} }));

async function detailOf(jokers: JokerInstance[], index: number) {
  useGame.getState().startRun('COPY');
  useGame.setState({ run: { ...useGame.getState().run!, jokers } });
  await render(<JokerDetailSheet joker={jokers[index]!} onClose={jest.fn()} />);
}

afterEach(() => useGame.getState().exitRun());

it('says who it copies now, and changes with the order', async () => {
  await detailOf(row('mirror', 'ember'), 0);
  expect(screen.getByTestId('joker-detail-copying')).toHaveTextContent('Ahora copia a Brasa');
});

it('says when there is nobody to copy', async () => {
  await detailOf(row('ember', 'mirror'), 1);
  expect(screen.getByTestId('joker-detail-copying')).toHaveTextContent(/no copia a nadie/);
});

it('says nothing for the other jokers', async () => {
  await detailOf(row('ember', 'mirror'), 0);
  expect(screen.queryByTestId('joker-detail-copying')).toBeNull();
});
