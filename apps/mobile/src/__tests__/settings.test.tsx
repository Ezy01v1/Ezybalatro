import { HAND_CATEGORIES } from '@naipes/engine';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import Storage from 'expo-sqlite/kv-store';
import HelpScreen from '@/app/help';
import SettingsScreen from '@/app/settings';
import TutorialRoute from '@/app/tutorial';
import { haptics, playSound } from '@/feedback/feedback';
import { useGame } from '@/game/store';
import { HAND_EXAMPLES, HAND_NAMES, HELP_SECTIONS } from '@/i18n/es';
import { loadSettings, useSettings } from '@/settings/settings';

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  router: {
    push: (p: string) => mockRouter.push(p),
    replace: (p: string) => mockRouter.replace(p),
    back: () => mockRouter.back(),
    canGoBack: () => mockRouter.canGoBack(),
  },
}));
const mockPlay = jest.fn();
jest.mock('expo-audio', () => ({
  createAudioPlayer: () => ({ play: mockPlay, seekTo: () => Promise.resolve(), volume: 1 }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  useGame.getState().exitRun();
  useSettings.getState().set({ sound: true, haptics: true, tutorialDone: false });
});

describe('settings', () => {
  it('defaults survive missing or broken data, value by value', () => {
    const defaults = { sound: true, haptics: true, tutorialDone: false };
    Storage.removeItemSync('app.settings');
    expect(loadSettings()).toEqual(defaults);
    for (const raw of ['{nope', 'null', '[]', '{"sound":"no"}']) {
      Storage.setItemSync('app.settings', raw);
      expect(loadSettings()).toEqual(defaults);
    }
    Storage.setItemSync('app.settings', '{"sound":false}');
    expect(loadSettings()).toEqual({ ...defaults, sound: false });
  });

  it('turning sound off silences the game and is remembered', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('setting-sound'));
    expect(loadSettings().sound).toBe(false);
    expect(screen.getByTestId('setting-sound').props.accessibilityState.checked).toBe(false);
    playSound('win');
    expect(mockPlay).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('setting-sound'));
    expect(mockPlay).toHaveBeenCalledTimes(1); // the sample
  });

  it('turning vibration off stops the haptics', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('setting-haptics'));
    haptics.select();
    haptics.play();
    haptics.win();
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('leads to the help, the tutorial and the profile', async () => {
    await render(<SettingsScreen />);
    for (const [testID, path] of [
      ['open-help', '/help'],
      ['open-tutorial', '/tutorial'],
      ['open-profile', '/profile'],
    ] as const) {
      await fireEvent.press(screen.getByTestId(testID));
      expect(mockRouter.push).toHaveBeenLastCalledWith(path);
    }
  });
});

describe('tutorial route', () => {
  it('skipping marks it as done and goes back', async () => {
    await render(<TutorialRoute />);
    await fireEvent.press(screen.getByTestId('tutorial-leave'));
    expect(loadSettings().tutorialDone).toBe(true);
    expect(mockRouter.back).toHaveBeenCalled();
    expect(useGame.getState().run).toBeNull();
  });
});

describe('help', () => {
  it('shows every section and every hand with its example', async () => {
    await render(<HelpScreen />);
    for (const { id } of HELP_SECTIONS) expect(screen.getByTestId(`help-${id}`)).toBeTruthy();
    for (const hand of HAND_CATEGORIES) {
      expect(screen.getByText(HAND_NAMES[hand])).toBeTruthy();
      // One small card per card of the example, with its rank.
      const cards = HAND_EXAMPLES[hand].split(' ').map((c) => c.replace(/[♠♥♦♣].*/, ''));
      expect(screen.getByTestId(`example-${hand}`)).toHaveTextContent(cards.join(''));
    }
    await fireEvent.press(screen.getByTestId('help-back'));
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
