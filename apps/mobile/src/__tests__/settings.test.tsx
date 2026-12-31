import { HAND_CATEGORIES } from '@naipes/engine';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import Storage from 'expo-sqlite/kv-store';
import { AppState, type AppStateStatus } from 'react-native';
import HelpScreen from '@/app/help';
import SettingsScreen from '@/app/settings';
import TutorialRoute from '@/app/tutorial';
import { BackgroundMusic } from '@/feedback/BackgroundMusic';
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
const mockEffect = { play: mockPlay, seekTo: () => Promise.resolve(), volume: 1 };
const mockCreateAudioPlayer = jest.fn(() => mockEffect);
const mockMusic = {
  ...mockEffect,
  play: jest.fn(),
  pause: jest.fn(),
  remove: jest.fn(),
  setPlaybackRate: jest.fn(),
  loop: false,
};
jest.mock('expo-audio', () => ({
  createAudioPlayer: () => mockCreateAudioPlayer(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  useGame.getState().exitRun();
  useSettings.getState().set({ sound: true, musicVolume: 40, haptics: true, tutorialDone: false });
});

describe('settings', () => {
  it('defaults survive missing or broken data, value by value', () => {
    const defaults = { sound: true, musicVolume: 40, haptics: true, tutorialDone: false };
    Storage.removeItemSync('app.settings');
    expect(loadSettings()).toEqual(defaults);
    for (const raw of ['{nope', 'null', '[]', '{"sound":"no"}']) {
      Storage.setItemSync('app.settings', raw);
      expect(loadSettings()).toEqual(defaults);
    }
    Storage.setItemSync('app.settings', '{"sound":false}');
    expect(loadSettings()).toEqual({ ...defaults, sound: false, musicVolume: 0 });
  });

  it('turning effects off silences them and leaves the music volume alone', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('setting-sound'));
    expect(loadSettings().sound).toBe(false);
    expect(loadSettings().musicVolume).toBe(40);
    expect(screen.getByTestId('setting-sound').props.accessibilityState.checked).toBe(false);
    playSound('win');
    expect(mockPlay).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('setting-sound'));
    expect(mockPlay).toHaveBeenCalledTimes(1); // the sample
  });

  it('remembers music volume independently, including zero', async () => {
    useSettings.getState().set({ musicVolume: 10 });
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Bajar volumen de música' }));
    expect(loadSettings()).toMatchObject({ sound: true, musicVolume: 0 });
    expect(screen.getByTestId('setting-music-down').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Subir volumen de música' }));
    expect(loadSettings()).toMatchObject({ sound: true, musicVolume: 10 });
  });

  it('loops music in the foreground and pauses it in the background or at zero volume', async () => {
    mockCreateAudioPlayer.mockReturnValueOnce(mockMusic);
    let onState: ((state: AppStateStatus) => void) | undefined;
    const remove = jest.fn();
    const listener = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_name, callback) => {
        onState = callback;
        return { remove };
      });
    try {
      const view = await render(<BackgroundMusic />);
      await act(async () => onState?.('active'));
      expect(mockMusic.loop).toBe(true);
      expect(mockMusic.volume).toBe(0.4);
      expect(mockMusic.play).toHaveBeenCalled();
      await act(async () => onState?.('background'));
      expect(mockMusic.pause).toHaveBeenCalled();
      mockMusic.play.mockClear();
      await act(async () => useSettings.getState().set({ musicVolume: 0 }));
      await act(async () => onState?.('active'));
      expect(mockMusic.volume).toBe(0);
      expect(mockMusic.play).not.toHaveBeenCalled();
      await view.unmount();
      expect(remove).toHaveBeenCalled();
      expect(mockMusic.remove).toHaveBeenCalled();
    } finally {
      listener.mockRestore();
    }
  });

  it('changes the loop tempo across run scenes without replacing the player', async () => {
    mockCreateAudioPlayer.mockReturnValueOnce(mockMusic);
    const listener = jest
      .spyOn(AppState, 'addEventListener')
      .mockReturnValue({ remove: jest.fn() });
    useGame.getState().startRun('MUSIC');
    const run = useGame.getState().run!;
    try {
      const view = await render(<BackgroundMusic inRun />);
      expect(mockMusic.setPlaybackRate).toHaveBeenLastCalledWith(1.08, 'high');
      await act(async () => useGame.setState({ run: { ...run, phase: 'shop' } }));
      expect(mockMusic.setPlaybackRate).toHaveBeenLastCalledWith(0.94, 'high');
      await act(async () => useGame.setState({ run: { ...run, blind: 'boss' } }));
      expect(mockMusic.setPlaybackRate).toHaveBeenLastCalledWith(1.17, 'high');
      expect(mockCreateAudioPlayer).toHaveBeenCalledTimes(1);
      await view.unmount();
    } finally {
      listener.mockRestore();
    }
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
