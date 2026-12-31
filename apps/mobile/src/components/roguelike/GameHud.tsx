import { findConsumable, type BlindKind, type RunHand } from '@naipes/engine';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { BossArt } from '@/components/shared/JokerArt';
import { formatMoney, formatMult, formatNumber } from '@/game/format';
import { BOSS_TEXTS, CONSUMABLE_TEXTS, es, HAND_NAMES } from '@/i18n/es';
import {
  layout,
  motion,
  outlineWidth,
  palette,
  shadows,
  spacing,
  touchTarget,
} from '@/theme/tokens';
import { HelpButton } from '@/ui/HelpButton';
import { Chip, Panel } from '@/ui/Panel';
import { Button, Text } from '@/ui/primitives';

export function BlindBar({
  ante,
  blind,
  bossId,
  money,
  onOpenLevels,
  onHelp,
}: {
  ante: number;
  blind: BlindKind;
  bossId: string | null;
  money: number;
  onOpenLevels?: () => void;
  onHelp?: () => void;
}) {
  const boss = bossId ? BOSS_TEXTS[bossId] : undefined;
  const reduced = useReducedMotion();
  return (
    <View style={styles.blindBar}>
      <View style={styles.blindRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityHint={es.game.handLevels}
          onPress={onOpenLevels}
          style={styles.blindInfo}
        >
          <Panel tone="tin" contentStyle={styles.blindPlate}>
            <Text
              variant="subtitle"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={styles.blindName}
            >
              {es.game.level(ante)} · {boss ? boss.name : es.game.blind[blind]}
            </Text>
            <Chip style={styles.money}>
              <Text
                variant="subtitle"
                tone="money"
                accessibilityLabel={`Dinero ${formatMoney(money)}`}
              >
                {formatMoney(money)}
              </Text>
            </Chip>
          </Panel>
        </Pressable>
        {onHelp ? <HelpButton onPress={onHelp} /> : null}
      </View>
      {boss ? (
        <Animated.View
          key={`${ante}-${bossId}`}
          entering={(reduced ? FadeIn : FadeInDown).duration(motion.duration.base)}
          style={styles.bossChip}
        >
          <BossArt bossId={bossId!} size={32} />
          <Text variant="caption" tone="primaryFg" style={styles.bossRule}>
            {boss.rule}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

export function ScoreHeader({ score, target }: { score: number; target: number }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(Math.min(1, score / target));
  useEffect(() => {
    progress.value = withTiming(Math.min(1, score / target), {
      duration: reduced ? 0 : motion.duration.slow,
    });
  }, [score, target, reduced, progress]);
  const bar = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.value }] }));
  const done = score >= target;
  return (
    <Panel
      tone="paper"
      style={styles.score}
      contentStyle={styles.scoreContent}
      accessible
      accessibilityLabel={es.game.scoreA11y(formatNumber(score), formatNumber(target))}
      testID="score-header"
    >
      <View style={styles.scoreRow}>
        <Text variant="scoreXL">{formatNumber(score)}</Text>
        <Text tone="muted">{es.game.of(formatNumber(target))}</Text>
        {done ? <Text variant="bodyMedium">✓</Text> : null}
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, bar]} />
      </View>
    </Panel>
  );
}

