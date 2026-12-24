import type { Card } from '@naipes/engine';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useEnterStyle, type EnterKind } from './animations';
import { JAGUAR_TABLE } from '@/components/shared/card-back';
import { PixelArt } from '@/components/shared/pixel-art';
import { PlayingCard } from '@/components/shared/PlayingCard';
import { layout, outlineWidth, palette, shadows, sizes, spacing } from '@/theme/tokens';

/** Face-down card: the jaguar at twice its grid (40×60) plus the outline. */
export function CardBack() {
  return (
    <View
      style={styles.back}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <PixelArt drawing={JAGUAR_TABLE} width={sizes.boardCard.w - 2 * outlineWidth} />
    </View>
  );
}

/** A row of cards; `null` slots show the back. PlayingCard is absolute and offset by its lift. */
export function CardRow({
  cards,
  width,
  height,
  gap = spacing.xs,
  enter = null,
  highlight = null,
}: {
  cards: (Card | null)[];
  width: number;
  height: number;
  gap?: number;
  /** How a face-up card appears when it mounts: dealt (staggered) or flipped. */
  enter?: Extract<EnterKind, 'deal' | 'flip'> | null;
  /** At showdown: these cards get the brass edge and the others dim. Null: no highlight. */
  highlight?: ReadonlySet<string> | null;
}) {
  const mark = (card: Card) => ({
    dimmed: highlight !== null && !highlight.has(card.id),
    winning: highlight?.has(card.id) ?? false,
  });
  return (
    <View style={{ width: cards.length * width + (cards.length - 1) * gap, height }}>
      {cards.map((card, i) => (
        <View
          key={card ? card.id : `back-${i}`}
          style={[styles.slot, { left: i * (width + gap), width, height }]}
        >
          {card ? (
            enter ? (
              <EnterCard kind={enter} index={i}>
                <PlayingCard
                  still
                  card={card}
                  width={width}
                  height={height}
                  x={0}
                  {...mark(card)}
                />
              </EnterCard>
            ) : (
              <View style={styles.lift}>
                <PlayingCard
                  still
                  card={card}
                  width={width}
                  height={height}
                  x={0}
                  {...mark(card)}
                />
              </View>
            )
          ) : (
            <CardBack />
          )}
        </View>
      ))}
    </View>
  );
}

function EnterCard({
  kind,
  index,
  children,
}: {
  kind: 'deal' | 'flip';
  index: number;
  children: ReactNode;
}) {
  const style = useEnterStyle(kind, index);
  // The offset stays out of the animated view: rejoining a hand, its cards were drawn without it.
  return (
    <View style={styles.lift}>
      <Animated.View style={style}>{children}</Animated.View>
    </View>
  );
}

/** The 5 board slots in the center of the oval. */
export function Board({
  cards,
  highlight = null,
}: {
  cards: (Card | null)[];
  highlight?: ReadonlySet<string> | null;
}) {
  return (
    <View testID="board">
      <CardRow
        cards={cards}
        width={sizes.boardCard.w}
        height={sizes.boardCard.h}
        enter="flip"
        highlight={highlight}
      />
    </View>
  );
}

/** A rival's shown cards at showdown. */
export function SmallCards({
  cards,
  highlight = null,
}: {
  cards: Card[];
  highlight?: ReadonlySet<string> | null;
}) {
  return <CardRow cards={cards} width={30} height={42} gap={2} highlight={highlight} />;
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', top: 0 },
  lift: { marginTop: -layout.card.lift },
  back: {
    backgroundColor: palette.night,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    boxShadow: shadows.small,
  },
});
