import { handBase, isSecretHand, RUN_HANDS, type RunState } from '@naipes/engine';
import { StyleSheet, View } from 'react-native';
import { formatNumber } from '@/game/format';
import { useGame } from '@/game/store';
import { es, HAND_NAMES } from '@/i18n/es';
import { outlineWidth, palette, spacing } from '@/theme/tokens';
import { Button, Text } from '@/ui/primitives';
import { useArmed } from '@/ui/useArmed';
import { Sheet } from '@/components/shared/Sheet';

/** Hand type → level, chips and mult (values from the engine), plus "abandon run". */
export function HandLevelsSheet({
  visible,
  run,
  onClose,
}: {
  visible: boolean;
  run: RunState;
  onClose: () => void;
}) {
  const abandon = useGame((s) => s.abandon);
  const [armed, setArmed] = useArmed();
  return (
    <Sheet visible={visible} title={es.game.handLevels} onClose={onClose}>
      <View style={styles.list}>
        {/* A secret hand stays out of the list until it is played. */}
        {RUN_HANDS.filter((h) => !isSecretHand(h) || run.handPlays[h] > 0)
          .reverse()
          .map((hand) => {
            const level = run.handLevels[hand];
            const base = handBase(hand, level);
            return (
              <View key={hand} style={[styles.row, level > 1 && styles.raised]} accessible>
                <Text numberOfLines={1} style={styles.name}>
                  {HAND_NAMES[hand]}
                </Text>
                <Text variant="caption" tone="muted">
                  {es.game.levelShort(level)}
                </Text>
                <View style={[styles.num, styles.chips]}>
                  <Text variant="subtitle">{formatNumber(base.chips)}</Text>
                </View>
                <Text variant="caption">×</Text>
                <View style={[styles.num, styles.mult]}>
                  <Text variant="subtitle">{formatNumber(base.mult)}</Text>
                </View>
              </View>
            );
          })}
      </View>
      <Button label={es.game.close} onPress={onClose} />
      <Button
        variant="danger"
        label={armed ? es.game.abandonConfirm : es.game.abandon}
        onPress={() => {
          if (!armed) return setArmed(true);
          abandon();
          onClose();
        }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    backgroundColor: palette.paper,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
  },
  // A hand above level 1 stands out.
  raised: { backgroundColor: palette.cream, borderColor: palette.goldDark },
  name: { flex: 1 },
  num: {
    alignItems: 'center',
    minWidth: 40,
    paddingHorizontal: spacing.xs,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
  },
  chips: { backgroundColor: palette.turquoise },
  mult: { backgroundColor: palette.red },
});
