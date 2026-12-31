import type { RunCard } from '@naipes/engine';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { CardFace } from '@/components/shared/CardFace';
import { cardA11yLabel } from '@/components/shared/PlayingCard';
import { es, SEAL_TEXTS } from '@/i18n/es';
import { layout, spacing } from '@/theme/tokens';
import { ScreenTitle } from '@/ui/ScreenTitle';
import { Button, Screen, Text } from '@/ui/primitives';

export function BossCopyChoice({
  cards,
  resolve,
}: {
  cards: readonly RunCard[];
  resolve: (cardId?: string) => void;
}) {
  return (
    <Screen background="plum">
      <ScrollView contentContainerStyle={styles.body}>
        <ScreenTitle>{es.game.imprintTitle}</ScreenTitle>
        <Text center>{es.game.imprintHelp}</Text>
        <View style={styles.cards}>
          {cards.map((card) => (
            <Pressable
              key={card.id}
              accessibilityRole="button"
              accessibilityLabel={cardA11yLabel(card)}
              testID={`imprint-${card.id}`}
              onPress={() => resolve(card.id)}
              style={styles.option}
            >
              <CardFace card={card} />
              {card.seal ? <Text variant="caption">{SEAL_TEXTS[card.seal]?.name}</Text> : null}
            </Pressable>
          ))}
        </View>
        <Button testID="imprint-skip" label={es.game.imprintSkip} onPress={() => resolve()} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.lg, padding: layout.gutter },
  cards: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: spacing.md },
  option: { alignItems: 'center', gap: spacing.xs },
});
