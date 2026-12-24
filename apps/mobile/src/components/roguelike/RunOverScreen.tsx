import { DIFFICULTIES, STARTING_DECKS, type RunState } from '@naipes/engine';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatNumber } from '@/game/format';
import { shareCode } from '@/game/seed';
import { isDailySeed } from '@/daily/daily';
import { DECK_TEXTS, DIFFICULTY_TEXTS, es } from '@/i18n/es';
import { layout, palette, spacing } from '@/theme/tokens';
import { FerrisWheel } from '@/components/shared/FerrisWheel';
import { Chip, Panel } from '@/ui/Panel';
import { Button, Screen, Text } from '@/ui/primitives';

/** How the run was set up, or null for the standard one. */
function setupLabel(run: RunState): string | null {
  if (isDailySeed(run.seed)) return es.modes.daily;
  const { deckId, difficultyId } = run.config.setup ?? {};
  const names = [
    deckId !== STARTING_DECKS[0]!.id && deckId ? DECK_TEXTS[deckId]?.name : null,
    difficultyId !== DIFFICULTIES[0]!.id && difficultyId
      ? DIFFICULTY_TEXTS[difficultyId]?.name
      : null,
  ].filter(Boolean);
  return names.length > 0 ? names.join(' · ') : null;
}

export function RunOverScreen({
  run,
  onNewRun,
  onReplay,
  onHome,
  onEndless,
}: {
  run: RunState;
  onNewRun: () => void;
  onReplay: () => void;
  onHome: () => void;
  /** Offered on a run just won. */
  onEndless: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const canGoOn = run.status === 'won';
  // An endless run always ends lost, but it was won before.
  const won = canGoOn || !!run.endless;
  const setup = setupLabel(run);
  return (
    <Screen style={styles.screen} background="plum">
      <View style={styles.body} testID="run-over">
        <View style={styles.wheel} pointerEvents="none">
          <FerrisWheel lit={won} />
        </View>
        <Chip style={[styles.title, { borderColor: won ? palette.gold : palette.red }]}>
          <Text
            variant="display"
            tone={won ? 'primary' : 'danger'}
            center
            accessibilityRole="header"
          >
            {canGoOn ? es.runOver.won : run.endless ? es.runOver.endlessOver : es.runOver.lost}
          </Text>
        </Chip>
        <Chip style={styles.reached}>
          <Text center>{es.runOver.reached(run.ante)}</Text>
          {setup ? (
            <Text variant="caption" center testID="run-setup">
              {setup}
            </Text>
          ) : null}
        </Chip>
        <View style={styles.gap} />
        <Panel tone="tin" contentStyle={styles.stat}>
          <Text variant="caption">{es.runOver.bestHand}</Text>
          <Chip style={styles.best}>
            <Text variant="scoreXL" tone={won ? 'money' : 'chips'} center>
              {formatNumber(run.bestHandScore)}
            </Text>
          </Chip>
        </Panel>
        <Panel tone={won ? 'cream' : 'paper'} contentStyle={styles.seedBox}>
          <View
            style={styles.seed}
            accessible
            accessibilityLabel={`${es.runOver.seed}: ${run.seed}`}
          >
            <Text variant="caption" tone="muted">
              {es.runOver.seed}
            </Text>
            <Text variant="title" selectable testID="run-seed">
              {run.seed}
            </Text>
          </View>
          <Button
            variant="secondary"
            label={copied ? es.runOver.copied : es.runOver.copySeed}
            onPress={() => {
              void Clipboard.setStringAsync(shareCode(run)).then(() => setCopied(true));
            }}
          />
        </Panel>
      </View>
      <View style={styles.actions}>
        {canGoOn ? (
          <Button testID="go-endless" label={es.runOver.endless} onPress={onEndless} />
        ) : null}
        <Button
          variant={canGoOn ? 'secondary' : 'primary'}
          label={es.runOver.newRun}
          onPress={onNewRun}
        />
        <View style={styles.actionRow}>
          <Button
            variant="secondary"
            label={es.runOver.replaySeed}
            onPress={onReplay}
            style={styles.half}
          />
          <Button variant="ghost" label={es.runOver.home} onPress={onHome} style={styles.half} />
        </View>
      </View>
    </Screen>
  );
}

const WHEEL_SIZE = 240;

const styles = StyleSheet.create({
  screen: { justifyContent: 'space-between' },
  body: { flexShrink: 1, padding: layout.gutter, gap: spacing.md, marginTop: spacing.lg },
  wheel: { position: 'absolute', top: spacing.xxl, left: 0, right: 0, alignItems: 'center' },
  title: { alignSelf: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  reached: { alignSelf: 'center' },
  // The wheel shows through here; on short screens it gives way first.
  gap: { height: WHEEL_SIZE - spacing.xxl * 2, flexShrink: 1 },
  stat: { alignItems: 'center', gap: spacing.xs, padding: spacing.md },
  best: { alignSelf: 'stretch' },
  seedBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  seed: { flex: 1 },
  actions: { padding: layout.gutter, gap: spacing.md },
  actionRow: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
});
