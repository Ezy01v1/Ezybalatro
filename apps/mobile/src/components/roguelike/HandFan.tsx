import type { RunCard } from '@naipes/engine';
import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { es } from '@/i18n/es';
import { layout, spacing } from '@/theme/tokens';
import { PlayingCard } from '@/components/shared/PlayingCard';

export interface HandFanProps {
  cards: readonly RunCard[];
  selected: readonly string[];
  debuffedIds: ReadonlySet<string>;
  /** Faded cards (the tutorial fades the ones it is not asking for). */
  dimmedIds?: ReadonlySet<string>;
  onToggle: (cardId: string) => void;
}

/**
 * Cards overlapping in a gentle arc (moved up and down, never rotated: pixels stay square). With 8
 * cards at 360 px each one shows about 37 px: the corner index, always visible.
 */
export function computeFan(count: number, width: number) {
  const cardWidth = Math.min(
    layout.card.maxWidth,
    Math.max(layout.card.width, Math.floor(width / 5)),
  );
  const cardHeight = Math.round(cardWidth * (layout.card.height / layout.card.width));
  const step = count <= 1 ? 0 : Math.min(cardWidth + 4, (width - cardWidth) / (count - 1));
  const used = cardWidth + step * Math.max(0, count - 1);
  const offset = (width - used) / 2;
  const middle = (count - 1) / 2;
  return {
    cardWidth,
    cardHeight,
    positions: Array.from({ length: count }, (_, i) => ({
      x: offset + i * step,
      y: count <= 1 ? 0 : Math.round(layout.card.arc * ((i - middle) / middle) ** 2),
    })),
  };
}

export function HandFan({ cards, selected, debuffedIds, dimmedIds, onToggle }: HandFanProps) {
  const [width, setWidth] = useState(360 - layout.gutter * 2);
  const fan = computeFan(cards.length, width);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View
      style={[
        styles.fan,
        { height: fan.cardHeight + layout.card.lift + layout.card.arc + spacing.sm },
      ]}
      onLayout={onLayout}
      accessibilityLabel={es.game.handLabel}
    >
      {cards.map((card, i) => (
        <PlayingCard
          // Keyed by card: kept cards slide to their new place, new cards play the deal entrance.
          key={card.id}
          card={card}
          width={fan.cardWidth}
          height={fan.cardHeight}
          x={fan.positions[i]!.x}
          y={fan.positions[i]!.y}
          selected={selected.includes(card.id)}
          debuffed={debuffedIds.has(card.id)}
          dimmed={dimmedIds?.has(card.id) ?? false}
          dealIndex={i}
          onPress={onToggle}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fan: { width: '100%' },
});
