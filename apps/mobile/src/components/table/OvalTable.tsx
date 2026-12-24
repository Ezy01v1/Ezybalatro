import { StyleSheet, View, type ViewStyle } from 'react-native';
import type { TableModel } from '@/table/viewModel';
import { outlineWidth, palette, spacing, table } from '@/theme/tokens';
import { Text } from '@/ui/primitives';
import { Board } from './Board';
import { PotLabel } from './PotLabel';
import { SeatBadge, type BetPlacement } from './SeatBadge';

type Spot = 'bottom' | 'lowerLeft' | 'upperLeft' | 'top' | 'upperRight' | 'lowerRight';

const SPOTS: Record<Spot, { style: ViewStyle; bet: BetPlacement }> = {
  bottom: { style: { bottom: 0, left: 0, right: 0, alignItems: 'center' }, bet: 'above' },
  lowerLeft: { style: { bottom: '4%', left: 0 }, bet: 'right' },
  upperLeft: { style: { top: '14%', left: 0 }, bet: 'right' },
  top: { style: { top: 0, left: 0, right: 0, alignItems: 'center' }, bet: 'below' },
  upperRight: { style: { top: '14%', right: 0 }, bet: 'left' },
  lowerRight: { style: { bottom: '4%', right: 0 }, bet: 'left' },
};

/** Fixed spots by rival count, clockwise from the lower left (the order `toTableModel` gives). */
const LAYOUTS: Record<number, Spot[]> = {
  1: ['top'],
  2: ['upperLeft', 'upperRight'],
  3: ['upperLeft', 'top', 'upperRight'],
  4: ['lowerLeft', 'upperLeft', 'upperRight', 'lowerRight'],
  5: ['lowerLeft', 'upperLeft', 'top', 'upperRight', 'lowerRight'],
};

function spotsFor(count: number, spectating: boolean): Spot[] {
  // A spectator sees every seat starting at seat 0: that one takes your place at the bottom.
  if (spectating) return count > 0 ? ['bottom', ...(LAYOUTS[count - 1] ?? [])] : [];
  return LAYOUTS[count] ?? [];
}

/** An "oval" in pixels: three crossed boxes make the stepped corners; each layer goes further in. */
const STEPS = [
  { x: 0, y: 48 },
  { x: 12, y: 24 },
  { x: 36, y: 0 },
] as const;
const LAYERS = [
  { color: palette.outline, inset: 0 },
  { color: table.feltEdge, inset: 3 },
  { color: palette.outline, inset: 13 },
  { color: table.felt, inset: 16 },
] as const;

function Felt() {
  return (
    <View style={styles.felt}>
      {LAYERS.map(({ color, inset }) =>
        STEPS.map(({ x, y }) => (
          <View
            key={`${inset}-${x}`}
            style={[
              styles.layer,
              {
                backgroundColor: color,
                left: x + inset,
                right: x + inset,
                top: y + inset,
                bottom: y + inset,
              },
            ]}
          />
        )),
      )}
      <View style={styles.trim} />
    </View>
  );
}

/** The table: rivals at fixed spots, board, pot and hand name in the center. */
export function OvalTable({ model }: { model: TableModel }) {
  const spots = spotsFor(model.seats.length, model.hero === null);
  return (
    <View style={styles.root} testID="oval-table">
      <Felt />
      <View style={styles.center}>
        <PotLabel pots={model.pots} winner={soleWinner(model)} />
        <Board cards={model.board} highlight={model.winningIds} />
        <View style={styles.label}>
          {model.handLabel ? (
            <Text variant="bodyMedium" center testID="hand-label" style={styles.hand}>
              {model.handLabel}
            </Text>
          ) : null}
        </View>
      </View>
      {model.seats.map((seat, i) => {
        const spot = SPOTS[spots[i] ?? 'top'];
        return (
          <View key={seat.seat} style={[styles.spot, spot.style]}>
            <SeatBadge
              seat={seat}
              betPlacement={spot.bet}
              timer={model.timer?.seat === seat.seat ? model.timer : null}
            />
          </View>
        );
      })}
    </View>
  );
}

/** The only winner of the hand, if there is just one. */
function soleWinner(model: TableModel): { name: string; amount: number } | null {
  const all = [...model.seats, ...(model.hero ? [model.hero] : [])];
  const winners = all.filter((s) => s.state === 'winner' && s.won !== null);
  const w = winners.length === 1 ? winners[0] : undefined;
  return w && w.name ? { name: w.name, amount: w.won ?? 0 } : null;
}

const styles = StyleSheet.create({
  root: { flex: 1, marginHorizontal: spacing.md, minHeight: 320 },
  felt: { position: 'absolute', top: 16, bottom: 16, left: 4, right: 4 },
  layer: { position: 'absolute' },
  trim: {
    position: 'absolute',
    top: 28,
    bottom: 28,
    left: 56,
    right: 56,
    borderWidth: outlineWidth,
    borderColor: palette.turquoise,
  },
  center: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  // Same height with and without a name: the board stays put.
  label: { minHeight: 28, justifyContent: 'center' },
  hand: {
    color: palette.outline,
    backgroundColor: palette.turquoise,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    paddingHorizontal: spacing.sm,
  },
  spot: { position: 'absolute' },
});
