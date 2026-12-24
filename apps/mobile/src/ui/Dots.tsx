import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { palette, spacing } from '@/theme/tokens';

const COLORS = [palette.turquoise, palette.gold, palette.turquoise] as const;
const CYCLE_MS = 900;

/** Three squares that light up in turn while something is awaited (still with reduce motion). */
export function Dots({ color }: { color?: string }) {
  const reduced = useReducedMotion();
  const turn = useSharedValue(-1);
  useEffect(() => {
    if (reduced) return;
    turn.value = 0;
    turn.value = withRepeat(withTiming(3, { duration: CYCLE_MS, easing: Easing.linear }), -1);
  }, [turn, reduced]);
  return (
    <View
      style={styles.row}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {COLORS.map((own, i) => (
        <Dot key={i} index={i} turn={turn} color={color ?? own} />
      ))}
    </View>
  );
}

function Dot({ index, turn, color }: { index: number; turn: SharedValue<number>; color: string }) {
  const style = useAnimatedStyle(() => ({
    opacity: turn.value < 0 || Math.floor(turn.value) === index ? 1 : 0.35,
  }));
  return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  dot: { width: 8, height: 8 },
});
