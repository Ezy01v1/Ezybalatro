import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { Text } from '@/ui/primitives';

/** One of the two games of the app: a tin plate (roguelike) or a lottery card (table). */
export function ModeCard({
  title,
  hint,
  badge,
  tone,
  children,
}: {
  title: string;
  hint: string;
  /** Shown next to the title, instead of the hint. */
  badge?: ReactNode;
  tone: 'tin' | 'cream';
  children: ReactNode;
}) {
  return (
    <Panel tone={tone} contentStyle={styles.card}>
      <View style={styles.title}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {badge}
      </View>
      {badge ? null : (
        <Text variant="caption" tone="muted">
          {hint}
        </Text>
      )}
      <View style={styles.actions}>{children}</View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.xxs },
  title: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
});
