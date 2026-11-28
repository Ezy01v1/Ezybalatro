import { DEFAULT_CONTENT, type Rarity } from '@naipes/engine';
import { StyleSheet, View } from 'react-native';
import { RARITY_TEXTS } from '@/i18n/es';
import { colors, layout, radii, spacing } from '@/theme/tokens';
import { Text } from '@/ui/primitives';

/** Accent per rarity. The written label is always shown too: color is never the only cue. */
const RARITY_COLOR: Record<Rarity, string> = {
  common: colors.muted,
  uncommon: colors.chips,
  rare: colors.mult,
  legendary: colors.money,
};

export function rarityColor(rarity: Rarity): string {
  return RARITY_COLOR[rarity] ?? colors.muted;
}

/** The rarity of a joker of the default content (undefined for an id it does not know). */
export function rarityOf(jokerId: string): Rarity | undefined {
  return DEFAULT_CONTENT.jokers.find((j) => j.id === jokerId)?.rarity;
}

/** The small label of a joker rarity ("Poco", "Raro", "Leg."). Decorative: the card reads its own text. */
export function RarityTag({ rarity, testID }: { rarity: Rarity; testID?: string }) {
  const color = rarityColor(rarity);
  return (
    <View testID={testID} style={[styles.tag, { borderColor: color }]}>
      <Text
        variant="caption"
        numberOfLines={1}
        maxFontSizeMultiplier={layout.fixedBoxFontScale}
        style={[styles.text, { color }]}
      >
        {RARITY_TEXTS[rarity]?.short ?? rarity}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.bg,
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.xs,
  },
  text: { fontSize: 11, lineHeight: 14, fontWeight: '700' },
});
