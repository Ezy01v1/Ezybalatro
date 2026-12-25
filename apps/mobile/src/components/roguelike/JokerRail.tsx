import type { JokerInstance } from '@naipes/engine';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { JokerArt } from '@/components/shared/JokerArt';
import { EditionTag, editionColor } from '@/components/shared/EditionTag';
import { EDITION_TEXTS, es, JOKER_TEXTS } from '@/i18n/es';
import {
  layout,
  motion,
  outlineWidth,
  palette,
  shadows,
  spacing,
  typography,
} from '@/theme/tokens';
import { Chip } from '@/ui/Panel';
import { Text } from '@/ui/primitives';

const SLOT_GAP = layout.jokerSlot.gap;
/** Below this a joker cannot be tapped or read: more slots than this fit are not shrunk further. */
const MIN_SLOT_WIDTH = 30;
/** With two lines of name and one of effect this fills the slot height. */
const ART_SIZE = 40;
/** How far the floating label may stick out on each side of its joker. */
const BADGE_OVERHANG = 32;
/** A long press that moved less than this was meant as a tap, not as a drag. */
const DRAG_SLOP = 10;

/**
 * Width of each slot so `count` slots fit in `available` px (the window minus the screen padding):
 * the normal width while they fit, narrower when editions or vouchers open more than five.
 */
export function railSlotWidth(count: number, available: number): number {
  const fit = Math.floor((available - SLOT_GAP * Math.max(0, count - 1)) / Math.max(1, count));
  return Math.max(MIN_SLOT_WIDTH, Math.min(layout.jokerSlot.width, fit));
}

export interface JokerRailProps {
  jokers: readonly JokerInstance[];
  slots: number;
  /** instanceId → pulse counter, bumped when a joker triggers while scoring. */
  pulses?: Readonly<Record<string, number>>;
  /** Label floating over a joker while it triggers ("+4 mult"). */
  labels?: Readonly<Record<string, string>>;
  onPressJoker?: (instanceId: string) => void;
  onMove?: (from: number, to: number) => void;
}

export function JokerRail({
  jokers,
  slots,
  pulses = {},
  labels = {},
  onPressJoker,
  onMove,
}: JokerRailProps) {
  const empty = Math.max(0, slots - jokers.length);
  const { width: window } = useWindowDimensions();
  const slotWidth = railSlotWidth(Math.max(slots, jokers.length), window - 2 * spacing.lg);
  return (
    <View
      style={styles.rail}
      accessibilityLabel={es.game.jokersLabel}
      accessibilityHint={es.game.reorderHint}
    >
      {jokers.map((joker, index) => (
        <JokerSlot
          key={joker.instanceId}
          joker={joker}
          index={index}
          count={jokers.length}
          width={slotWidth}
          pulseKey={pulses[joker.instanceId] ?? 0}
          label={labels[joker.instanceId]}
          onPress={onPressJoker}
          onMove={onMove}
        />
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <View
          key={`empty-${i}`}
          style={[styles.slot, styles.empty, { width: slotWidth }]}
          accessibilityLabel={es.game.emptySlot}
        />
      ))}
    </View>
  );
}

/** On its dark strip the effect keeps the color of what it gives. */
const shortColor = (short: string) =>
  short.includes('$') ? palette.gold : /mult|×/.test(short) ? palette.red : palette.turquoise;

interface SlotProps {
  joker: JokerInstance;
  index: number;
  count: number;
  width: number;
  pulseKey: number;
  label: string | undefined;
  onPress?: (instanceId: string) => void;
  onMove?: (from: number, to: number) => void;
}

