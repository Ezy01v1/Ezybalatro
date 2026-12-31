import { buildRunConfig, DEFAULT_RUN_CONFIG, DIFFICULTIES, STARTING_DECKS } from '@naipes/engine';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import Storage from 'expo-sqlite/kv-store';
import ModesScreen from '@/app/modes';
import RunRoute from '@/app/run';
import { dailyConfig, dailyDay, dailySeed, loadDaily, useDaily } from '@/daily/daily';
import { useGame } from '@/game/store';
import { DECK_TEXTS, DIFFICULTY_TEXTS } from '@/i18n/es';
import { EMPTY_PROGRESS } from '@/progress/progress';
import { useProgress } from '@/progress/store';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: (path: string) => mockReplace(path) },
  Redirect: () => null,
}));

const EASY = { ...DEFAULT_RUN_CONFIG, anteTargets: Array(8).fill(1) };
const game = () => useGame.getState();
const today = () => dailyDay();

function playOne() {
  game().toggleCard(game().run!.hand[0]!.id);
  game().play();
  game().finishPlayback();
  game().dismissRoundSummary();
}
function winRun() {
  while (game().run!.status === 'in_progress') {
    const { phase } = game().run!;
    if (phase === 'shop') game().leaveShop();
    else if (phase === 'blindSelect') game().startBlind();
    else playOne();
  }
  expect(game().run!.status).toBe('won');
}

beforeEach(() => {
  mockReplace.mockClear();
  game().exitRun();
  Storage.removeItemSync('roguelike.daily');
  useDaily.setState({ entry: null });
  useProgress.setState({ progress: EMPTY_PROGRESS });
});

it('every deck and difficulty has its texts', () => {
  expect(Object.keys(DECK_TEXTS)).toEqual(STARTING_DECKS.map((d) => d.id));
  expect(Object.keys(DIFFICULTY_TEXTS)).toEqual(DIFFICULTIES.map((d) => d.id));
});

describe('choosing a run', () => {
  it('starts both weekly rules with deterministic seeds and a shared catalog', async () => {
    const view = await render(<ModesScreen />);
    await fireEvent.press(screen.getByTestId('weekly-one_hand'));
    expect(game().run).toMatchObject({
      seed: expect.stringMatching(/^SEMANA-\d+-U$/),
      handsLeft: 1,
      discardsLeft: 5,
      config: { challenge: 'one_hand', unlockedJokers: expect.arrayContaining(['sealed_receipt']) },
    });
    await view.unmount();
    await render(<ModesScreen />);
    await fireEvent.press(screen.getByTestId('weekly-seal_fair'));
    expect(game().run!.deck.filter((card) => card.seal)).toHaveLength(13);
    expect(game().run!.config.earnsUnlocks).toBeUndefined();
  });
  it('starts with the chosen deck and difficulty', async () => {
    await render(<ModesScreen />);
    await fireEvent.press(screen.getByTestId('deck-short'));
    await fireEvent.press(screen.getByTestId('difficulty-hard'));
    expect(screen.getByTestId('deck-short').props.accessibilityState.checked).toBe(true);
    expect(screen.getByTestId('deck-classic').props.accessibilityState.checked).toBe(false);
    await fireEvent.press(screen.getByTestId('modes-start'));
    expect(game().run!.config).toMatchObject({
      ...buildRunConfig('short', 'hard'),
      earnsUnlocks: true,
      unlockedJokers: [],
    });
    expect(mockReplace).toHaveBeenCalledWith('/run');
  });

  it('warns when it would replace a run in progress', async () => {
    const view = await render(<ModesScreen />);
    expect(screen.queryByTestId('modes-replaces')).toBeNull();
    await view.unmount();
    game().startRun('OTHER');
    await render(<ModesScreen />);
    expect(screen.getByTestId('modes-replaces')).toBeTruthy();
  });

  it('"new run" and "repeat seed" keep the deck, without the vouchers bought', async () => {
    const config = buildRunConfig('big_cast', 'hard');
    game().startRun('AGAIN', { ...config, hands: config.hands + 1 });
    game().abandon();
    const view = await render(<RunRoute />);
    expect(screen.getByTestId('run-setup')).toHaveTextContent('Gran Elenco · Difícil');
    await fireEvent.press(screen.getByRole('button', { name: 'Repetir semilla' }));
    expect(game().run).toMatchObject({ seed: 'AGAIN', config });
    await view.unmount();
    game().abandon();
    await render(<RunRoute />);
    await fireEvent.press(screen.getByRole('button', { name: 'Nueva run' }));
    expect(game().run!.config).toMatchObject(config);
  });
});

