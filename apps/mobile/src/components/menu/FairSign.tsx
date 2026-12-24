import { StyleSheet, View } from 'react-native';
import { FerrisWheel } from '@/components/shared/FerrisWheel';
import { SuitIcon } from '@/components/shared/SuitIcon';
import { colors, outlineWidth, spacing } from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { Text } from '@/ui/primitives';

const WHEEL = 280;

/** The name of the game on a tin sign, with two cards behind it and the fair's wheel at the back. */
export function FairSign({ name }: { name: string }) {
  return (
    <View style={styles.space}>
      <View style={styles.wheel}>
        <FerrisWheel lit width={WHEEL} />
      </View>
      <View>
        <View style={styles.cards}>
          <View style={[styles.card, styles.left]}>
            <SuitIcon suit="s" size={21} />
          </View>
          <View style={[styles.card, styles.right]}>
            <SuitIcon suit="h" size={21} />
          </View>
        </View>
        <Panel tone="tin" contentStyle={styles.sign}>
          <Text variant="display" center accessibilityRole="header" style={styles.name}>
            {name}
          </Text>
        </Panel>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Takes the height the two cards leave; the wheel may go on behind them.
  space: { flexGrow: 1, minHeight: 116, alignItems: 'center', justifyContent: 'center' },
  wheel: {
    position: 'absolute',
    top: '50%',
    marginTop: -WHEEL / 2,
    pointerEvents: 'none',
  },
  cards: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md, marginBottom: -26 },
  card: {
    width: 40,
    height: 56,
    alignItems: 'center',
    paddingTop: spacing.xs,
    backgroundColor: colors.card.face,
    borderWidth: outlineWidth,
    borderColor: colors.card.edge,
  },
  left: { transform: [{ rotate: '-10deg' }] },
  right: { transform: [{ rotate: '10deg' }] },
  sign: { paddingHorizontal: spacing.xxl },
  name: { fontSize: 48, lineHeight: 50 },
});
