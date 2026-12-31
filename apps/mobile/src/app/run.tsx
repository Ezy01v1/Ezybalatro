import { buildRunConfig } from '@naipes/engine';
import { Redirect, router } from 'expo-router';
import { BlindSelectScreen } from '@/components/roguelike/BlindSelectScreen';
import { BossCopyChoice } from '@/components/roguelike/BossCopyChoice';
import { GameScreen } from '@/components/roguelike/GameScreen';
import { RoundWonSheet } from '@/components/roguelike/RoundWonSheet';
import { RunOverScreen } from '@/components/roguelike/RunOverScreen';
import { ShopScreen } from '@/components/roguelike/ShopScreen';
import { isDailySeed } from '@/daily/daily';
import { useGame } from '@/game/store';
import { weeklyConfig } from '@/game/weekly';

/** The run stays mounted underneath: coming back returns to the same point. */
const openHelp = () => router.push('/help');

/** The run route renders the screen that matches the engine phase. */
export default function RunRoute() {
  const run = useGame((s) => s.run);
  const roundSummary = useGame((s) => s.roundSummary);
  const playback = useGame((s) => s.playback);
  const dismissRoundSummary = useGame((s) => s.dismissRoundSummary);
  const startRun = useGame((s) => s.startRun);
  const exitRun = useGame((s) => s.exitRun);
  const continueEndless = useGame((s) => s.continueEndless);
  const resolveBossCopy = useGame((s) => s.resolveBossCopy);

  // Nothing to show (e.g. opened without a run): go home.
  if (!run) return <Redirect href="/" />;
  if (!playback && run.bossCopyCards)
    return <BossCopyChoice cards={run.bossCopyCards} resolve={resolveBossCopy} />;

  if (run.phase === 'ended' && !playback) {
    // Built again from the choice: the run's own config carries the vouchers it bought.
    const { deckId, difficultyId } = run.config.setup ?? {};
    const config = buildRunConfig(deckId, difficultyId);
    const replayConfig = run.config.challenge
      ? weeklyConfig(run.config.challenge)
      : {
          ...config,
          ...(run.config.unlockedJokers ? { unlockedJokers: run.config.unlockedJokers } : {}),
        };
    return (
      <RunOverScreen
        run={run}
        onNewRun={() => (isDailySeed(run.seed) ? startRun() : startRun(undefined, config))}
        onReplay={() => startRun(run.seed, replayConfig)}
        onEndless={continueEndless}
        onHome={() => {
          exitRun();
          router.replace('/');
        }}
      />
    );
  }

  if (run.phase === 'shop' && !playback && !roundSummary)
    return <ShopScreen run={run} onHelp={openHelp} />;

  if (run.phase === 'blindSelect') return <BlindSelectScreen run={run} onHelp={openHelp} />;

  return (
    <>
      <GameScreen run={run} onHelp={openHelp} />
      <RoundWonSheet summary={playback ? null : roundSummary} onContinue={dismissRoundSummary} />
    </>
  );
}
