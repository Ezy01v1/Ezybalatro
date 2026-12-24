import { router } from 'expo-router';
import { TutorialScreen } from '@/components/tutorial/TutorialScreen';
import { useGame } from '@/game/store';
import { useSettings } from '@/settings/settings';

/** Finishing or skipping counts as done. A run in progress is never replaced from here. */
export default function TutorialRoute() {
  const setSettings = useSettings((s) => s.set);
  const run = useGame((s) => s.run);
  const startRun = useGame((s) => s.startRun);
  const canStart = run?.status !== 'in_progress';
  const leave = () => {
    setSettings({ tutorialDone: true });
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  return (
    <TutorialScreen
      onLeave={leave}
      onStartRun={
        canStart
          ? () => {
              setSettings({ tutorialDone: true });
              startRun();
              router.replace('/run');
            }
          : undefined
      }
    />
  );
}
