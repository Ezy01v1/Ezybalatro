import { StyleSheet, View } from 'react-native';
import { outlineWidth, palette } from '@/theme/tokens';

/** The drawing of a switch. Whoever uses it is the pressable `switch`, with its label. */
export function PixelSwitch({ on }: { on: boolean }) {
  return (
    <View style={[styles.track, on && styles.trackOn]}>
      <View style={[styles.knob, on && styles.knobOn]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 48,
    height: 28,
    padding: 2,
    backgroundColor: palette.night,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
  },
  trackOn: { backgroundColor: palette.tealDeep, alignItems: 'flex-end' },
  knob: {
    width: 20,
    height: 20,
    backgroundColor: palette.lilac,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
  },
  knobOn: { backgroundColor: palette.turquoise },
});