export function HandPreview({
  handType,
  level,
  chips,
  mult,
  score,
}: {
  handType: RunHand | null;
  level?: number;
  chips?: number;
  mult?: number;
  /** Shown at the end of the count. */
  score?: number | null;
}) {
  if (!handType) {
    return (
      <Panel tone="tin" style={styles.preview} contentStyle={styles.previewContent}>
        <Text center>{es.game.pickCards}</Text>
      </Panel>
    );
  }
  const name = HAND_NAMES[handType];
  return (
    <Panel
      tone="tin"
      style={styles.preview}
      contentStyle={styles.previewContent}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={es.game.previewA11y(
        name,
        formatNumber(chips ?? 0),
        formatMult(mult ?? 0),
      )}
      testID="hand-preview"
    >
      <Chip style={styles.handName}>
        <Text variant="title" numberOfLines={1}>
          {name}
        </Text>
        {level ? (
          <Text variant="caption" tone="muted">
            {es.game.levelShort(level)}
          </Text>
        ) : null}
        {score != null ? (
          <Text variant="title" tone="money" testID="hand-score">
            {formatNumber(score)}
          </Text>
        ) : null}
      </Chip>
      <View style={styles.equation}>
        <View style={[styles.factor, styles.chips]}>
          <Text variant="scoreXL" tone="primaryFg" center numberOfLines={1} adjustsFontSizeToFit>
            {formatNumber(chips ?? 0)}
          </Text>
        </View>
        <Text variant="subtitle">{es.game.times}</Text>
        <View style={[styles.factor, styles.mult]}>
          <Text variant="scoreXL" tone="primaryFg" center numberOfLines={1} adjustsFontSizeToFit>
            {formatMult(mult ?? 0)}
          </Text>
        </View>
      </View>
    </Panel>
  );
}

