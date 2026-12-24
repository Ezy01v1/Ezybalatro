import type { PlayerAction } from '@naipes/shared';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { formatNumber } from '@/game/format';
import { es } from '@/i18n/es';
import type { ActionBarModel } from '@/table/viewModel';
import { colors, sizes, spacing } from '@/theme/tokens';
import { Dots } from '@/ui/Dots';
import { Panel } from '@/ui/Panel';
import { Button, Text } from '@/ui/primitives';

const t = es.table;

/** Label of the middle button: "Pasar", "Pagar 40" or "Pagar todo (180)". */
export function middleLabel(middle: Extract<ActionBarModel, { kind: 'turn' }>['middle']): string {
  if (middle.type === 'check') return t.actions.check;
  if (middle.type === 'call') return t.actions.callAmount(formatNumber(middle.amount));
  return t.actions.callAllIn(formatNumber(middle.amount));
}

/**
 * Always at the same spot: buttons change text, not position (design 4b §1). Locked while an
 * action travels to the server.
 */
export function ActionBar({
  model,
  disabled,
  onAct,
  onOpenBet,
  onSitIn,
  pending = false,
}: {
  model: ActionBarModel;
  disabled: boolean;
  /** An action is travelling to the server: a spinner shows if it takes > `PENDING_SPINNER_MS`. */
  pending?: boolean;
  onAct: (action: PlayerAction) => void;
  onOpenBet: () => void;
  onSitIn: () => void;
}) {
  const slow = useSlowPending(pending);
  if (model.kind === 'waiting') {
    return (
      <View style={styles.root} testID="action-bar">
        <Panel tone="night" style={styles.wide} contentStyle={styles.waiting}>
          <Text variant="bodyMedium" numberOfLines={1} style={styles.waitingText}>
            {model.actor ? t.waitingFor(model.actor) : t.waitingGeneric}
          </Text>
          <Dots />
        </Panel>
      </View>
    );
  }
  if (model.kind === 'sitIn') {
    return (
      <View style={styles.root} testID="action-bar">
        <Button label={t.sitIn} onPress={onSitIn} disabled={disabled} style={styles.wide} />
      </View>
    );
  }
  const { middle, right } = model;
  return (
    <View style={styles.root} testID="action-bar">
      <Button
        label={t.actions.fold}
        variant="danger"
        fit
        disabled={disabled}
        onPress={() => onAct({ type: 'fold' })}
        style={styles.button}
      />
      <Button
        label={middleLabel(middle)}
        variant="buy"
        fit
        disabled={disabled}
        onPress={() =>
          onAct(
            middle.type === 'check'
              ? { type: 'check' }
              : middle.type === 'call'
                ? { type: 'call' }
                : { type: 'allIn' },
          )
        }
        // With nothing to raise, its longer label ("Pagar todo (180)") takes the free room.
        style={[styles.button, !right && styles.double]}
      />
      {right ? (
        <Button
          label={right.type === 'bet' ? t.actions.bet : t.actions.raise}
          disabled={disabled}
          onPress={onOpenBet}
          style={styles.button}
        />
      ) : null}
      {slow ? (
        <View style={styles.spinner} pointerEvents="none">
          <ActivityIndicator color={colors.primary} testID="action-pending" />
        </View>
      ) : null}
    </View>
  );
}

export const PENDING_SPINNER_MS = 600;

/** True once `pending` has lasted longer than `PENDING_SPINNER_MS` (quick acks show nothing). */
function useSlowPending(pending: boolean): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const id = setTimeout(() => setSlow(true), PENDING_SPINNER_MS);
    return () => {
      clearTimeout(id);
      setSlow(false);
    };
  }, [pending]);
  return pending && slow;
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: sizes.actionButtonMinHeight + spacing.sm * 2,
    alignItems: 'center',
  },
  spinner: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wide: { flex: 1, minHeight: sizes.actionButtonMinHeight, justifyContent: 'center' },
  waiting: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  waitingText: { flexShrink: 1 },
  button: { flex: 1, minHeight: sizes.actionButtonMinHeight, paddingHorizontal: spacing.xs },
  double: { flex: 2 },
});
