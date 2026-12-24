import { HAND_CATEGORIES, handBase } from '@naipes/engine';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { formatNumber } from '@/game/format';
import { es, HAND_EXAMPLES, HAND_NAMES, HELP_SECTIONS } from '@/i18n/es';
import { colors, layout, radii, spacing } from '@/theme/tokens';
import { Button, DecoRule, Screen, Text } from '@/ui/primitives';

/** What each hand is worth at level 1. The numbers come from the engine. */
function HandTable() {
  return (
    <View style={styles.table}>
      {[...HAND_CATEGORIES].reverse().map((hand) => {
        const { chips, mult } = handBase(hand, 1);
        return (
          <View
            key={hand}
            style={styles.hand}
            accessible
            accessibilityLabel={es.game.previewA11y(
              HAND_NAMES[hand],
              formatNumber(chips),
              formatNumber(mult),
            )}
          >
            <View style={styles.handText}>
              <Text variant="bodyMedium">{HAND_NAMES[hand]}</Text>
              <Text variant="caption" tone="muted">
                {HAND_EXAMPLES[hand]}
              </Text>
            </View>
            <Text variant="bodyMedium" tone="chips">
              {formatNumber(chips)}
            </Text>
            <Text tone="muted">{es.game.times}</Text>
            <Text variant="bodyMedium" tone="mult" style={styles.mult}>
              {formatNumber(mult)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Reference to read at any time, also in the middle of a run (which stays underneath). */
export default function HelpScreen() {
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <Text variant="display" accessibilityRole="header">
          {es.help.title}
        </Text>
        <DecoRule />
        {HELP_SECTIONS.map((section) => (
          <View key={section.id} style={styles.section} testID={`help-${section.id}`}>
            <Text variant="subtitle" tone="primary" accessibilityRole="header">
              {section.title}
            </Text>
            {section.items.map((item) => (
              <Text key={item.text}>
                {item.term ? <Text variant="bodyMedium">{`${item.term}: `}</Text> : null}
                {item.text}
              </Text>
            ))}
            {section.id === 'hands' ? <HandTable /> : null}
          </View>
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <Button testID="help-back" label={es.help.back} onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: layout.gutter, paddingTop: spacing.xxl, gap: spacing.xl },
  section: { gap: spacing.sm },
  table: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  hand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  handText: { flex: 1 },
  mult: { minWidth: 20, textAlign: 'right' },
  footer: { paddingHorizontal: layout.gutter, paddingVertical: spacing.sm },
});
