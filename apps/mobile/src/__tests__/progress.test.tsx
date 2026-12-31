import {
  createRun,
  DEFAULT_CONTENT,
  DEFAULT_RUN_CONFIG,
  runReducer,
  type RunConfig,
  type RunState,
} from '@naipes/engine';
import { fireEvent, render, screen } from '@testing-library/react-native';
import Storage from 'expo-sqlite/kv-store';
import ProgressScreen from '@/app/progress';
import { useGame } from '@/game/store';
import { BOSS_TEXTS, es, JOKER_TEXTS } from '@/i18n/es';
import { advance, EMPTY_PROGRESS, favoriteHand, runsPlayed } from '@/progress/progress';
import { loadProgress, useProgress } from '@/progress/store';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

/** Any single card beats every blind. */
const EASY: RunConfig = {
  ...DEFAULT_RUN_CONFIG,
  anteTargets: Array(8).fill(1),
  startingMoney: 100,
};
/** One hand that can never be enough. */
const HOPELESS: RunConfig = { ...EASY, hands: 1, anteTargets: Array(8).fill(1e9) };

const game = () => useGame.getState();
const progress = () => useProgress.getState().progress;
function playOne() {
  game().toggleCard(game().run!.hand[0]!.id);
  game().play();
}
const finishHand = () => {
  game().finishPlayback();
  game().dismissRoundSummary();
};

beforeEach(() => {
  game().exitRun();
  Storage.removeItemSync('roguelike.progress');
  useProgress.setState({ progress: EMPTY_PROGRESS });
});

