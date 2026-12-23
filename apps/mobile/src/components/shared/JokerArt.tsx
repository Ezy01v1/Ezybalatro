import { memo } from 'react';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme/tokens';
import { JOKER_ART, type ArtTone } from './joker-drawings';

const TONES: Record<ArtTone, string> = {
  brass: colors.primary,
  gold: colors.money,
  ivory: colors.card.face,
  teal: colors.chips,
  coral: colors.mult,
  muted: colors.muted,
  dark: colors.bg,
};

/** The illustration of a joker. Decorative: the name is always written next to it. */
function JokerArtComponent({ jokerId, size }: { jokerId: string; size: number }) {
  const shapes = JOKER_ART[jokerId];
  if (!shapes) return null;
  return (
    <Svg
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

export const JokerArt = memo(JokerArtComponent);
