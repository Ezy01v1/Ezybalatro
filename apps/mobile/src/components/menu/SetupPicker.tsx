import { DIFFICULTIES, STARTING_DECKS } from '@naipes/engine';
import { Pressable, StyleSheet, View } from 'react-native';
import { DECK_BACKS } from '@/components/shared/card-back';
import { PixelArt, type PixelDrawing } from '@/components/shared/pixel-art';
import { DECK_TEXTS, DIFFICULTY_TEXTS, es } from '@/i18n/es';
import { outlineWidth, palette, shadows, spacing } from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { Text } from '@/ui/primitives';

/** Twice the grid of the backs. */
const BACK_WIDTH = 40;

/** One choice of a list where exactly one is on. */
function Option({
  testID,
  name,
  description,
  art,
  selected,
  onPress,
}: {
  testID: string;
  name: string;
  description: string;
  art?: PixelDrawing;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityLabel={`${name}. ${description}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
    >
      <Panel
        tone={selected ? 'tin' : 'night'}
        edge={selected ? palette.gold : palette.plumHigh}
        contentStyle={styles.option}
      >
        {art ? (
          <View style={styles.back} testID={`${testID}-art`}>
            <PixelArt drawing={art} width={BACK_WIDTH} />
          </View>
        ) : null}
        <View style={styles.text}>
          <Text variant="subtitle">{selected ? `✓ ${name}` : name}</Text>
          <Text variant="caption">{description}</Text>
        </View>
      </Panel>
    </Pressable>
  );
}

/** The starting deck and the difficulty of a run. */
export function SetupPicker({
  deckId,
  difficultyId,
  onDeck,
  onDifficulty,
}: {
  deckId: string;
  difficultyId: string;
  onDeck: (id: string) => void;
  onDifficulty: (id: string) => void;
}) {
  return (
    <>
      <View style={styles.group} accessibilityRole="radiogroup">
        <Text variant="title" accessibilityRole="header">
          {es.modes.deck}
        </Text>
        {STARTING_DECKS.map(({ id }) => (
          <Option
            key={id}
            testID={`deck-${id}`}
            {...DECK_TEXTS[id]!}
            art={DECK_BACKS[id]}
            selected={id === deckId}
            onPress={() => onDeck(id)}
          />
        ))}
      </View>
      <View style={styles.group} accessibilityRole="radiogroup">
        <Text variant="title" accessibilityRole="header">
          {es.modes.difficulty}
        </Text>
        {DIFFICULTIES.map(({ id }) => (
          <Option
            key={id}
            testID={`difficulty-${id}`}
            {...DIFFICULTY_TEXTS[id]!}
            selected={id === difficultyId}
            onPress={() => onDifficulty(id)}
          />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  text: { flex: 1, gap: spacing.xxs },
  back: {
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    boxShadow: shadows.small,
  },
});
