import { StyleSheet, View } from 'react-native';
import { formatNumber } from '@/game/format';
import { es } from '@/i18n/es';
import type { SeatModel } from '@/table/viewModel';
import { layout, palette, sizes, spacing } from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { Text } from '@/ui/primitives';
import { CardRow } from './Board';
import {
  DealerButton,
  seatA11yLabel,
  seatEdge,
  StreetBet,
  Tag,
  TurnTimer,
  WinAmount,
} from './SeatBadge';

/** Your zone: 2 big cards and, beside them, name, stack, street bet and your turn timer. */
export function HeroSeat({
  hero,
  timer,
}: {
  hero: SeatModel;
  timer: { fraction: number; low: boolean } | null;
}) {
  const dim = hero.state === 'folded' ? 0.45 : hero.state === 'sittingOut' ? 0.6 : 1;
  return (
    <View style={styles.root} testID="hero-seat">
      <View style={[styles.cards, { opacity: dim }]}>
        {hero.cards ? (
          <CardRow
            cards={hero.cards}
            width={sizes.heroCard.w}
            height={sizes.heroCard.h}
            gap={spacing.sm}
            enter="deal"
            highlight={hero.bestIds}
          />
        ) : null}
      </View>
      <View style={styles.side}>
        <View style={styles.marks}>
          {hero.isButton ? <DealerButton style={styles.dealer} /> : null}
          {hero.state === 'allIn' ? <Tag label={es.table.allInTag} color={palette.red} /> : null}
          {hero.state === 'winner' && hero.won !== null ? (
            <WinAmount amount={hero.won} />
          ) : (
            <StreetBet amount={hero.streetBet} allIn={hero.state === 'allIn'} />
          )}
        </View>
        <Panel
          tone="night"
          edge={seatEdge(hero.state, timer?.low) ?? undefined}
          contentStyle={styles.plate}
          accessible
          accessibilityLabel={seatA11yLabel({ ...hero, name: hero.name ?? es.table.you })}
        >
          <View style={styles.line}>
            <Text variant="bodyMedium" numberOfLines={1} style={styles.name}>
              {hero.name ?? es.table.you}
            </Text>
            <Text variant="numeric" tone="money" maxFontSizeMultiplier={layout.fixedBoxFontScale}>
              {formatNumber(hero.stack)}
            </Text>
          </View>
          {hero.state === 'turn' && timer ? (
            <TurnTimer fraction={timer.fraction} low={timer.low} />
          ) : null}
        </Panel>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
  },
  // Keeps its place between hands, so the table does not jump.
  cards: { width: 2 * sizes.heroCard.w + spacing.sm, height: sizes.heroCard.h },
  side: { flex: 1, gap: spacing.xs },
  marks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.xs,
    minHeight: 24,
  },
  dealer: { position: 'relative', top: 0 },
  plate: { padding: spacing.sm, gap: spacing.xs },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { flex: 1 },
});
