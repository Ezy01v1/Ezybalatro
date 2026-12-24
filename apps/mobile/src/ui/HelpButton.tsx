import { Pressable, StyleSheet } from 'react-native';
import { es } from '@/i18n/es';
import { colors, layout, radii } from '@/theme/tokens';
import { Text } from './primitives';

const SIZE = 32;

/** Round "?" that opens the help. Small on screen; the touch area reaches 48 px. */
export function HelpButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      testID="help-button"
      accessibilityRole="button"
      accessibilityLabel={es.help.open}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text variant="bodyMedium" tone="primary" maxFontSizeMultiplier={layout.fixedBoxFontScale}>
        {es.help.openGlyph}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.secondaryPressed },
});