function JokerSlot({ joker, index, count, width, pulseKey, label, onPress, onMove }: SlotProps) {
  const reduced = useReducedMotion();
  const dragX = useSharedValue(0);
  const lifted = useSharedValue(0);
  const rotate = useSharedValue(0);
  const scale = useSharedValue(1);
  const text = JOKER_TEXTS[joker.jokerId] ?? { name: joker.jokerId, short: '', description: '' };

  useEffect(() => {
    if (pulseKey === 0) return;
    if (reduced) {
      scale.value = withSequence(
        withTiming(1.04, { duration: 75 }),
        withTiming(1, { duration: 75 }),
      );
      return;
    }
    rotate.value = withSequence(
      withTiming(6, { duration: 60 }),
      withTiming(-6, { duration: 60 }),
      withTiming(6, { duration: 60 }),
      withTiming(0, { duration: 60 }),
    );
    scale.value = withSequence(
      withTiming(1.1, { duration: 120 }),
      withTiming(1, { duration: 120 }),
    );
  }, [pulseKey, reduced, rotate, scale]);

  const instanceId = joker.instanceId;
  const edition = joker.edition;
  const tap = Gesture.Tap()
    .withTestId(`joker-tap-${instanceId}`)
    .onEnd((_e, success) => {
      if (success && onPress) scheduleOnRN(onPress, instanceId);
    });
  const drag = Gesture.Pan()
    .withTestId(`joker-drag-${instanceId}`)
    .activateAfterLongPress(250)
    .onStart(() => {
      lifted.value = withTiming(1, { duration: 120 });
    })
    .onUpdate((e) => {
      dragX.value = e.translationX;
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) < DRAG_SLOP) {
        if (onPress) scheduleOnRN(onPress, instanceId);
        return;
      }
      const target = Math.max(
        0,
        Math.min(count - 1, index + Math.round(e.translationX / (width + SLOT_GAP))),
      );
      if (onMove && target !== index) scheduleOnRN(onMove, index, target);
    })
    .onFinalize(() => {
      dragX.value = withSpring(0, motion.spring);
      lifted.value = withTiming(0, { duration: 120 });
    });

  const animated = useAnimatedStyle(() => ({
    zIndex: lifted.value > 0 ? 10 : 0,
    elevation: lifted.value > 0 ? 8 : 2,
    transform: [
      { translateX: dragX.value },
      { rotate: `${rotate.value}deg` },
      { scale: scale.value * (reduced ? 1 : 1 + 0.08 * lifted.value) },
    ],
  }));

  return (
    // Outer view: layout transition when the order changes. Inner view: drag, shake and pulse.
    <Animated.View
      layout={
        reduced
          ? undefined
          : LinearTransition.springify()
              .damping(motion.spring.damping)
              .stiffness(motion.spring.stiffness)
      }
      style={styles.slotWrap}
    >
      <GestureDetector gesture={Gesture.Exclusive(drag, tap)}>
        <Animated.View
          testID={`joker-${joker.instanceId}`}
          accessible
          accessibilityRole="button"
          accessibilityLabel={`${text.name}: ${text.description}${edition ? `. ${es.editions.a11y(EDITION_TEXTS[edition]?.name ?? edition)}` : ''}`}
          style={[
            styles.slot,
            styles.filled,
            { width },
            edition ? { borderColor: editionColor(edition) } : null,
            animated,
          ]}
        >
          {edition ? (
            <View style={styles.edition} pointerEvents="none">
              <EditionTag edition={edition} testID={`joker-edition-${instanceId}`} />
            </View>
          ) : null}
          <Text
            variant="caption"
            center
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.65}
            maxFontSizeMultiplier={layout.fixedBoxFontScale}
            style={styles.name}
          >
            {text.name}
          </Text>
          <JokerArt jokerId={joker.jokerId} size={Math.min(ART_SIZE, width - 2 * spacing.xs)} />
          <Text
            variant="caption"
            tone="primary"
            center
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.65}
            maxFontSizeMultiplier={layout.fixedBoxFontScale}
            style={[styles.short, { color: shortColor(text.short) }]}
          >
            {text.short}
          </Text>
          {label ? (
            <View style={styles.badge} pointerEvents="none" testID={`joker-label-${instanceId}`}>
              <Chip style={styles.badgeChip}>
                <Text
                  variant="caption"
                  tone={
                    label.includes('mult') ? 'mult' : label.startsWith('+$') ? 'money' : 'chips'
                  }
                  maxFontSizeMultiplier={layout.fixedBoxFontScale}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </Chip>
            </View>
          ) : null}
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  rail: { flexDirection: 'row', gap: SLOT_GAP, justifyContent: 'center' },
  slotWrap: { zIndex: 1 },
  slot: {
    width: layout.jokerSlot.width,
    height: layout.jokerSlot.height,
    alignItems: 'center',
    borderWidth: outlineWidth,
  },
  empty: {
    borderStyle: 'dashed',
    borderColor: palette.paper,
    backgroundColor: palette.tealDeep,
  },
  filled: {
    justifyContent: 'space-between',
    paddingVertical: spacing.xxs,
    backgroundColor: palette.cream,
    borderColor: palette.outline,
    boxShadow: shadows.small,
  },
  // 14 px: a ten-letter word ("Repartidor") fits in one line.
  name: { ...typography.badge, fontSize: 14, lineHeight: 14, color: palette.outline },
  short: { ...typography.badge, alignSelf: 'stretch', backgroundColor: palette.night },
  // At the foot of the drawing, measured from the effect: a two-line name pushes the drawing down,
  // and from the top the label ended up over its face.
  edition: {
    position: 'absolute',
    bottom: spacing.xxs + typography.badge.lineHeight,
    left: 0,
    zIndex: 2,
  },
  // Wider than the joker, so "↻ ×1,5 mult" is not cut.
  badge: {
    position: 'absolute',
    top: -16,
    left: -BADGE_OVERHANG,
    right: -BADGE_OVERHANG,
    alignItems: 'center',
    zIndex: 3,
  },
  badgeChip: { paddingHorizontal: spacing.xs, paddingVertical: 0 },
});