describe('counting', () => {
  it('keeps the explained record and the finished run after reloading', async () => {
    game().startRun('HISTORIA', HOPELESS);
    const card = game().run!.hand[0]!;
    playOne();
    expect(loadProgress().recordDetail).toMatchObject({
      seed: 'HISTORIA',
      level: 1,
      cards: [card],
      scoringIds: [card.id],
    });
    expect(loadProgress().history[0]).toMatchObject({ seed: 'HISTORIA', status: 'lost' });
    await render(<ProgressScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Ver mano récord' }));
    expect(screen.getByTestId('hand-record')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('tab-history'));
    expect(screen.getByText('HISTORIA')).toBeTruthy();
  });

  it('unlocks the sealed receipt for future normal runs and leaves the active pool fixed', () => {
    game().startRun(undefined, EASY);
    const run = game().run!;
    useGame.setState({ run: { ...run, discardedSeal: true } });
    playOne();
    expect(progress().unlocked).toContain('sealed_receipt');
    expect(game().pendingRun?.config.unlockedJokers).toEqual([]);
    game().startRun(undefined, EASY);
    expect(game().run?.config.unlockedJokers).toContain('sealed_receipt');
  });
  it('a lost run counts once, as soon as the hand is played, and is saved', () => {
    game().startRun('LOSE', HOPELESS);
    playOne();
    // The count is still on screen: closing the app now must not lose the result.
    expect(loadProgress()).toMatchObject({ lost: 1, bestAnte: 1, streak: 0 });
    finishHand();
    expect(progress().lost).toBe(1);
    expect(progress().bestHand!.score).toBeGreaterThan(0);
    expect(favoriteHand(progress())).toBe('high_card');
    expect(loadProgress()).toEqual(progress());
  });

  it('winning a whole run counts the win, its jokers and its bosses', () => {
    game().startRun('WIN', EASY);
    let bought: string | null = null;
    while (game().run!.status === 'in_progress') {
      const run = game().run!;
      if (run.phase === 'blindSelect') game().startBlind();
      else if (run.phase === 'shop') {
        const offer = run.shop[0]!;
        if (!bought && offer.kind === 'joker' && game().buy(0) === null) bought = offer.jokerId;
        game().leaveShop();
      } else {
        playOne();
        finishHand();
      }
    }
    expect(game().run!.status).toBe('won');
    expect(progress()).toMatchObject({ won: 1, lost: 0, streak: 1, bestStreak: 1, bestAnte: 8 });
    expect(progress().jokers).toEqual([bought]);
    expect(progress().jokersWon).toEqual([bought]);
    expect(progress().bosses.length).toBeGreaterThan(1);
  });

  it('abandoning or replacing a run counts only if a hand was played', () => {
    game().startRun('A', EASY);
    game().startRun('B', EASY);
    game().abandon();
    expect(runsPlayed(progress())).toBe(0);
    game().startRun('C', EASY);
    playOne();
    game().startRun('D', EASY); // still counting the hand of the previous one
    expect(progress().abandoned).toBe(1);
    playOne();
    finishHand();
    game().abandon();
    expect(progress().abandoned).toBe(2);
    // A finished run is not counted again when the next one starts.
    game().startRun('E', HOPELESS);
    playOne();
    game().startRun('F', EASY);
    expect(progress()).toMatchObject({ abandoned: 2, lost: 1 });
  });

  it('a loss or an abandoned run ends the streak but keeps the best one', () => {
    const run = { ...createRun('S', EASY).state, handsPlayed: 3 };
    const end = (p: typeof EMPTY_PROGRESS, status: RunState['status']) =>
      advance(p, run, { ...run, status }, []);
    const two = end(end(EMPTY_PROGRESS, 'won'), 'won');
    expect(end(two, 'lost')).toMatchObject({ streak: 0, bestStreak: 2 });
    expect(end(two, 'abandoned')).toMatchObject({ streak: 0, bestStreak: 2 });
  });

  it('an action with nothing new returns the same object, so nothing is written', () => {
    const { state } = createRun('SAME', EASY);
    const sorted = runReducer(state, { type: 'sortHand', by: 'rank' });
    if (!sorted.ok) throw new Error('sortHand rejected');
    expect(advance(EMPTY_PROGRESS, state, sorted.state, sorted.events)).toBe(EMPTY_PROGRESS);
  });
});

describe('loading', () => {
  it('keeps what is readable and zeroes the rest', () => {
    for (const raw of ['{nope', 'null', '[]', '7']) {
      Storage.setItemSync('roguelike.progress', raw);
      expect(loadProgress()).toEqual(EMPTY_PROGRESS);
    }
    Storage.setItemSync(
      'roguelike.progress',
      '{"won":4,"lost":"x","bestHand":{"score":null,"type":"pair"},"jokers":["ember",3,"ember"],"handPlays":{"pair":2,"flush":-1}}',
    );
    expect(loadProgress()).toEqual({
      ...EMPTY_PROGRESS,
      won: 4,
      jokers: ['ember'],
      handPlays: { ...EMPTY_PROGRESS.handPlays, pair: 2 },
    });
  });
});

describe('ProgressScreen', () => {
  it('invites to play before the first run', async () => {
    await render(<ProgressScreen />);
    expect(screen.getByText(es.progress.empty)).toBeTruthy();
  });

  it('shows the numbers', async () => {
    useProgress.setState({
      progress: { ...EMPTY_PROGRESS, won: 1, lost: 3, bestHand: { score: 12500, type: 'flush' } },
    });
    await render(<ProgressScreen />);
    expect(screen.getByLabelText('Runs ganadas: 1, 25 %')).toBeTruthy();
    expect(screen.getByLabelText('Mejor mano: 12.500, Color')).toBeTruthy();
  });

  it('the collection hides what was not found and opens what was', async () => {
    const boss = DEFAULT_CONTENT.bosses[0]!.id;
    useProgress.setState({
      progress: { ...EMPTY_PROGRESS, jokers: ['ember'], jokersWon: ['ember'], bosses: [boss] },
    });
    await render(<ProgressScreen />);
    await fireEvent.press(screen.getByTestId('tab-collection'));
    expect(screen.getByText(`Comodines 1/${DEFAULT_CONTENT.jokers.length}`)).toBeTruthy();
    expect(screen.getByText(BOSS_TEXTS[boss]!.name)).toBeTruthy();
    expect(screen.getByLabelText('Brasa, Común, ganaste con él')).toBeTruthy();
    expect(screen.queryByText(JOKER_TEXTS.prism!.name)).toBeNull();
    await fireEvent.press(screen.getByTestId('collection-prism'));
    expect(screen.queryByTestId('joker-detail')).toBeNull();
    await fireEvent.press(screen.getByTestId('collection-ember'));
    expect(screen.getByTestId('joker-detail')).toBeTruthy();
  });
});
