import type { RunState } from '@naipes/engine';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatNumber } from '@/game/format';
import { es } from '@/i18n/es';
import { layout, palette, spacing } from '@/theme/tokens';
import { FerrisWheel } from '@/components/shared/FerrisWheel';
import { Chip, Panel } from '@/ui/Panel';
import { Button, Screen, Text } from '@/ui/primitives';

export function RunOverScreen({
  run,
  onNewRun,
  onReplay,
  onHome,
}: {
  run: RunState;
  onNewRun: () => void;
  onReplay: () => void;
  onHome: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const won = run.status === 'won';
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
            {won ? es.runOver.won : es.runOver.lost}
          </Text>
        </Chip>
        <Chip style={styles.reached}>
          <Text center>{es.runOver.reached(run.ante)}</Text>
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
              void Clipboard.setStringAsync(run.seed).then(() => setCopied(true));
            }}
          />
        </Panel>
      </View>
      <View style={styles.actions}>
        <Button label={es.runOver.newRun} onPress={onNewRun} />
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
