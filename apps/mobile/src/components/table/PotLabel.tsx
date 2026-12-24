import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { PixelArt } from '@/components/shared/pixel-art';
import { formatNumber } from '@/game/format';
import { es } from '@/i18n/es';
import { palette, spacing } from '@/theme/tokens';
import { Chip } from '@/ui/Panel';
import { Text } from '@/ui/primitives';
import { usePulseStyle } from './animations';
import { CHIPS } from './table-drawings';

/** "Bote 320 · Lateral 140", or "Sol gana 320" when a single player took it. */
export function PotLabel({
  pots,
  winner,
}: {
  pots: { main: number; sides: number[] };
  winner: { name: string; amount: number } | null;
}) {
  // Hooks before any early return: the pot pulses when the street's chips join it.
  const pulse = usePulseStyle(pots.main);
  if (!winner && pots.main <= 0 && pots.sides.length === 0) return <View style={styles.empty} />;
  const parts = [
    es.table.pot(formatNumber(pots.main)),
    ...pots.sides.map((n) => es.table.sidePot(formatNumber(n))),
  ];
  return (
    <Animated.View style={pulse}>
      <Chip style={[styles.chip, winner && styles.won]}>
        <PixelArt drawing={CHIPS} width={16} />
        <Text variant="subtitle" tone="money" center testID="pot-label" style={styles.text}>
          {winner ? es.table.wins(winner.name, formatNumber(winner.amount)) : parts.join(' · ')}
        </Text>
      </Chip>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, maxWidth: 260 },
  won: { borderColor: palette.gold },
  text: { flexShrink: 1 },
  empty: { height: 34 },
});
