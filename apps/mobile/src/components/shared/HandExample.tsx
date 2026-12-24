import type { HandCategory, Suit } from '@naipes/engine';
import { StyleSheet, View } from 'react-native';
import { HAND_EXAMPLES } from '@/i18n/es';
import { colors, outlineWidth, typography } from '@/theme/tokens';
import { Text } from '@/ui/primitives';
import { SuitIcon } from './SuitIcon';

const SUIT_OF: Record<string, Suit> = { '♠': 's', '♥': 'h', '♦': 'd', '♣': 'c' };

/** "8♣︎ 8♥︎" → the rank and the suit of each card. */
export const exampleCards = (hand: HandCategory) =>
  HAND_EXAMPLES[hand].split(' ').map((card) => {
    const [, rank, suit] = /^(\w+)([♠♥♦♣])/.exec(card)!;
    return { rank: rank!, suit: SUIT_OF[suit!]! };
  });

/** Example cards of a hand, tiny. Put them inside an `accessible` row that says which hand it is. */
export function HandExample({ hand }: { hand: HandCategory }) {
  return (
    <View testID={`example-${hand}`} style={styles.row}>
      {exampleCards(hand).map(({ rank, suit }, i) => (
        <View key={i} style={styles.card}>
          <Text style={typography.tileIndex} maxFontSizeMultiplier={1}>
            {rank}
          </Text>
          <SuitIcon suit={suit} size={14} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4 },
  card: {
    width: 26,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card.face,
    borderWidth: outlineWidth,
    borderColor: colors.card.edge,
  },
});
