import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { outlineWidth, palette } from '@/theme/tokens';

const STRIPE = 20;
const BULB_GAP = 44;
const BULBS = [palette.gold, palette.turquoise, palette.red] as const;

const count = (width: number, step: number) =>
  Array.from({ length: Math.ceil(width / step) }, (_, i) => i);

/** A string of fair lights across the screen. Decorative. */
export function Lights() {
  const { width } = useWindowDimensions();
  return (
    <View
      style={styles.lights}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {count(width, BULB_GAP).map((i) => (
        <View key={i} style={[styles.bulb, { backgroundColor: BULBS[i % BULBS.length] }]} />
      ))}
    </View>
  );
}

/** The striped awning of a fair stall, with its string of lights. Decorative. */
export function Awning() {
  const { width } = useWindowDimensions();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.stripes}>
        {count(width, STRIPE).map((i) => (
          <View
            key={i}
            style={[styles.stripe, { backgroundColor: i % 2 ? palette.red : palette.cream }]}
          />
        ))}
      </View>
      <View style={styles.rope}>
        <Lights />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stripes: { flexDirection: 'row', height: 16, overflow: 'hidden' },
  stripe: { width: STRIPE, height: 16 },
  lights: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    height: 12,
    overflow: 'hidden',
  },
  rope: {
    backgroundColor: palette.night,
    borderColor: palette.outline,
    borderTopWidth: outlineWidth,
    borderBottomWidth: outlineWidth,
  },
  bulb: { width: 6, height: 6 },
});
