import type { RunCard } from '@naipes/engine';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOutUp, useReducedMotion } from 'react-native-reanimated';
import { layout, spacing } from '@/theme/tokens';
import { Chip } from '@/ui/Panel';
import { Text } from '@/ui/primitives';
import { PlayingCard } from '@/components/shared/PlayingCard';

/** The played cards, centered in the play zone, pulsing as the engine's steps are shown. */
export function ScoringStage({
  cards,
  scoringIds,
  pulses,
  labels,
}: {
  cards: readonly RunCard[];
  scoringIds: readonly string[];
  pulses: Readonly<Record<string, number>>;
  labels: Readonly<Record<string, string>>;
}) {
  const reduced = useReducedMotion();
  const { width, height, gap } = layout.stageCard;
  const total = cards.length * width + (cards.length - 1) * gap;
  return (
    <View
      style={[styles.stage, { width: total, height: height + layout.card.lift + spacing.sm }]}
      testID="scoring-stage"
    >
      {cards.map((card, i) => (
        <View key={card.id}>
          <PlayingCard
            card={card}
            width={width}
            height={height}
            x={i * (width + gap)}
            dimmed={!scoringIds.includes(card.id)}
            pulseKey={pulses[card.id] ?? 0}
            dealIndex={i}
          />
          {labels[card.id] ? (
            <Animated.View
              key={`${card.id}-${pulses[card.id]}`}
              entering={reduced ? undefined : FadeIn.duration(120)}
              exiting={reduced ? undefined : FadeOutUp.duration(400)}
              style={[styles.label, { left: i * (width + gap) }]}
              pointerEvents="none"
            >
              <Chip style={styles.labelBox}>
                <Text
                  variant="caption"
                  tone={labels[card.id]!.includes('mult') ? 'mult' : 'chips'}
                  numberOfLines={1}
                >
                  {labels[card.id]}
                </Text>
              </Chip>
            </Animated.View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignSelf: 'center' },
  // Wider than the card, so "+20 mult" fits in one line.
  label: {
    position: 'absolute',
    top: -spacing.xs,
    width: layout.stageCard.width + spacing.xl,
    marginLeft: -spacing.md,
    alignItems: 'center',
  },
  labelBox: { paddingHorizontal: spacing.xs, paddingVertical: 0 },
});
