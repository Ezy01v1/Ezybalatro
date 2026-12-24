import { RUN_HANDS, SECRET_HANDS } from '@naipes/engine';
import { render, screen } from '@testing-library/react-native';
import Storage from 'expo-sqlite/kv-store';
import HelpScreen from '@/app/help';
import { HandLevelsSheet } from '@/components/roguelike/HandLevelsSheet';
import { loadRun } from '@/game/persistence';
import { useGame } from '@/game/store';
import { CONSUMABLE_TEXTS, HAND_EXAMPLES, HAND_NAMES } from '@/i18n/es';
import { EMPTY_PROGRESS } from '@/progress/progress';
import { loadProgress, useProgress } from '@/progress/store';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

beforeEach(() => {
  useGame.getState().exitRun();
  useProgress.setState({ progress: EMPTY_PROGRESS });
});

it('every hand has its name, its example and its study', () => {
  for (const hand of RUN_HANDS) {
    expect(HAND_NAMES[hand]).toBeTruthy();
    expect(HAND_EXAMPLES[hand]).toBeTruthy();
    expect(CONSUMABLE_TEXTS[`study_${hand}`]!.short.length).toBeLessThanOrEqual(10);
  }
});

it('the help lists a secret hand only after playing it once', async () => {
  const first = await render(<HelpScreen />);
  for (const hand of SECRET_HANDS) expect(screen.queryByText(HAND_NAMES[hand])).toBeNull();
  await first.unmount();
  useProgress.setState({
    progress: {
      ...EMPTY_PROGRESS,
      handPlays: { ...EMPTY_PROGRESS.handPlays, flush_house: 1 },
    },
  });
  await render(<HelpScreen />);
  expect(screen.getByText(HAND_NAMES.flush_house)).toBeTruthy();
  expect(screen.queryByText(HAND_NAMES.flush_five)).toBeNull();
});

it('the list of hand levels shows it once played in the run', async () => {
  useGame.getState().startRun('SECRET');
  const run = useGame.getState().run!;
  const first = await render(<HandLevelsSheet visible run={run} onClose={jest.fn()} />);
  expect(screen.queryByText(HAND_NAMES.five_of_a_kind)).toBeNull();
  await first.unmount();
  const played = { ...run, handPlays: { ...run.handPlays, five_of_a_kind: 1 } };
  await render(<HandLevelsSheet visible run={played} onClose={jest.fn()} />);
  expect(screen.getByText(HAND_NAMES.five_of_a_kind)).toBeTruthy();
});

it('a run and a progress saved by an older version keep working', () => {
  useGame.getState().startRun('OLD');
  const run = useGame.getState().run!;
  const old = JSON.parse(JSON.stringify(run));
  for (const hand of SECRET_HANDS) {
    delete old.handLevels[hand];
    delete old.handPlays[hand];
  }
  Storage.setItemSync('roguelike.run', JSON.stringify(old));
  expect(loadRun()).toEqual({ status: 'ok', run });
  Storage.setItemSync('roguelike.progress', JSON.stringify({ won: 2, handPlays: { pair: 3 } }));
  expect(loadProgress()).toMatchObject({ won: 2, handPlays: { pair: 3, flush_five: 0 } });
  Storage.removeItemSync('roguelike.progress');
});
