import { StyleSheet, View } from 'react-native';
import { formatMoney } from '@/game/format';
import type { RoundSummary } from '@/game/store';
import { CONSUMABLE_TEXTS, es } from '@/i18n/es';
import { outlineWidth, palette, spacing } from '@/theme/tokens';
import { Chip } from '@/ui/Panel';
import { Button, Text } from '@/ui/primitives';
import { Sheet } from '@/components/shared/Sheet';
import { RecordStamp } from './ScoringCelebration';

function Line({ label, amount, strong }: { label: string; amount: number; strong?: boolean }) {
  return (
    <View style={[styles.line, strong && styles.total]} accessible>
      <Text variant={strong ? 'title' : 'body'} style={styles.label}>
        {label}
      </Text>
      {strong ? (
        <Chip>
          <Text variant="scoreXL" tone="money">
            {formatMoney(amount)}
          </Text>
        </Chip>
      ) : (
        <Text variant="subtitle">{formatMoney(amount)}</Text>
      )}
    </View>
  );
}

export function RoundWonSheet({
  summary,
  onContinue,
}: {
  summary: RoundSummary | null;
  onContinue: () => void;
}) {
  return (
    <Sheet visible={!!summary} title={es.roundWon.title} testID="round-won" nativeGestures>
      {summary ? (
        <>
          {summary.record && summary.handScore !== undefined ? (
            <RecordStamp record={summary.record} score={summary.handScore} />
          ) : null}
          <Line label={es.roundWon.reward} amount={summary.blindReward} />
          {summary.handsLeftBonus > 0 ? (
            <Line
              label={es.roundWon.handsLeft(summary.handsLeft)}
              amount={summary.handsLeftBonus}
            />
          ) : null}
          {summary.interest > 0 ? (
            <Line label={es.roundWon.interest} amount={summary.interest} />
          ) : null}
          {summary.jokerMoney > 0 ? (
            <Line label={es.roundWon.jokers} amount={summary.jokerMoney} />
          ) : null}
          {summary.studies.length > 0 ? (
            <Text variant="caption" center testID="round-studies">
              {es.roundWon.studies(
                summary.studies.map((id) => CONSUMABLE_TEXTS[id]?.name ?? id).join(', '),
              )}
            </Text>
          ) : null}
          <Line label={es.roundWon.total} amount={summary.total} strong />
          <Button
            nativeGesture
            testID="to-shop-button"
            label={es.roundWon.toShop}
            onPress={onContinue}
          />
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { flex: 1 },
  total: {
    borderTopWidth: outlineWidth,
    borderTopColor: palette.outline,
    paddingTop: spacing.md,
  },
});
