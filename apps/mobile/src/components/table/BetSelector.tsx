import type { PlayerAction } from '@naipes/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { formatNumber } from '@/game/format';
import { es } from '@/i18n/es';
import type { QuickKey } from '@/table/viewModel';
import { outlineWidth, palette, shadows, sizes, spacing, touchTarget } from '@/theme/tokens';
import { Chip, Panel } from '@/ui/Panel';
import { Button, Text } from '@/ui/primitives';
import { useArmed } from '@/ui/useArmed';

const t = es.table;
const THUMB = 16;
const QUICK_LABELS: Record<QuickKey, string> = {
  min: t.quick.min,
  half: t.quick.halfPot,
  pot: t.quick.pot,
  all: t.quick.allIn,
};

export interface BetRange {
  type: 'bet' | 'raise';
  min: number;
  max: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Amount picker above the action bar. Every amount stays inside the server's range (`min`..`max`);
 * "Todo" needs a second tap.
 */
export function BetSelector({
  range,
  quick,
  step,
  disabled,
  onConfirm,
  onCancel,
}: {
  range: BetRange;
  quick: { key: QuickKey; amount: number; valid: boolean }[];
  /** The big blind. */
  step: number;
  disabled: boolean;
  onConfirm: (action: PlayerAction) => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState(range.min);
  const [allInArmed, setAllInArmed] = useArmed();
  const [trackWidth, setTrackWidth] = useState(0);
  const set = (n: number) => {
    setAllInArmed(null);
    setAmount(clamp(Math.round(n), range.min, range.max));
  };
  const fromTouch = (e: GestureResponderEvent) => {
    if (trackWidth <= 0) return;
    const f = clamp(e.nativeEvent.locationX / trackWidth, 0, 1);
    set(range.min + f * (range.max - range.min));
  };
  const confirm = () =>
    onConfirm(range.type === 'bet' ? { type: 'bet', amount } : { type: 'raise', to: amount });
  const fraction = range.max > range.min ? (amount - range.min) / (range.max - range.min) : 1;

  return (
    <Panel tone="tin" style={styles.root} contentStyle={styles.body} testID="bet-selector">
      <View style={styles.amount}>
        <Chip style={styles.amountChip}>
          <Text variant="scoreXL" tone="money" center testID="bet-amount">
            {formatNumber(amount)}
          </Text>
        </Chip>
      </View>
      <View style={styles.quickRow}>
        {quick.map((q) => {
          const armed = q.key === 'all' && allInArmed;
          return (
            <Pressable
              key={q.key}
              accessibilityRole="button"
              accessibilityLabel={QUICK_LABELS[q.key]}
              accessibilityState={{ disabled: !q.valid || disabled }}
              disabled={!q.valid || disabled}
              onPress={() => {
                if (q.key !== 'all') return set(q.amount);
                if (allInArmed) return onConfirm({ type: 'allIn' });
                setAmount(range.max);
                setAllInArmed(true);
              }}
              style={[styles.quick, armed && styles.quickArmed, !q.valid && styles.off]}
            >
              <Text variant="bodyMedium" tone="primaryFg" numberOfLines={1}>
                {QUICK_LABELS[q.key]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {allInArmed ? (
        <Text variant="caption" center accessibilityLiveRegion="polite">
          {t.allInConfirm}
        </Text>
      ) : null}
      <View style={styles.sliderRow}>
        <Button
          variant="secondary"
          glyph
          label="−"
          accessibilityLabel={t.decrease}
          disabled={disabled || amount <= range.min}
          onPress={() => set(amount - step)}
          style={styles.step}
        />
        <View
          style={styles.track}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => !disabled}
          onMoveShouldSetResponder={() => !disabled}
          onResponderGrant={fromTouch}
          onResponderMove={fromTouch}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t.amountA11y}
          accessibilityValue={{ min: range.min, max: range.max, now: amount }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) =>
            set(e.nativeEvent.actionName === 'increment' ? amount + step : amount - step)
          }
          testID="bet-slider"
        >
          <View style={styles.rail}>
            <View style={[styles.fill, { width: `${Math.round(fraction * 100)}%` }]} />
          </View>
          <View
            style={[styles.thumb, { left: Math.round(fraction * Math.max(0, trackWidth - THUMB)) }]}
          />
        </View>
        <Button
          variant="secondary"
          glyph
          label="+"
          accessibilityLabel={t.increase}
          disabled={disabled || amount >= range.max}
          onPress={() => set(amount + step)}
          style={styles.step}
        />
      </View>
      <View style={styles.buttons}>
        <Button label={t.cancel} variant="secondary" onPress={onCancel} style={styles.cancel} />
        <Button
          label={
            range.type === 'bet'
              ? t.actions.betAmount(formatNumber(amount))
              : t.actions.raiseTo(formatNumber(amount))
          }
          fit
          disabled={disabled}
          onPress={confirm}
          style={styles.confirm}
        />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  root: { marginHorizontal: spacing.xs, marginBottom: spacing.sm },
  body: { padding: spacing.md, gap: spacing.sm },
  amount: { alignItems: 'center' },
  amountChip: { minWidth: 140, paddingVertical: 0 },
  quickRow: { flexDirection: 'row', gap: spacing.sm },
  quick: {
    flex: 1,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.cream,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    boxShadow: shadows.hard,
  },
  quickArmed: { backgroundColor: palette.gold },
  off: { opacity: 0.5, boxShadow: 'none' },
  sliderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  step: { width: touchTarget, paddingHorizontal: 0 },
  track: { flex: 1, height: touchTarget, justifyContent: 'center' },
  rail: {
    height: 20,
    backgroundColor: palette.night,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    pointerEvents: 'none',
  },
  fill: { flex: 1, backgroundColor: palette.turquoise },
  // Drawn only: the whole track takes the finger, so the position is measured on it.
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: 32,
    backgroundColor: palette.cream,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    pointerEvents: 'none',
  },
  buttons: { flexDirection: 'row', gap: spacing.sm },
  cancel: { flex: 1, minHeight: sizes.actionButtonMinHeight },
  confirm: { flex: 1.4, minHeight: sizes.actionButtonMinHeight, paddingHorizontal: spacing.xs },
});
