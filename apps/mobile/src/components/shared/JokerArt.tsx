import { memo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { palette } from '@/theme/tokens';
import { JOKER_ART, type ArtTone } from './joker-drawings';

const TONES: Record<ArtTone, string> = {
  brass: palette.orange,
  gold: palette.gold,
  ivory: palette.cream,
  teal: palette.turquoise,
  coral: palette.red,
  muted: palette.lilac,
  dark: palette.night,
};

/** The illustration of a joker. Decorative: the name is always written next to it.
 * The drawings are light shapes, so they bring their own dark window (like the cards of the design). */
function JokerArtComponent({ jokerId, size }: { jokerId: string; size: number }) {
  const shapes = JOKER_ART[jokerId];
  if (!shapes) return null;
  return (
    <Svg
      style={styles.window}
      testID={`joker-art-${jokerId}`}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {shapes.map((shape, i) => (
        <Path
          key={i}
          d={shape.d}
          transform={shape.transform}
          fill={shape.line === undefined ? TONES[shape.tone] : 'none'}
          stroke={shape.line === undefined ? undefined : TONES[shape.tone]}
          strokeWidth={shape.line}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({ window: { backgroundColor: palette.night } });

export const JokerArt = memo(JokerArtComponent);
