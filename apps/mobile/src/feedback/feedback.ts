import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useSettings } from '@/settings/settings';

/** Sound never carries information on its own: every sound has a visual counterpart. */
const SOURCES = {
  select: require('../../assets/sfx/select.wav'),
  deal: require('../../assets/sfx/deal.wav'),
  play: require('../../assets/sfx/play.wav'),
  chips: require('../../assets/sfx/chips.wav'),
  mult: require('../../assets/sfx/mult.wav'),
  joker: require('../../assets/sfx/joker.wav'),
  win: require('../../assets/sfx/win.wav'),
  lose: require('../../assets/sfx/lose.wav'),
  coin: require('../../assets/sfx/coin.wav'),
  flip: require('../../assets/sfx/flip.wav'),
  turn: require('../../assets/sfx/turn.wav'),
  check: require('../../assets/sfx/check.wav'),
} as const;

export type Sound = keyof typeof SOURCES;

const players = new Map<Sound, AudioPlayer>();

export function playSound(sound: Sound): void {
  if (!useSettings.getState().sound) return;
  try {
    let player = players.get(sound);
    if (!player) {
      player = createAudioPlayer(SOURCES[sound]);
      player.volume = 0.6;
      players.set(sound, player);
    }
    void player.seekTo(0);
    player.play();
  } catch {
    // Audio is optional: a failure must never break the game.
  }
}

const safe = (promise: () => Promise<void>) => {
  if (!useSettings.getState().haptics) return;
  try {
    void promise().catch(() => {});
  } catch {
    // Haptics unavailable (simulator, setting off).
  }
};

export const haptics = {
  light: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  select: () => safe(() => Haptics.selectionAsync()),
  limit: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  play: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  joker: (multiplies: boolean) =>
    safe(() =>
      Haptics.impactAsync(
        multiplies ? Haptics.ImpactFeedbackStyle.Rigid : Haptics.ImpactFeedbackStyle.Light,
      ),
    ),
  win: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
