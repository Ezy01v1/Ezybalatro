import { handBase, isSecretHand, RUN_HANDS } from '@naipes/engine';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { HandExample } from '@/components/shared/HandExample';
import { formatNumber } from '@/game/format';
import { es, HAND_NAMES, HELP_SECTIONS } from '@/i18n/es';
import { useProgress } from '@/progress/store';
import { layout, outlineWidth, palette, spacing } from '@/theme/tokens';
import { Button, Screen, Text } from '@/ui/primitives';
import { SurfaceContext } from '@/ui/surface';

/** What each hand is worth at level 1. The numbers come from the engine. */
function HandTable() {
  const plays = useProgress((s) => s.progress.handPlays);
  const known = RUN_HANDS.filter((hand) => !isSecretHand(hand) || plays[hand] > 0);
  return known.reverse().map((hand) => {
    const { chips, mult } = handBase(hand, 1);
    return (
      <View
        key={hand}
        style={[styles.box, styles.hand]}
        accessible
        accessibilityLabel={es.game.previewA11y(
          HAND_NAMES[hand],
          formatNumber(chips),
          formatNumber(mult),
        )}
      >
        <View style={styles.handTop}>
          <Text variant="bodyMedium" style={styles.handName}>
            {HAND_NAMES[hand]}
          </Text>
          <Text variant="caption" style={[styles.value, styles.chips]}>
            {formatNumber(chips)}
          </Text>
          <Text variant="caption">{es.game.times}</Text>
          <Text variant="caption" style={[styles.value, styles.mult]}>
            {formatNumber(mult)}
          </Text>
        </View>
        <HandExample hand={hand} />
      </View>
    );
  });
}

/** Reference to read at any time, also in the middle of a run (which stays underneath). */
export default function HelpScreen() {
  return (
    <Screen>
      <View style={styles.page}>
        <SurfaceContext value="paper">
          <Text variant="display" center accessibilityRole="header" style={styles.title}>
            {es.help.title}
          </Text>
          <View style={styles.line} />
          <ScrollView contentContainerStyle={styles.body} indicatorStyle="black">
            {HELP_SECTIONS.map((section) => (
              <View key={section.id} style={styles.section} testID={`help-${section.id}`}>
                <View style={[styles.box, styles.text]}>
                  <Text variant="subtitle" accessibilityRole="header">
                    {section.title}
                  </Text>
                  {section.items.map((item) => (
                    <Text key={item.text} tone="muted" style={styles.item}>
                      {item.term ? (
                        <Text variant="bodyMedium" style={styles.term}>{`${item.term}: `}</Text>
                      ) : null}
                      {item.text}
                    </Text>
                  ))}
                </View>
                {section.id === 'hands' ? <HandTable /> : null}
              </View>
            ))}
          </ScrollView>
          <Button testID="help-back" label={es.help.back} onPress={() => router.back()} />
        </SurfaceContext>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // One big sheet of lottery paper.
  page: {
    flex: 1,
    padding: layout.gutter,
    gap: spacing.md,
    backgroundColor: palette.cream,
    borderWidth: outlineWidth,
    borderColor: palette.goldDark,
  },
  title: { paddingTop: spacing.xs },
  line: { height: outlineWidth, backgroundColor: palette.outline },
  body: { gap: spacing.sm },
  section: { gap: spacing.sm },
  box: {
    padding: spacing.sm,
    backgroundColor: palette.paper,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
  },
  text: { gap: spacing.xs },
  item: { fontSize: 18, lineHeight: 20 },
  term: { fontSize: 18, lineHeight: 20 },
  hand: { gap: spacing.xs },
  handTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  handName: { flex: 1 },
  value: {
    paddingHorizontal: 6,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    color: palette.outline,
  },
  chips: { backgroundColor: palette.turquoise },
  mult: { backgroundColor: palette.red },
});
