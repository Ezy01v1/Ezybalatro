import type { RunCard } from '@naipes/engine';
import { memo, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOutUp,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { ENHANCEMENT_TEXTS, es, RANK_LABELS, RANK_NAMES, SEAL_TEXTS, SUIT_NAMES } from '@/i18n/es';
import { colors, layout, motion, outlineWidth, palette, shadows, typography } from '@/theme/tokens';
import { Text } from '@/ui/primitives';
import { EnhancementBadge } from './EnhancementBadge';
import { PixelArt, type PixelDrawing } from './pixel-art';
import { SealMark } from './SealMark';
import { SuitIcon } from './SuitIcon';

/** Below this width (rivals' cards) the corner has room for the rank only. */
const CORNER_SUIT_MIN_WIDTH = 56;
/** Below this one (cards shown by a rival) the suit shrinks too, or it would cover the rank. */
const BIG_SUIT_MIN_WIDTH = 40;

const CROSS: PixelDrawing = {
  rows: ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'],
  colors: { x: 'red' },
};

/** Inner edge of an enhanced card; the written tag says which one it is. */
const ENHANCEMENT_EDGE: Record<string, string> = {
  reinforced: palette.teal,
  anchor: palette.lilac,
  charged: palette.turquoise,
  gilded: palette.gold,
  heavy: palette.plumHigh,
  volatile: palette.red,
  coin: palette.goldDark,
};

const ease = (points: readonly number[]) =>
  Easing.bezier(points[0]!, points[1]!, points[2]!, points[3]!);

export interface PlayingCardProps {
  card: RunCard;
  width: number;
  height: number;
  /** Left offset inside the hand fan. */
  x: number;
  /** Extra drop inside the fan: the hand makes a gentle arc. */
  y?: number;
  selected?: boolean;
  debuffed?: boolean;
  /** Dimmed while scoring: played but not part of the hand. */
  dimmed?: boolean;
  /** Part of the winning five at a table showdown: gold ring. */
  winning?: boolean;
  /** Changes on every scoring step that involves this card: triggers a pulse. */
  pulseKey?: number;
  /** Position in the deal, for the staggered entrance. */
  dealIndex?: number;
  /** No entering, leaving or sliding: for whoever animates the card from outside (the table). */
  still?: boolean;
  onPress?: (cardId: string) => void;
}

/** Face and enhancement come from the card's data, never from its id. */
export const cardA11yLabel = (card: RunCard) => {
  const enhancement = card.enhancement ? ENHANCEMENT_TEXTS[card.enhancement] : undefined;
  const seal = card.seal ? SEAL_TEXTS[card.seal] : undefined;
  return `${RANK_NAMES[card.rank]} de ${SUIT_NAMES[card.suit]}${enhancement ? `, ${enhancement.name}` : ''}${seal ? `, ${seal.name}` : ''}`;
};

function PlayingCardComponent({
  card,
  width,
  height,
  x,
  y = 0,
  selected = false,
  debuffed = false,
  dimmed = false,
  winning = false,
  pulseKey = 0,
  dealIndex = 0,
  still = false,
  onPress,
}: PlayingCardProps) {
  const reduced = useReducedMotion();
  const lift = useSharedValue(selected ? -layout.card.lift : 0);
  const scale = useSharedValue(1);

  useEffect(() => {
    lift.value = withTiming(selected ? -layout.card.lift : 0, {
      duration: reduced ? 0 : selected ? motion.duration.fast : 100,
      easing: ease(motion.easing.out),
    });
  }, [selected, reduced, lift]);

  useEffect(() => {
    if (pulseKey === 0 || reduced) return;
    scale.value = withSequence(
      withTiming(1.12, { duration: 90, easing: ease(motion.easing.out) }),
      withTiming(1, { duration: 90, easing: ease(motion.easing.out) }),
    );
  }, [pulseKey, reduced, scale]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }, { scale: scale.value }],
  }));

  const suitColor = colors.suit[card.suit];
  const faded = dimmed || debuffed;
  const bigSuit = width >= CORNER_SUIT_MIN_WIDTH ? 28 : width >= BIG_SUIT_MIN_WIDTH ? 21 : 14;
  const edge = card.enhancement ? ENHANCEMENT_EDGE[card.enhancement] : undefined;
  const entering = reduced
    ? FadeIn.duration(120)
    : FadeInDown.duration(motion.duration.base)
        .delay(dealIndex * motion.stagger.deal)
        .easing(ease(motion.easing.out));
  const Face = onPress ? Pressable : View;

  return (
    // Outer view: layout animations (deal in, leave, slide to a new place). Inner view: lift/pulse.
    <Animated.View
      entering={still ? undefined : entering}
      exiting={still || reduced ? undefined : FadeOutUp.duration(200)}
      layout={still || reduced ? undefined : LinearTransition.duration(200)}
      style={[styles.wrap, { left: x, width, height, top: layout.card.lift + y }]}
    >
      <Animated.View style={[styles.fill, animated]}>
        <Face
          testID={`card-${card.id}`}
          accessible
          accessibilityRole={onPress ? 'button' : undefined}
          accessibilityLabel={`${cardA11yLabel(card)}${debuffed ? `, ${es.game.debuffed}` : ''}${winning ? `, ${es.table.winningCardA11y}` : ''}`}
          {...(onPress ? { accessibilityState: { selected }, onPress: () => onPress(card.id) } : {})}
          style={[
            styles.face,
            faded && styles.faceFaded,
            selected && styles.faceSelected,
            winning && styles.faceWinning,
          ]}
        >
          {edge ? (
            <View style={[styles.frame, { borderColor: edge }]} pointerEvents="none" />
          ) : null}
          <View style={styles.index} pointerEvents="none">
            <Text
              style={[styles.rank, { color: suitColor }]}
              maxFontSizeMultiplier={layout.fixedBoxFontScale}
            >
              {RANK_LABELS[card.rank]}
            </Text>
            {width >= CORNER_SUIT_MIN_WIDTH ? <SuitIcon suit={card.suit} size={14} /> : null}
            {/* A debuffed card is marked by paper color, faded suit and a cross, not by color alone. */}
            {debuffed ? <PixelArt drawing={CROSS} width={15} /> : null}
          </View>
          <View
            style={[styles.suitBig, width < BIG_SUIT_MIN_WIDTH && styles.suitSmall]}
            pointerEvents="none"
          >
            <SuitIcon suit={card.suit} size={bigSuit} opacity={faded ? 0.5 : 1} />
          </View>
          {card.enhancement ? (
            <EnhancementBadge
              enhancement={card.enhancement}
              lowered={debuffed}
              testID={`card-badge-${card.id}`}
            />
          ) : null}
          {card.seal ? <SealMark seal={card.seal} testID={`card-seal-${card.id}`} /> : null}
        </Face>
      </Animated.View>
    </Animated.View>
  );
}

export const PlayingCard = memo(PlayingCardComponent);

const styles = StyleSheet.create({
  wrap: { position: 'absolute' },
  fill: { flex: 1 },
  face: {
    flex: 1,
    backgroundColor: colors.card.face,
    borderWidth: outlineWidth,
    borderColor: colors.card.edge,
    boxShadow: shadows.hard,
  },
  faceFaded: { backgroundColor: colors.card.dimmed },
  faceSelected: { boxShadow: shadows.picked },
  faceWinning: { boxShadow: shadows.ring },
  frame: { ...StyleSheet.absoluteFill, borderWidth: 3 },
  index: { position: 'absolute', top: 3, left: 5, alignItems: 'flex-start', gap: 2 },
  rank: { ...typography.cardIndex },
  suitBig: { position: 'absolute', left: 0, right: 0, bottom: 6, alignItems: 'center' },
  suitSmall: { bottom: 2 },
});
