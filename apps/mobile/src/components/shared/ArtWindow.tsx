import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { outlineWidth, palette, shadows, spacing } from '@/theme/tokens';

/** The dark framed window a drawing sits in. `large` is the one at the top of a detail sheet. */
export function ArtWindow({
  children,
  large,
  edge = palette.outline,
}: {
  children: ReactNode;
  large?: boolean;
  /** Frame color (the edition of a joker). */
  edge?: string;
}) {
  return (
    <View style={[styles.window, large && styles.large, { borderColor: edge }]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  window: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
    backgroundColor: palette.night,
    borderWidth: outlineWidth,
  },
  large: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, boxShadow: shadows.hard },
});