describe('daily challenge', () => {
  it('is the same for everyone on the same UTC day, and the deck takes turns', () => {
    expect(dailyDay(new Date('2026-12-24T23:59:59-06:00'))).toBe('2026-12-25');
    const decks = ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'].map(
      (day) => dailyConfig(day).setup!.deckId,
    );
    expect(new Set(decks).size).toBe(STARTING_DECKS.length);
    expect(dailyConfig('2026-12-24')).toEqual(dailyConfig('2026-12-24'));
  });

  it('counts one attempt: it can be resumed, but not started again', async () => {
    const first = await render(<ModesScreen />);
    await fireEvent.press(screen.getByTestId('daily-start'));
    expect(game().run!.seed).toBe(dailySeed(today()));
    await first.unmount();
    playOne();
    expect(loadDaily()).toMatchObject({ day: today(), status: 'playing' });
    expect(loadDaily()!.bestHand).toBeGreaterThan(0);

    const second = await render(<ModesScreen />);
    const before = game().run;
    await fireEvent.press(screen.getByTestId('daily-start'));
    expect(game().run).toBe(before);
    await second.unmount();

    game().startRun('ANOTHER');
    expect(loadDaily()!.status).toBe('abandoned');
    await render(<ModesScreen />);
    expect(screen.queryByTestId('daily-start')).toBeNull();
    expect(screen.getByTestId('daily-result')).toBeTruthy();
  });

  it('practising its seed later never changes the result', () => {
    game().startRun(dailySeed(today()));
    useDaily.getState().begin(today());
    game().abandon();
    const result = loadDaily();
    game().startRun(dailySeed(today()));
    playOne();
    expect(loadDaily()).toEqual(result);
  });

  it('yesterday does not block today', async () => {
    useDaily.getState().begin('2020-01-01');
    await render(<ModesScreen />);
    expect(screen.getByTestId('daily-start')).toBeTruthy();
  });

  it('ignores a damaged save', () => {
    Storage.setItemSync('roguelike.daily', '{"day":3');
    expect(loadDaily()).toBeNull();
    Storage.setItemSync('roguelike.daily', '{"day":"2026-12-24","status":"nope"}');
    expect(loadDaily()).toBeNull();
  });
});

describe('endless mode', () => {
  it('goes on from the "run won" screen, survives closing the app and counts one win', async () => {
    game().startRun('WIN', EASY);
    winRun();
    await render(<RunRoute />);
    await fireEvent.press(screen.getByTestId('go-endless'));
    expect(game().run).toMatchObject({ endless: true, ante: 9, phase: 'shop' });
    useGame.setState({ run: null });
    await act(async () => game().hydrate());
    expect(game().run).toMatchObject({ endless: true, ante: 9 });

    await act(async () => {
      useGame.setState({
        run: { ...game().run!, config: { ...EASY, hands: 1, anteTargets: Array(8).fill(1e9) } },
      });
      game().leaveShop();
      game().startBlind();
      playOne();
    });
    expect(game().run!.status).toBe('lost');
    expect(screen.getByText('Fin del infinito')).toBeTruthy();
    expect(screen.queryByTestId('go-endless')).toBeNull();
    expect(useProgress.getState().progress).toMatchObject({ won: 1, lost: 0, streak: 1 });
    expect(useProgress.getState().progress.bestAnte).toBe(9);
  });

  it('is not offered on a lost or abandoned run, and leaving it never breaks the streak', async () => {
    game().startRun('A', EASY);
    game().abandon();
    await render(<RunRoute />);
    expect(screen.queryByTestId('go-endless')).toBeNull();
    await act(async () => {
      game().startRun('WIN', EASY);
      winRun();
      game().continueEndless();
      game().startRun('NEXT');
    });
    expect(useProgress.getState().progress).toMatchObject({ won: 1, abandoned: 0, streak: 1 });
  });
});
