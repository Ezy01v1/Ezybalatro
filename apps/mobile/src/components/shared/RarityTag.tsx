import { DEFAULT_CONTENT, type Rarity } from '@naipes/engine';
import { StyleSheet, View } from 'react-native';
import { RARITY_TEXTS } from '@/i18n/es';
import { layout, outlineWidth, palette, radii, spacing, typography } from '@/theme/tokens';
import { Text } from '@/ui/primitives';

/** Accent per rarity. The written label is always shown too: color is never the only cue. */
const RARITY_COLOR: Record<Rarity, string> = {
  common: palette.cream,
  uncommon: palette.green,
  rare: palette.red,
  legendary: palette.gold,
};

export function rarityColor(rarity: Rarity): string {
  return RARITY_COLOR[rarity] ?? palette.cream;
}

/** The rarity of a joker of the default content (undefined for an id it does not know). */
export function rarityOf(jokerId: string): Rarity | undefined {
  return DEFAULT_CONTENT.jokers.find((j) => j.id === jokerId)?.rarity;
}

/** The label of a joker rarity, filled with its color. Decorative: the card reads its own text. */
export function RarityTag({
  rarity,
  label,
  testID,
}: {
  rarity: Rarity;
  /** Replaces the name ("Rareza: Raro"). */
  label?: string;
  testID?: string;
}) {
  return (
    <View testID={testID} style={[styles.tag, { backgroundColor: rarityColor(rarity) }]}>
      <Text
        variant="caption"
        numberOfLines={1}
        maxFontSizeMultiplier={layout.fixedBoxFontScale}
        style={styles.text}
      >
        {label ?? RARITY_TEXTS[rarity]?.name ?? rarity}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    borderRadius: radii.sm,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    paddingHorizontal: spacing.xs,
  },
  text: { ...typography.badge, color: palette.outline },
});
