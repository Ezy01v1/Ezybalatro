import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useEnterStyle, useTimerStyle } from './animations';
import { formatNumber } from '@/game/format';
import { es } from '@/i18n/es';
import type { SeatModel } from '@/table/viewModel';
import { colors, radii, sizes, spacing, table } from '@/theme/tokens';
import { Text } from '@/ui/primitives';
import { SmallCards } from './Board';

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

/** Where the street bet sits relative to the seat (toward the center of the oval). */
export type BetPlacement = 'above' | 'below' | 'left' | 'right';

/** A rival around the oval: avatar (initial), name, stack, state marks and street bet. */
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
        style={[styles.root, style]}
        accessible
        accessibilityLabel={seatA11yLabel(seat)}
        testID={`seat-${seat.seat}`}
      >
        <View style={[styles.avatar, styles.emptyAvatar]}>
          <Text variant="caption" tone="muted" maxFontSizeMultiplier={1.2}>
            {es.table.emptySeat}
          </Text>
        </View>
      </View>
    );
  }
  const dim = seat.state === 'folded' ? 0.4 : seat.state === 'sittingOut' ? 0.6 : 1;
  const ringColor =
    seat.state === 'turn'
      ? timer?.low
        ? table.timerLow
        : table.timer
      : seat.state === 'winner'
        ? table.winner
        : 'transparent';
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
      <View
        style={[styles.body, { opacity: dim }]}
        accessible
        accessibilityLabel={seatA11yLabel(seat)}
      >
        <View style={[styles.avatarRing, { borderColor: ringColor }]}>
          <View style={styles.avatar}>
            <Text variant="subtitle">{(seat.name ?? '?').slice(0, 1).toUpperCase()}</Text>
          </View>
          {seat.state === 'turn' && timer ? (
            <View style={styles.timerTrack}>
              <TimerFill fraction={timer.fraction} low={timer.low} color={ringColor} />
            </View>
          ) : null}
          {seat.isButton ? <DealerButton /> : null}
          {seat.offline ? <OfflineMark /> : null}
        </View>
        <Text variant="caption" numberOfLines={1} style={styles.name}>
          {seat.name ?? '?'}
        </Text>
        <Text variant="caption" tone="money" style={styles.numeric}>
          {formatNumber(seat.stack)}
        </Text>
        {seat.state === 'allIn' ? (
          <Text variant="caption" tone="primary">
            {es.table.allInTag}
          </Text>
        ) : null}
        {seat.state === 'sittingOut' ? (
          <Text variant="caption" tone="muted">
            {es.table.sittingOutTag}
          </Text>
        ) : null}
        {seat.state === 'winner' && seat.won !== null ? <WinAmount amount={seat.won} /> : null}
        {seat.cards ? <SmallCards cards={seat.cards} highlight={seat.bestIds} /> : null}
      </View>
      <StreetBet amount={seat.streetBet} allIn={seat.state === 'allIn'} />
    </View>
  );
}

/** Crossed-out signal bars over the avatar: the player has no connection. */
function OfflineMark() {
  return (
    <View
      style={styles.offline}
      testID="offline-mark"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={14} height={14} viewBox="0 0 14 14">
        <Path
          d="M3 11V9M7 11V6M11 11V3"
          stroke={colors.muted}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Path d="M1.5 2l11 10.5" stroke={colors.danger} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/** Ivory "D" chip next to the button seat. */
export function DealerButton() {
  return (
    <View style={styles.dealer} accessibilityElementsHidden importantForAccessibility="no">
      <Text variant="caption" tone="primaryFg" maxFontSizeMultiplier={1}>
        D
      </Text>
    </View>
  );
}

/** Chip stack + number for the current street bet; the chips pop in (with a bounce on all-in). */
export function StreetBet({ amount, allIn = false }: { amount: number; allIn?: boolean }) {
  if (amount <= 0) return null;
  return (
    <View style={styles.bet} testID="street-bet">
      <BetChip allIn={allIn} />
      <Text variant="caption" tone="chips" style={styles.numeric}>
        {formatNumber(amount)}
      </Text>
    </View>
  );
}

function BetChip({ allIn }: { allIn: boolean }) {
  const style = useEnterStyle(allIn ? 'allIn' : 'chips');
  return <Animated.View style={[styles.chip, style]} />;
}

/** "+320" flying in from the pot to the winner's seat (`potToWinnerMs`). */
export function WinAmount({ amount }: { amount: number }) {
  const style = useEnterStyle('win');
  return (
    <Animated.View style={style}>
      <Text variant="caption" tone="money">{`+${formatNumber(amount)}`}</Text>
    </Animated.View>
  );
}

/** Turn timer fill: drains with scaleX from the left and beats in the last seconds. */
export function TimerFill({
  fraction,
  low,
  color,
}: {
  fraction: number;
  low: boolean;
  color: string;
}) {
  const style = useTimerStyle(fraction, low);
  return (
    <Animated.View
      testID="turn-timer"
      style={[styles.timerFill, { backgroundColor: color }, style]}
    />
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: spacing.xs },
  colReverse: { flexDirection: 'column-reverse' },
  row: { flexDirection: 'row' },
  rowReverse: { flexDirection: 'row-reverse' },
  body: { alignItems: 'center', width: 76 },
  avatarRing: { borderWidth: 2, borderRadius: radii.pill, padding: 2 },
  avatar: {
    width: sizes.seatAvatar,
    height: sizes.seatAvatar,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyAvatar: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: table.seatEmpty,
  },
  timerTrack: {
    position: 'absolute',
    left: 4,
    right: 4,
    bottom: -6,
    height: 3,
    backgroundColor: colors.border,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  timerFill: { height: 3, width: '100%', transformOrigin: 'left' },
  dealer: {
    position: 'absolute',
    right: -6,
    top: -4,
    width: 18,
    height: 18,
    borderRadius: radii.pill,
    backgroundColor: colors.card.face,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offline: {
    position: 'absolute',
    left: -6,
    top: -4,
    width: 20,
    height: 20,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { maxWidth: 76 },
  numeric: { fontVariant: ['tabular-nums'] },
  bet: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  chip: { width: 10, height: 10, borderRadius: radii.pill, backgroundColor: colors.chips },
});
