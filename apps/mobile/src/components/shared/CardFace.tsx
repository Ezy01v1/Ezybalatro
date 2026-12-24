import type { RunCard } from '@naipes/engine';
import { StyleSheet, View } from 'react-native';
import { RANK_LABELS } from '@/i18n/es';
import { colors, layout, outlineWidth, shadows, spacing } from '@/theme/tokens';
import { Text } from '@/ui/primitives';
import { EnhancementBadge } from './EnhancementBadge';
import { SuitIcon } from './SuitIcon';

/**
 * The face of a card that has no id yet (an option in a pack): rank, suit and the enhancement tag.
 * Read from the card's own fields, never from an id.
 */
export function CardFace({ card }: { card: Pick<RunCard, 'rank' | 'suit' | 'enhancement'> }) {
  return (
    <View accessible={false} style={styles.face}>
      <View style={styles.corner}>
        <Text
          variant="cardIndex"
          maxFontSizeMultiplier={layout.fixedBoxFontScale}
          style={{ color: colors.suit[card.suit] }}
        >
          {RANK_LABELS[card.rank]}
        </Text>
        <SuitIcon suit={card.suit} size={14} />
        {card.enhancement ? <EnhancementBadge enhancement={card.enhancement} size="tile" /> : null}
      </View>
      <View style={styles.center}>
        <SuitIcon suit={card.suit} size={42} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  face: {
    width: layout.packCard.width,
    height: layout.packCard.height,
    backgroundColor: colors.card.face,
    borderWidth: outlineWidth,
    borderColor: colors.card.edge,
    boxShadow: shadows.hard,
  },
  corner: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.sm,
    alignItems: 'center',
    gap: spacing.xxs,
  },
  center: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
  },
});
