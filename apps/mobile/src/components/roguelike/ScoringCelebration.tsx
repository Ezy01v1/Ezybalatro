import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn, useReducedMotion } from 'react-native-reanimated';
import { formatMult, formatNumber } from '@/game/format';
import type { Playback } from '@/game/playback';
import { es } from '@/i18n/es';
import { motion, outlineWidth, palette, spacing } from '@/theme/tokens';
import { Text } from '@/ui/primitives';

export function MultiplierChain({ values }: { values: readonly number[] }) {
  const reduced = useReducedMotion();
  if (values.length < 2) return null;
  const chain = values
    .slice(-4)
    .map((value) => `×${formatMult(value)}`)
    .join(' → ');
  return (
    <View style={styles.chain} pointerEvents="none" testID="multiplier-chain">
      <Animated.View
        key={values.length}
        entering={(reduced ? FadeIn : ZoomIn).duration(motion.duration.fast)}
      >
        <Text variant="caption" center style={styles.chainLabel}>
          {es.game.multiplierChain}
        </Text>
        <Text variant="subtitle" center style={styles.chainValue} numberOfLines={1}>
          {chain}
        </Text>
      </Animated.View>
    </View>
  );
}

export function RecordStamp({
  record,
  score,
}: {
  record: NonNullable<Playback['record']>;
  score: number;
}) {
  const reduced = useReducedMotion();
  return (
    <Animated.View
      entering={(reduced ? FadeIn : ZoomIn).duration(
        reduced ? motion.duration.fast : motion.duration.base,
      )}
      style={[styles.stamp, record === 'billion' && styles.milestone]}
      pointerEvents="none"
      testID="record-stamp"
    >
      <Text variant="caption" center style={styles.stampText}>
        {record === 'billion' ? es.game.billionRecord : es.game.newRecord}
      </Text>
      <Text variant="subtitle" center style={styles.stampText}>
        {formatNumber(score)}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chain: {
    alignSelf: 'center',
    borderColor: palette.lilac,
    borderWidth: outlineWidth,
    backgroundColor: palette.plum,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    maxWidth: '100%',
  },
  chainLabel: { color: palette.lilac },
  chainValue: { color: palette.cream },
  stamp: {
    alignSelf: 'center',
    backgroundColor: palette.gold,
    borderColor: palette.outline,
    borderWidth: outlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
  },
  milestone: { backgroundColor: palette.turquoise },
  stampText: { color: palette.outline },
});
