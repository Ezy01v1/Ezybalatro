import { StyleSheet, View } from 'react-native';
import { EDITION_TEXTS, es } from '@/i18n/es';
import { colors, layout, outlineWidth, palette, radii, spacing, typography } from '@/theme/tokens';
import { Text } from '@/ui/primitives';

/** Accent per edition. The written label is always shown too: color is never the only cue. */
const EDITION_COLOR: Record<string, string> = {
  foil: colors.chips,
  holo: palette.blue,
  poly: palette.lilac,
  ample: palette.red,
};

export function editionColor(edition: string): string {
  return EDITION_COLOR[edition] ?? colors.primary;
}

/** The small label of a joker edition ("Lám.", "Aura"…). Decorative: the joker reads its name aloud. */
export function EditionTag({ edition, testID }: { edition: string; testID?: string }) {
  const text = EDITION_TEXTS[edition];
  return (
    <View testID={testID} style={[styles.tag, { borderColor: editionColor(edition) }]}>
      <Text
        variant="caption"
        numberOfLines={1}
        maxFontSizeMultiplier={layout.fixedBoxFontScale}
        style={[styles.text, { color: editionColor(edition) }]}
      >
        {text?.short ?? edition}
      </Text>
    </View>
  );
}

/** "Edición Lámina: +50 fichas cada mano." */
export const editionDetail = (edition: string) =>
  es.editions.detail(
    EDITION_TEXTS[edition]?.name ?? edition,
    EDITION_TEXTS[edition]?.description ?? '',
  );

/** What an edition does, on its own dark strip (readable over paper). */
export function EditionStrip({ edition, testID }: { edition: string; testID?: string }) {
  return (
    <Text
      testID={testID}
      variant="caption"
      center
      style={[styles.strip, { color: editionColor(edition) }]}
    >
      {editionDetail(edition)}
    </Text>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.bg,
    borderRadius: radii.sm,
    borderWidth: outlineWidth,
    paddingHorizontal: spacing.xs,
  },
  text: typography.badge,
  strip: { backgroundColor: palette.night, padding: spacing.xs },
});
