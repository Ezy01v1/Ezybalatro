import { StyleSheet, View } from 'react-native';
import { ENHANCEMENT_TEXTS } from '@/i18n/es';
import { colors, outlineWidth, radii, spacing, typography } from '@/theme/tokens';
import { Text } from '@/ui/primitives';

export interface EnhancementBadgeProps {
  /** Engine enhancement id. Unknown ids paint nothing. */
  enhancement: string;
  /** `card` sits under the corner index, the part a fan leaves visible; `tile` flows inside a deck-viewer tile. */
  size?: 'card' | 'tile';
  /** On a card, leaves room for the cross of a debuffed one. */
  lowered?: boolean;
  testID?: string;
}

/**
 * Three-letter tag. The shape says when it acts, so it reads without color:
 * filled = when the card scores, outlined = while the card stays in the hand.
 */
export function EnhancementBadge({
  enhancement,
  size = 'card',
  lowered,
  testID,
}: EnhancementBadgeProps) {
  const text = ENHANCEMENT_TEXTS[enhancement];
  if (!text) return null;
  const filled = text.timing === 'scored';
  return (
    <View
      testID={testID}
      pointerEvents="none"
      style={[
        styles.badge,
        size === 'card' && styles.onCard,
        lowered && styles.lowered,
        filled ? styles.filled : styles.outlined,
      ]}
    >
      <Text
        style={[typography.badge, { color: filled ? colors.primaryFg : colors.card.ink }]}
        maxFontSizeMultiplier={1}
      >
        {text.short}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    height: spacing.lg,
    paddingHorizontal: spacing.xxs,
    borderRadius: radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  onCard: { position: 'absolute', left: spacing.xxs, top: 42 },
  lowered: { top: 58 },
  filled: { backgroundColor: colors.primary },
  outlined: {
    backgroundColor: 'transparent',
    borderWidth: outlineWidth,
    borderColor: colors.card.ink,
  },
});
