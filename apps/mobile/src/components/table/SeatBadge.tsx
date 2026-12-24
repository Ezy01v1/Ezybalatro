import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { PixelArt } from '@/components/shared/pixel-art';
import { DeckIcon } from '@/components/shared/DeckIcon';
import { formatNumber } from '@/game/format';
import { es } from '@/i18n/es';
import type { SeatModel } from '@/table/viewModel';
import { layout, outlineWidth, palette, shadows, sizes, spacing, table } from '@/theme/tokens';
import { Text } from '@/ui/primitives';
import { useEnterStyle, useTimerStyle } from './animations';
import { SmallCards } from './Board';
import { AVATARS, CHIPS, NO_SIGNAL } from './table-drawings';

/** Screen-reader label for a seat ("Sol, 2.000 fichas, su turno"). */
export function seatA11yLabel(seat: SeatModel): string {
  const t = es.table.seatA11y;
  if (seat.state === 'empty') return t.empty;
  const parts = [t.chips(seat.name ?? '?', formatNumber(seat.stack))];
  if (seat.state === 'turn') parts.push(t.turn);
  else if (seat.state === 'folded') parts.push(t.folded);
  else if (seat.state === 'allIn') parts.push(t.allIn);
  else if (seat.state === 'sittingOut') parts.push(t.sittingOut);
  else if (seat.state === 'winner' && seat.won !== null) parts.push(t.wins(formatNumber(seat.won)));
  if (seat.offline) parts.push(t.disconnected);
  if (seat.isButton) parts.push(t.button);
  return parts.join(', ');
}

/** Where the street bet sits relative to the seat (toward the center of the table). */
export type BetPlacement = 'above' | 'below' | 'left' | 'right';

/** Edge of the plate of whoever acts or wins. */
export const seatEdge = (state: SeatModel['state'], low: boolean | undefined) =>
  state === 'turn'
    ? low
      ? table.timerLow
      : table.timer
    : state === 'winner'
      ? table.winner
      : null;

/** A rival around the table: a plate with avatar, name, stack, state marks; its bet beside it. */
export function SeatBadge({
  seat,
  timer,
  betPlacement = 'below',
  style,
}: {
  seat: SeatModel;
  /** Fraction of the turn left (1 → 0) when it is this seat's turn. */
  timer?: { fraction: number; low: boolean } | null;
  betPlacement?: BetPlacement;
  style?: StyleProp<ViewStyle>;
}) {
  if (seat.state === 'empty') {
    return (
      <View
        style={[styles.empty, style]}
        accessible
        accessibilityLabel={seatA11yLabel(seat)}
        testID={`seat-${seat.seat}`}
      >
        <Text variant="caption" maxFontSizeMultiplier={layout.fixedBoxFontScale}>
          {es.table.emptySeat}
        </Text>
      </View>
    );
  }
  const out = seat.state === 'folded' || seat.state === 'sittingOut';
  const edge = seatEdge(seat.state, timer?.low);
  return (
    <View
      style={[
        styles.root,
        betPlacement === 'above' && styles.colReverse,
        betPlacement === 'left' && styles.rowReverse,
        betPlacement === 'right' && styles.row,
        style,
      ]}
      testID={`seat-${seat.seat}`}
    >
      <View accessible accessibilityLabel={seatA11yLabel(seat)}>
        <View style={[styles.plate, out && styles.plateOut, edge ? { borderColor: edge } : null]}>
          <View style={styles.line}>
            <View style={out && styles.faded}>
              <PixelArt drawing={AVATARS[seat.seat % AVATARS.length]!} width={24} />
            </View>
            <View style={styles.who}>
              <Text
                variant="caption"
                tone={out ? 'muted' : 'fg'}
                numberOfLines={1}
                maxFontSizeMultiplier={layout.fixedBoxFontScale}
                style={styles.tight}
              >
                {seat.name ?? '?'}
              </Text>
              <Text
                variant="caption"
                tone={out ? 'muted' : 'money'}
                numberOfLines={1}
                maxFontSizeMultiplier={layout.fixedBoxFontScale}
                style={styles.tight}
              >
                {formatNumber(seat.stack)}
              </Text>
            </View>
            {seat.state === 'allIn' ? (
              <Tag label={es.table.allInTag} color={palette.red} />
            ) : seat.state === 'sittingOut' ? (
              <Tag label={es.table.sittingOutTag} color={palette.lilac} />
            ) : seat.hidden ? (
              <View style={styles.hidden}>
                <DeckIcon />
                <DeckIcon />
              </View>
            ) : null}
          </View>
          {seat.state === 'turn' && timer ? (
            <TurnTimer fraction={timer.fraction} low={timer.low} />
          ) : null}
        </View>
        {seat.isButton ? (
          <DealerButton style={betPlacement === 'left' ? styles.dealerLeft : styles.dealerRight} />
        ) : null}
        {seat.offline ? <OfflineMark /> : null}
        {seat.cards ? (
          <View style={styles.shown}>
            <SmallCards cards={seat.cards} highlight={seat.bestIds} />
          </View>
        ) : null}
      </View>
      {seat.state === 'winner' && seat.won !== null ? (
        <WinAmount amount={seat.won} />
      ) : (
        <StreetBet amount={seat.streetBet} allIn={seat.state === 'allIn'} />
      )}
    </View>
  );
}

