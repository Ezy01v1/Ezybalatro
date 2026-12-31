import { buildRunConfig, DIFFICULTIES, STARTING_DECKS } from '@naipes/engine';
import { fireEvent, render, screen } from '@testing-library/react-native';
import SeedScreen from '@/app/seed';
import { dailyConfig, dailySeed } from '@/daily/daily';
import { parseShareCode, shareCode } from '@/game/seed';
import { useGame } from '@/game/store';

jest.mock('expo-router', () => ({ router: { replace: jest.fn(), back: jest.fn() } }));

const run = () => useGame.getState().run!;
const checked = (id: string) => screen.getByTestId(id).props.accessibilityState.checked;
const type = (text: string) => fireEvent.changeText(screen.getByTestId('seed-input'), text);

beforeEach(() => useGame.getState().exitRun());

describe('share codes', () => {
  it('go back to the same seed, deck and difficulty', () => {
    for (const deck of STARTING_DECKS)
      for (const difficulty of DIFFICULTIES) {
        const code = shareCode({ seed: 'LUNA-42', config: buildRunConfig(deck.id, difficulty.id) });
        const read = parseShareCode(` ${code.toLowerCase()} `);
        if (deck === STARTING_DECKS[0] && difficulty === DIFFICULTIES[0]) {
          expect(code).toBe('LUNA-42');
          expect(read).toBeNull();
        } else
          expect(read).toEqual({
            seed: 'LUNA-42',
            deckId: deck.id,
            difficultyId: difficulty.id,
          });
      }
  });

  it('a run saved before decks existed shares its seed alone', () => {
    const { setup: _, ...config } = buildRunConfig();
    expect(shareCode({ seed: 'OLD', config })).toBe('OLD');
  });

  it('anything else is a plain seed', () => {
    for (const text of ['LUNA-42', 'A@B', '@SHORT.HARD', 'LUNA@SHORT', 'LUNA@SHORT.NOPE', ''])
      expect(parseShareCode(text)).toBeNull();
  });

  it('the daily run can be shared to practise it with its deck', () => {
    const day = '2026-12-25';
    const code = shareCode({ seed: dailySeed(day), config: dailyConfig(day) });
    expect(parseShareCode(code) ?? { seed: code }).toMatchObject({ seed: dailySeed(day) });
  });

  it('preserves the exact expansion pool including a profile with no unlocks', () => {
    for (const unlockedJokers of [[], ['sealed_receipt', 'cartographer']]) {
      const config = { ...buildRunConfig(), unlockedJokers };
      const code = shareCode({ seed: 'PATIO', config });
      expect(parseShareCode(code)).toEqual({
        seed: 'PATIO',
        deckId: 'classic',
        difficultyId: 'normal',
        unlockedJokers,
      });
    }
  });
});

describe('SeedScreen', () => {
  it('a plain seed plays the standard run', async () => {
    await render(<SeedScreen />);
    await type(' luna-42 ');
    await fireEvent.press(screen.getByTestId('seed-start'));
    expect(run()).toMatchObject({ seed: 'LUNA-42', config: buildRunConfig() });
  });

  it('plays the seed with the chosen deck and difficulty', async () => {
    await render(<SeedScreen />);
    await type('LUNA-42');
    await fireEvent.press(screen.getByTestId('deck-short'));
    await fireEvent.press(screen.getByTestId('difficulty-harder'));
    await fireEvent.press(screen.getByTestId('seed-start'));
    expect(run()).toMatchObject({ seed: 'LUNA-42', config: buildRunConfig('short', 'harder') });
  });

  it('a pasted code picks both, and typing it by hand works too', async () => {
    await render(<SeedScreen />);
    const code = 'LUNA-42@BIG_CAST.HARDER';
    for (let i = 1; i <= code.length; i++) await type(code.slice(0, i));
    expect(checked('deck-big_cast')).toBe(true);
    expect(checked('difficulty-harder')).toBe(true);
    await fireEvent.press(screen.getByTestId('seed-start'));
    expect(run()).toMatchObject({ seed: 'LUNA-42', config: buildRunConfig('big_cast', 'harder') });
  });

  it('choosing after pasting wins over the code', async () => {
    await render(<SeedScreen />);
    await type('LUNA-42@SHORT.HARD');
    await fireEvent.press(screen.getByTestId('deck-savings'));
    expect(screen.getByTestId('seed-input').props.value).toBe('LUNA-42');
    expect(checked('difficulty-hard')).toBe(true);
    await fireEvent.press(screen.getByTestId('seed-start'));
    expect(run().config).toMatchObject(buildRunConfig('savings', 'hard'));
  });

  it('asks for a seed when there is none', async () => {
    await render(<SeedScreen />);
    await fireEvent.press(screen.getByTestId('seed-start'));
    expect(useGame.getState().run).toBeNull();
    expect(screen.getByText('Escribe una semilla para empezar.')).toBeTruthy();
  });
});
