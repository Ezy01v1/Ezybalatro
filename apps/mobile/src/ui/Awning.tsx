import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { outlineWidth, palette } from '@/theme/tokens';

const STRIPE = 20;
const BULB_GAP = 44;
const BULBS = [palette.gold, palette.turquoise, palette.red] as const;

/** The striped awning of a fair stall, with its string of lights. Decorative. */
export function Awning() {
  const { width } = useWindowDimensions();
  const count = (step: number) => Array.from({ length: Math.ceil(width / step) }, (_, i) => i);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.stripes}>
        {count(STRIPE).map((i) => (
          <View
            key={i}
            style={[styles.stripe, { backgroundColor: i % 2 ? palette.red : palette.cream }]}
          />
        ))}
      </View>
      <View style={styles.lights}>
        {count(BULB_GAP).map((i) => (
          <View key={i} style={[styles.bulb, { backgroundColor: BULBS[i % BULBS.length] }]} />
        ))}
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
    height: 16,
    overflow: 'hidden',
    backgroundColor: palette.night,
    borderColor: palette.outline,
    borderTopWidth: outlineWidth,
    borderBottomWidth: outlineWidth,
  },
  bulb: { width: 6, height: 6 },
});
