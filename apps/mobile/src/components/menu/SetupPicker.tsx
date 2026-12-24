import { DIFFICULTIES, STARTING_DECKS } from '@naipes/engine';
import { Pressable, StyleSheet, View } from 'react-native';
import { DECK_TEXTS, DIFFICULTY_TEXTS, es } from '@/i18n/es';
import { palette, spacing } from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { Text } from '@/ui/primitives';

/** One choice of a list where exactly one is on. */
function Option({
  testID,
  name,
  description,
  selected,
  onPress,
}: {
  testID: string;
  name: string;
  description: string;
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
        <Text variant="subtitle">{selected ? `✓ ${name}` : name}</Text>
        <Text variant="caption">{description}</Text>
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
  option: { padding: spacing.md, gap: spacing.xxs },
});
