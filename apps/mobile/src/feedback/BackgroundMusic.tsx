import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useGame } from '@/game/store';
import { useSettings } from '@/settings/settings';

const TRACK = require('../../assets/music/mesa-nocturna.wav');
const TEMPO = { menu: 1, table: 1.08, shop: 0.94, boss: 1.17, last: 1.22, reward: 1 };

/** Keep one loop in phase while changing tempo and level across the run. */
export function BackgroundMusic({ inRun = false }: { inRun?: boolean }) {
  const player = useRef<AudioPlayer | null>(null);
  const [appState, setAppState] = useState(AppState.currentState);
  const volume = useSettings((state) => state.musicVolume);
  const scene = useGame(({ run, roundSummary }) => {
    if (!inRun || !run) return 'menu';
    if (roundSummary || run.status === 'won') return 'reward';
    if (run.phase === 'shop') return 'shop';
    if (run.phase !== 'blind') return 'table';
    if (run.handsLeft === 1) return 'last';
    return run.blind === 'boss' ? 'boss' : 'table';
  });

  useEffect(() => {
    try {
      player.current = createAudioPlayer(TRACK);
    } catch {
      return;
    }
    const subscription = AppState.addEventListener('change', setAppState);
    return () => {
      subscription.remove();
      player.current?.remove();
      player.current = null;
    };
  }, []);

  useEffect(() => {
    const current = player.current;
    if (!current) return;
    try {
      current.shouldCorrectPitch = true;
      current.setPlaybackRate(TEMPO[scene], 'high');
    } catch {
      // A tempo change is optional on platforms that cannot apply it.
    }
  }, [scene]);

  useEffect(() => {
    const current = player.current;
    if (!current) return;
    try {
      current.loop = true;
      current.volume = (volume / 100) * (scene === 'reward' ? 0.48 : 1);
      if ((appState ?? 'active') === 'active' && volume > 0) current.play();
      else current.pause();
    } catch {
      // A playback failure must never interrupt a run.
    }
  }, [appState, scene, volume]);

  return null;
}
