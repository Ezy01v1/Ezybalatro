import type { JokerInstance } from '@naipes/engine';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { JokerRail } from '@/components/roguelike/JokerRail';

const understudy: JokerInstance = {
  instanceId: 'j1',
  jokerId: 'understudy',
  state: {},
  edition: 'poly',
};

// Jest computes no layout: these guard what went wrong on the phone.
it('the edition hangs from the effect below, not from the top, where long names are', async () => {
  await render(<JokerRail jokers={[understudy]} slots={5} />);
  const style = StyleSheet.flatten(screen.getByTestId('joker-edition-j1').parent!.props.style);
  expect(style.bottom).toBeGreaterThan(0);
  expect(style.top).toBeUndefined();
});

it('the floating label can be wider than its joker', async () => {
  await render(<JokerRail jokers={[understudy]} slots={5} labels={{ j1: '↻ ×1,5 mult' }} />);
  const style = StyleSheet.flatten(screen.getByTestId('joker-label-j1').props.style);
  expect(style.left).toBeLessThan(0);
  expect(style.right).toBeLessThan(0);
});
