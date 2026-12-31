import { buildRunConfig, DIFFICULTIES, STARTING_DECKS } from '@naipes/engine';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SetupPicker } from '@/components/menu/SetupPicker';
import { dailyConfig, dailyDay, dailySeed, useDaily } from '@/daily/daily';
import { formatNumber } from '@/game/format';
import { useGame } from '@/game/store';
import { WEEKLY_CHALLENGES, weeklyConfig, weeklyNumber, weeklySeed } from '@/game/weekly';
import { DECK_TEXTS, es } from '@/i18n/es';
import { useProgress } from '@/progress/store';
import { layout, spacing } from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { Button, Screen, Text } from '@/ui/primitives';
import { ScreenTitle } from '@/ui/ScreenTitle';

const t = es.modes;

function DailyCard() {
  const run = useGame((s) => s.run);
  const startRun = useGame((s) => s.startRun);
  const entry = useDaily((s) => s.entry);
  const begin = useDaily((s) => s.begin);
  const [day, setDay] = useState(() => dailyDay());
  const today = entry?.day === day ? entry : null;
  const resumable =
    today?.status === 'playing' && run?.status === 'in_progress' && run.seed === dailySeed(day);
  const deckId = dailyConfig(day).setup!.deckId;

  const start = () => {
    // Midnight may have passed with this screen open: show the new day before spending its attempt.
    const now = dailyDay();
    if (now !== day) return setDay(now);
    startRun(dailySeed(day), dailyConfig(day));
    begin(day);
    router.replace('/run');
  };

  return (
    <Panel tone="cream" contentStyle={styles.card} testID="daily-card">
      <Text variant="title" accessibilityRole="header">
        {t.daily}
      </Text>
      <Text variant="caption" tone="muted">
        {t.dailyHelp}
      </Text>
      <Text variant="bodyMedium">{t.dailyDeck(DECK_TEXTS[deckId]!.name)}</Text>
      {today && !resumable ? (
        <Text testID="daily-result">
          {today.status === 'won'
            ? t.dailyWon(formatNumber(today.bestHand))
            : t.dailyDone(today.ante, formatNumber(today.bestHand))}
        </Text>
      ) : (
        <Button
          testID="daily-start"
          variant="buy"
          label={resumable ? es.home.continueRun : t.dailyStart}
          onPress={resumable ? () => router.replace('/run') : start}
        />
      )}
    </Panel>
  );
}

function WeeklyCards() {
  const run = useGame((state) => state.run);
  const start = useGame((state) => state.startRun);
  const bests = useProgress((state) => state.progress.weeklyBests);
  const [week, setWeek] = useState(() => weeklyNumber());
  return (
    <Panel tone="cream" contentStyle={styles.card} testID="weekly-card">
      <Text variant="title" accessibilityRole="header">
        {t.weekly}
      </Text>
      <Text variant="caption" tone="muted">
        {t.weeklyHelp}
      </Text>
      {WEEKLY_CHALLENGES.map((challenge) => {
        const seed = weeklySeed(week, challenge);
        const best = bests[seed] ?? 0;
        const resumable = run?.seed === seed && run.status === 'in_progress';
        const { title, rule } = t.weeklyChallenges[challenge];
        return (
          <View key={challenge} style={styles.challenge}>
            <Text variant="bodyMedium">{title}</Text>
            <Text variant="caption">{rule}</Text>
            {best > 0 ? <Text variant="caption">{t.weeklyBest(formatNumber(best))}</Text> : null}
            <Button
              testID={`weekly-${challenge}`}
              variant="secondary"
              label={resumable ? es.home.continueRun : t.weeklyPlay}
              accessibilityLabel={`${resumable ? es.home.continueRun : t.weeklyPlay} · ${title}`}
              onPress={() => {
                const now = weeklyNumber();
                if (now !== week) return setWeek(now);
                if (!resumable) start(seed, weeklyConfig(challenge));
                router.replace('/run');
              }}
            />
          </View>
        );
      })}
    </Panel>
  );
}

/** Other ways to play the roguelike: the challenge of the day, and a run with a chosen deck. */
export default function ModesScreen() {
  const run = useGame((s) => s.run);
  const startRun = useGame((s) => s.startRun);
  // The last choice stays: whoever plays a deck usually plays it again.
  const [deckId, setDeckId] = useState(run?.config.setup?.deckId ?? STARTING_DECKS[0]!.id);
  const [difficultyId, setDifficultyId] = useState(
    run?.config.setup?.difficultyId ?? DIFFICULTIES[0]!.id,
  );
  return (
    <Screen background="plum">
      <ScrollView contentContainerStyle={styles.body}>
        <ScreenTitle>{t.title}</ScreenTitle>
        {run?.status === 'in_progress' ? (
          <Text variant="caption" center testID="modes-replaces">
            {t.replaces}
          </Text>
        ) : null}
        <DailyCard />
        <WeeklyCards />
        <SetupPicker
          deckId={deckId}
          difficultyId={difficultyId}
          onDeck={setDeckId}
          onDifficulty={setDifficultyId}
        />
      </ScrollView>
      <View style={styles.footer}>
        <Button variant="ghost" label={t.back} onPress={() => router.back()} style={styles.half} />
        <Button
          testID="modes-start"
          label={t.start}
          onPress={() => {
            startRun(undefined, buildRunConfig(deckId, difficultyId));
            router.replace('/run');
          }}
          style={styles.half}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: layout.gutter, gap: spacing.lg },
  card: { padding: spacing.md, gap: spacing.sm },
  challenge: { gap: spacing.xs },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: layout.gutter,
    paddingVertical: spacing.sm,
  },
  half: { flex: 1 },
});
