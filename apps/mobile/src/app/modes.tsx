import { buildRunConfig, DIFFICULTIES, STARTING_DECKS } from '@naipes/engine';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { dailyConfig, dailyDay, dailySeed, useDaily } from '@/daily/daily';
import { formatNumber } from '@/game/format';
import { useGame } from '@/game/store';
import { DECK_TEXTS, DIFFICULTY_TEXTS, es } from '@/i18n/es';
import { layout, palette, spacing } from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { Button, Screen, Text } from '@/ui/primitives';
import { ScreenTitle } from '@/ui/ScreenTitle';

const t = es.modes;

/** One choice of a list where exactly one is on. */
function Option({
  testID,
  name,
  description,
  selected,
  onPress,
}: {
  testID: string;
  name: string;
  description: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityLabel={`${name}. ${description}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
    >
      <Panel
        tone={selected ? 'tin' : 'night'}
        edge={selected ? palette.gold : palette.plumHigh}
        contentStyle={styles.option}
      >
        <Text variant="subtitle">{selected ? `✓ ${name}` : name}</Text>
        <Text variant="caption">{description}</Text>
      </Panel>
    </Pressable>
  );
}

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
        <View style={styles.group} accessibilityRole="radiogroup">
          <Text variant="title" accessibilityRole="header">
            {t.deck}
          </Text>
          {STARTING_DECKS.map(({ id }) => (
            <Option
              key={id}
              testID={`deck-${id}`}
              {...DECK_TEXTS[id]!}
              selected={id === deckId}
              onPress={() => setDeckId(id)}
            />
          ))}
        </View>
        <View style={styles.group} accessibilityRole="radiogroup">
          <Text variant="title" accessibilityRole="header">
            {t.difficulty}
          </Text>
          {DIFFICULTIES.map(({ id }) => (
            <Option
              key={id}
              testID={`difficulty-${id}`}
              {...DIFFICULTY_TEXTS[id]!}
              selected={id === difficultyId}
              onPress={() => setDifficultyId(id)}
            />
          ))}
        </View>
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
  group: { gap: spacing.sm },
  option: { padding: spacing.md, gap: spacing.xxs },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: layout.gutter,
    paddingVertical: spacing.sm,
  },
  half: { flex: 1 },
});