export function ActionBar({
  handsLeft,
  discardsLeft,
  selectedCount,
  maxPlay,
  busy,
  only,
  onPlay,
  onDiscard,
}: {
  handsLeft: number;
  discardsLeft: number;
  selectedCount: number;
  /** Most cards a play may have right now (the engine says: a boss can lower it). */
  maxPlay: number;
  busy: boolean;
  /** Leaves just this action available (tutorial). */
  only?: 'play' | 'discard';
  onPlay: () => void;
  onDiscard: () => void;
}) {
  const overCap = selectedCount > maxPlay;
  const canPlay = selectedCount > 0 && !overCap && !busy && only !== 'discard';
  const canDiscard = selectedCount > 0 && discardsLeft > 0 && !busy && only !== 'play';
  return (
    <View>
      {overCap ? (
        <Text variant="caption" tone="danger" center testID="play-limit" style={styles.playLimit}>
          {es.game.playLimit(maxPlay)}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Button
          testID="discard-button"
          variant="secondary"
          label={discardsLeft > 0 ? es.game.discard : es.game.noDiscards}
          detail={discardsLeft > 0 ? String(discardsLeft) : undefined}
          accessibilityHint={es.game.discardsLeftA11y(discardsLeft)}
          inactive={!canDiscard}
          onPress={canDiscard ? onDiscard : undefined}
          style={styles.discard}
        />
        <Button
          testID="play-button"
          label={es.game.play}
          detail={String(handsLeft)}
          accessibilityHint={
            selectedCount > 0 ? es.game.handsLeftA11y(handsLeft) : es.game.pickCards
          }
          inactive={!canPlay}
          onPress={canPlay ? onPlay : undefined}
          style={styles.play}
        />
      </View>
    </View>
  );
}

/**
 * Replaces the hand preview while the player picks the cards for a consumable: names the
 * consumable and says how many cards to choose. A frame of its own so it cannot be mistaken
 * for the normal play zone.
 */
export function TargetingPanel({
  consumableId,
  count,
  error,
  limitHit,
}: {
  consumableId: string;
  count: number;
  /** Engine error text for the last Aplicar; shown until the selection changes. */
  error?: string | null;
  /** The player just tried to pick one card more than allowed. */
  limitHit?: boolean;
}) {
  const reduced = useReducedMotion();
  const def = findConsumable(consumableId);
  const name = CONSUMABLE_TEXTS[consumableId]?.name ?? consumableId;
  const { min, max } = def?.targets ?? { min: 0, max: 0 };
  const destroys = !!def?.ops.some((op) => op.op === 'destroyCards');
  return (
    <Animated.View
      entering={
        reduced ? FadeIn.duration(motion.duration.fast) : FadeInDown.duration(motion.duration.base)
      }
      style={styles.panel}
      testID="targeting-panel"
    >
      <Panel tone="tin" contentStyle={styles.panelContent}>
        {/* Not one merged node: the hint below is a live region and must be announced by itself. */}
        <Text
          variant="title"
          center
          numberOfLines={1}
          accessibilityLabel={es.consumables.targeting.panelA11y(name, count, max)}
        >
          {name}
        </Text>
        <Chip>
          <Text
            center
            tone={error ? 'danger' : limitHit ? 'mult' : 'money'}
            accessibilityLiveRegion="polite"
            testID="targeting-hint"
          >
            {error ??
              (limitHit
                ? es.consumables.targeting.limit(max)
                : es.consumables.targeting.pick(min, max))}
          </Text>
        </Chip>
        {destroys ? (
          <Text variant="caption" tone="danger">
            {es.consumables.targeting.destroyWarning}
          </Text>
        ) : null}
      </Panel>
    </Animated.View>
  );
}

/** Replaces Descartar / Jugar mano while picking cards: the hand cannot be played by mistake. */
export function TargetingBar({
  count,
  min,
  max,
  confirming,
  onApply,
  onCancel,
}: {
  count: number;
  min: number;
  max: number;
  /** Destroying cards asks for a second tap: the label changes while armed. */
  confirming?: boolean;
  onApply: () => void;
  onCancel: () => void;
}) {
  const reduced = useReducedMotion();
  const ready = count >= min;
  return (
    <Animated.View
      entering={FadeIn.duration(reduced ? motion.duration.fast : motion.duration.base)}
      style={styles.actions}
      testID="targeting-bar"
    >
      <Button
        testID="targeting-cancel"
        variant="secondary"
        label={es.consumables.targeting.cancel}
        onPress={onCancel}
        style={styles.cancel}
      />
      <Button
        testID="targeting-apply"
        label={
          confirming ? es.consumables.targeting.confirmDestroy : es.consumables.targeting.apply
        }
        detail={confirming ? undefined : `${count}/${max}`}
        accessibilityHint={ready ? undefined : es.consumables.targeting.minHint(min)}
        inactive={!ready}
        onPress={ready ? onApply : undefined}
        style={styles.apply}
      />
    </Animated.View>
  );
}

const box = { borderWidth: outlineWidth, borderColor: palette.outline } as const;

const styles = StyleSheet.create({
  panel: { alignSelf: 'stretch', marginHorizontal: layout.gutter },
  panelContent: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  cancel: { flex: 1, minHeight: layout.actionBarHeight },
  apply: { flex: 1, minHeight: layout.actionBarHeight },
  blindBar: { paddingHorizontal: layout.gutter, paddingTop: spacing.sm, gap: spacing.sm },
  blindRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  blindInfo: { flex: 1 },
  blindPlate: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: touchTarget - 2 * outlineWidth,
    paddingVertical: spacing.xxs,
  },
  blindName: { flex: 1, paddingLeft: spacing.xxs },
  money: { marginRight: spacing.xs },
  bossChip: {
    ...box,
    alignSelf: 'flex-start',
    backgroundColor: palette.red,
    boxShadow: shadows.small,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingRight: spacing.sm,
  },
  bossRule: { flexShrink: 1 },
  score: { marginHorizontal: layout.gutter, marginTop: spacing.sm },
  scoreContent: { gap: spacing.xs, paddingVertical: spacing.xs },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  track: { ...box, height: 14, backgroundColor: palette.night, overflow: 'hidden' },
  fill: { flex: 1, backgroundColor: palette.red, transformOrigin: 'left' },
  preview: { marginHorizontal: layout.gutter },
  // The same height with and without cards picked: the hand never jumps.
  previewContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 100,
    paddingVertical: spacing.xs,
  },
  handName: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
  },
  equation: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  factor: { ...box, flex: 1, boxShadow: shadows.small, paddingHorizontal: spacing.sm },
  chips: { backgroundColor: palette.turquoise },
  mult: { backgroundColor: palette.red },
  playLimit: { alignSelf: 'center', backgroundColor: palette.night, marginBottom: spacing.sm },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: layout.gutter,
    paddingBottom: spacing.sm,
  },
  discard: { flex: 1, minHeight: layout.actionBarHeight },
  play: { flex: 1, minHeight: layout.actionBarHeight },
});
