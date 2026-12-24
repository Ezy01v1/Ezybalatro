import type { Suit } from '@naipes/engine';
import Svg, { Path } from 'react-native-svg';
import glyphs from '@/theme/pixel-glyphs.json';
import { colors } from '@/theme/tokens';
import { pixelPath } from './pixel-art';

/**
 * Suits are drawn as vectors, never as text: Android renders "♦" and "♥" with the color emoji
 * font (always red), which breaks the 4-color deck (♦ must be blue). Found testing on a Galaxy A56.
 * They live on a 7×7 grid: sizes that are multiples of 7 look sharpest.
 */
const PATHS: Record<Suit, string> = {
  s: pixelPath(glyphs['♠'], '#'),
  h: pixelPath(glyphs['♥'], '#'),
  d: pixelPath(glyphs['♦'], '#'),
  c: pixelPath(glyphs['♣'], '#'),
};

export function SuitIcon({
  suit,
  size,
  color = colors.suit[suit],
  opacity,
}: {
  suit: Suit;
  size: number;
  color?: string;
  opacity?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 7 7"
      opacity={opacity}
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      <Path d={PATHS[suit]} fill={color} />
    </Svg>
  );
}