/** Small filled tag: "TODO", "Fuera". */
export function Tag({ label, color }: { label: string; color: string }) {
  return (
    <Text
      variant="badge"
      maxFontSizeMultiplier={1}
      style={[styles.tag, { backgroundColor: color }]}
    >
      {label}
    </Text>
  );
}

/** Crossed-out signal bars over the plate: the player has no connection. */
function OfflineMark() {
  return (
    <View
      style={styles.offline}
      testID="offline-mark"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <PixelArt drawing={NO_SIGNAL} width={14} />
    </View>
  );
}

/** Cream "D" tile of the button seat. */
export function DealerButton({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[styles.dealer, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text variant="tileIndex" tone="primaryFg" maxFontSizeMultiplier={1}>
        D
      </Text>
    </View>
  );
}

/** Chips + number for the current street bet; the chips pop in (with a bounce on all-in). */
export function StreetBet({ amount, allIn = false }: { amount: number; allIn?: boolean }) {
  if (amount <= 0) return null;
  return (
    <View style={styles.bet} testID="street-bet">
      <BetChip allIn={allIn} />
      <Text variant="caption" maxFontSizeMultiplier={layout.fixedBoxFontScale}>
        {formatNumber(amount)}
      </Text>
    </View>
  );
}

function BetChip({ allIn }: { allIn: boolean }) {
  const style = useEnterStyle(allIn ? 'allIn' : 'chips');
  return (
    <Animated.View style={style}>
      <PixelArt drawing={CHIPS} width={16} />
    </Animated.View>
  );
}

/** "+320" flying in from the pot to the winner's seat (`potToWinnerMs`). */
export function WinAmount({ amount }: { amount: number }) {
  const style = useEnterStyle('win');
  return (
    <Animated.View style={[styles.bet, style]}>
      <Text variant="caption" tone="money" maxFontSizeMultiplier={layout.fixedBoxFontScale}>
        {`+${formatNumber(amount)}`}
      </Text>
    </Animated.View>
  );
}

/** Turn timer: drains with scaleX from the left and beats in the last seconds. */
export function TurnTimer({ fraction, low }: { fraction: number; low: boolean }) {
  const style = useTimerStyle(fraction, low);
  return (
    <View style={styles.timerTrack}>
      <Animated.View
        testID="turn-timer"
        style={[styles.timerFill, { backgroundColor: low ? table.timerLow : table.timer }, style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: spacing.xs },
  colReverse: { flexDirection: 'column-reverse' },
  // Beside the plate, level with it even when the cards are shown below.
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  rowReverse: { flexDirection: 'row-reverse', alignItems: 'flex-start' },
  plate: {
    width: sizes.seat.w,
    minHeight: sizes.seat.h,
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.xs,
    backgroundColor: palette.night,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    boxShadow: shadows.hard,
  },
  plateOut: { backgroundColor: palette.plum },
  faded: { opacity: 0.45 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  who: { flex: 1 },
  tight: { lineHeight: 16 },
  hidden: { flexDirection: 'row', gap: 1 },
  shown: { alignItems: 'center', marginTop: -outlineWidth },
  empty: {
    width: 64,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: outlineWidth,
    borderStyle: 'dashed',
    borderColor: palette.lilac,
    backgroundColor: palette.night,
  },
  tag: { color: palette.outline, paddingHorizontal: spacing.xxs },
  timerTrack: {
    height: 6,
    backgroundColor: palette.plumHigh,
    overflow: 'hidden',
  },
  timerFill: { height: 6, width: '100%', transformOrigin: 'left' },
  dealer: {
    position: 'absolute',
    top: sizes.seat.h - 8,
    width: 20,
    height: 20,
    backgroundColor: palette.cream,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  dealerRight: { right: -8 },
  dealerLeft: { left: -8 },
  offline: {
    position: 'absolute',
    left: -4,
    top: -8,
    padding: 2,
    borderWidth: outlineWidth,
    borderColor: palette.red,
    backgroundColor: palette.night,
  },
  // On its own dark tag: the felt behind has too little contrast.
  bet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.xs,
    backgroundColor: palette.night,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
  },
});
