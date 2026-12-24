import type { RunState } from '@naipes/engine';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, ZoomIn, useReducedMotion } from 'react-native-reanimated';
import { consumableDrawing } from '@/components/shared/item-drawings';
import { PixelArt } from '@/components/shared/pixel-art';
import { es, CONSUMABLE_TEXTS } from '@/i18n/es';
import { layout, motion, outlineWidth, palette, shadows, spacing } from '@/theme/tokens';
import { Text } from '@/ui/primitives';
import { SurfaceContext } from '@/ui/surface';

export interface ConsumableTrayProps {
  run: RunState;
  onPress: (instanceId: string) => void;
  /** `compact` in the blind tool row, `wide` in the shop. */
  variant?: 'compact' | 'wide';
  /** Nothing responds (hand being scored, blind beaten, picking cards). */
  disabled?: boolean;
  /** The consumable being used (card-picking mode): highlighted, the rest dimmed. */
  activeId?: string | null;
}

const textFor = (consumableId: string) =>
  CONSUMABLE_TEXTS[consumableId] ?? {
    name: consumableId,
    kind: '',
    short: consumableId,
    description: '',
  };

/**
 * The consumable inventory as fixed horizontal "tickets", always showing every slot.
 * Jokers are tall cards in their own row; these are short and wide so they never get mixed up.
 */
export function ConsumableTray({
  run,
  onPress,
  variant = 'compact',
  disabled = false,
  activeId = null,
}: ConsumableTrayProps) {
  const reduced = useReducedMotion();
  const wide = variant === 'wide';
  const slots = Array.from({ length: run.config.consumableSlots }, (_, i) => run.consumables[i]);
  // A third slot leaves no room for the picture: only the name.
  const narrow = wide && slots.length > 2;
  return (
    <View
      style={[styles.tray, !wide && styles.trayCompact]}
      testID="consumable-tray"
      accessibilityLabel={es.consumables.trayLabel}
    >
      {slots.map((instance, i) => {
        const n = i + 1;
        const box = [
          styles.slot,
          wide ? styles.slotWide : styles.slotCompact,
          narrow && styles.slotNarrow,
        ];
        if (!instance) {
          return (
            <View key={`empty-${n}`} style={styles.entering}>
              <View
                testID={`consumable-slot-${n}`}
                accessible
                accessibilityLabel={es.consumables.emptySlot}
                style={[...box, styles.slotEmpty, disabled && styles.dimmed]}
              >
                <Text
                  variant="caption"
                  tone="muted"
                  center
                  numberOfLines={wide ? 2 : 1}
                  maxFontSizeMultiplier={layout.fixedBoxFontScale}
                >
                  {wide ? es.consumables.emptyWide : es.consumables.emptyShort}
                </Text>
              </View>
            </View>
          );
        }
        const text = textFor(instance.consumableId);
        const active = instance.instanceId === activeId;
        const off = disabled || active;
        return (
          <Animated.View
            key={instance.instanceId}
            style={styles.entering}
            entering={
              !wide
                ? undefined
                : reduced
                  ? FadeIn.duration(motion.duration.fast)
                  : ZoomIn.duration(motion.duration.base)
                      .easing(Easing.bezier(...motion.easing.out))
                      .withInitialValues({ transform: [{ scale: 0.9 }] })
            }
          >
            <Pressable
              testID={`consumable-slot-${n}`}
              accessibilityRole="button"
              accessibilityLabel={`${text.name}: ${text.description}`}
              accessibilityHint={
                disabled ? es.consumables.slotInactiveHint : es.consumables.slotHint
              }
              accessibilityState={{ disabled: off, selected: active }}
              onPress={off ? undefined : () => onPress(instance.instanceId)}
              style={[
                ...box,
                styles.slotFull,
                active && styles.slotActive,
                disabled && !active && styles.dimmed,
              ]}
            >
              <SurfaceContext value="paper">
                {wide ? (
                  <View style={styles.ticket}>
                    {!narrow ? (
                      <PixelArt drawing={consumableDrawing(instance.consumableId)} width={16} />
                    ) : null}
                    <Text
                      variant="caption"
                      center
                      numberOfLines={3}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      maxFontSizeMultiplier={layout.fixedBoxFontScale}
                      style={styles.name}
                    >
                      {text.name}
                    </Text>
                  </View>
                ) : (
                  <>
                    <Text
                      variant="caption"
                      tone="muted"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      maxFontSizeMultiplier={layout.fixedBoxFontScale}
                    >
                      {text.kind}
                    </Text>
                    <Text
                      variant="caption"
                      tone="primary"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      maxFontSizeMultiplier={layout.fixedBoxFontScale}
                    >
                      {text.short}
                    </Text>
                  </>
                )}
              </SurfaceContext>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tray: { flexDirection: 'row', gap: spacing.xs },
  // In the blind tool row the tray takes whatever width Ordenar and the deck counter leave.
  trayCompact: { flex: 1 },
  entering: { flex: 1, minWidth: layout.consumableSlot.minWidth },
  slot: {
    minWidth: layout.consumableSlot.minWidth,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    borderWidth: outlineWidth,
  },
  slotCompact: { height: layout.consumableSlot.height, alignItems: 'center' },
  slotWide: { height: layout.consumableSlot.heightWide },
  ticket: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  name: { flex: 1, fontSize: 14, lineHeight: 14 },
  slotNarrow: { paddingHorizontal: spacing.xxs },
  slotFull: {
    backgroundColor: palette.cream,
    borderColor: palette.outline,
    boxShadow: shadows.small,
  },
  slotEmpty: {
    alignItems: 'center',
    borderStyle: 'dashed',
    borderColor: palette.lilac,
    backgroundColor: palette.night,
  },
  slotActive: { borderColor: palette.gold },
  dimmed: { opacity: 0.45 },
});
