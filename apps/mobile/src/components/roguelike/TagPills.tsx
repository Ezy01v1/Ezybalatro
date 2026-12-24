import { StyleSheet, View } from 'react-native';
import { es, TAG_TEXTS } from '@/i18n/es';
import { colors, outlineWidth, radii, spacing } from '@/theme/tokens';
import { Text } from '@/ui/primitives';

/** Tags won that still wait for their shop or boss. Renders nothing when there are none. */
export function TagPills({ tagIds }: { tagIds: readonly string[] }) {
  if (tagIds.length === 0) return null;
  return (
    <View testID="tags-pending" style={styles.wrap}>
      <Text variant="caption" tone="muted" accessibilityRole="header">
        {es.blindSelect.pending}
      </Text>
      {tagIds.map((id, i) => {
        const text = TAG_TEXTS[id] ?? { name: id, description: '' };
        return (
          <View key={`${id}-${i}`} testID={`tag-${id}`} accessible style={styles.tag}>
            <Text variant="caption" tone="primary" style={styles.name}>
              {text.name}
            </Text>
            <Text variant="caption" tone="muted" style={styles.description}>
              {text.description}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  tag: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: outlineWidth,
    borderColor: colors.border,
  },
  name: {},
  description: { flex: 1 },
});
