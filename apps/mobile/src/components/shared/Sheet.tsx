import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors, layout, motion, outlineWidth, palette, shadows, spacing } from '@/theme/tokens';
import { es } from '@/i18n/es';
import { DecoRule, Text } from '@/ui/primitives';
import { SurfaceContext } from '@/ui/surface';

const noop = () => {};

/**
 * Bottom sheet over a dimmed backdrop. Tapping the backdrop closes it when `onClose` is given;
 * without it the sheet cannot be dismissed (the backdrop is hidden from screen readers and the
 * Android back button does nothing).
 */
export function Sheet({
  visible,
  title,
  children,
  onClose,
  art,
  testID,
  nativeGestures,
}: {
  visible: boolean;
  title: string;
  children: ReactNode;
  onClose?: () => void;
  /** Picture over the title, in the detail sheets. */
  art?: ReactNode;
  testID?: string;
  /** Android modals need their own root for Gesture Handler controls. */
  nativeGestures?: boolean;
}) {
  const Root = nativeGestures ? GestureHandlerRootView : View;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose ?? noop}
      statusBarTranslucent
    >
      <Root style={styles.root} testID={testID}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={!!onClose}
          accessibilityLabel={onClose ? es.game.close : undefined}
          importantForAccessibility={onClose ? 'auto' : 'no'}
          disabled={!onClose}
        >
          <Animated.View entering={FadeIn.duration(motion.duration.fast)} style={styles.backdrop} />
        </Pressable>
        <Animated.View
          entering={FadeIn.duration(motion.duration.fast)}
          style={styles.sheet}
          accessibilityViewIsModal
        >
          <SurfaceContext value="paper">
            {art ? (
              <>
                <View style={styles.handle} />
                {art}
              </>
            ) : null}
            <Text variant="display" center accessibilityRole="header">
              {title}
            </Text>
            {art ? null : <DecoRule />}
            {children}
          </SurfaceContext>
        </Animated.View>
      </Root>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: palette.cream,
    borderWidth: outlineWidth,
    borderColor: palette.goldDark,
    boxShadow: shadows.hard,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.xl,
    padding: layout.gutter,
    gap: spacing.md,
  },
  handle: { alignSelf: 'center', width: 48, height: 4, backgroundColor: palette.goldDark },
});
