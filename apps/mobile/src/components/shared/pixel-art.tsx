import { memo } from 'react';
import Svg, { Path } from 'react-native-svg';
import { palette } from '@/theme/tokens';

export type PaletteColor = keyof typeof palette;

/** A drawing on a pixel grid: one string per row, one letter per pixel, "." is transparent. */
export interface PixelDrawing {
  readonly rows: readonly string[];
  readonly colors: Readonly<Record<string, PaletteColor>>;
}

/** The pixels of one letter as a single path: equal runs of consecutive rows become one box. */
export function pixelPath(rows: readonly string[], letter: string): string {
  const boxes: { x: number; y: number; w: number; h: number }[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== letter) continue;
      const start = x;
      while (row[x + 1] === letter) x++;
      const w = x + 1 - start;
      const above = boxes.find((b) => b.x === start && b.w === w && b.y + b.h === y);
      if (above) above.h++;
      else boxes.push({ x: start, y, w, h: 1 });
    }
  });
  return boxes.map((b) => `M${b.x} ${b.y}h${b.w}v${b.h}h${-b.w}z`).join('');
}

/** Decorative: whoever uses it writes or announces what it is. Sizes should be multiples of the grid. */
function PixelArtComponent({
  drawing,
  width,
  opacity,
  testID,
}: {
  drawing: PixelDrawing;
  width: number;
  opacity?: number;
  testID?: string;
}) {
  const w = drawing.rows[0]!.length;
  const h = drawing.rows.length;
  return (
    <Svg
      testID={testID}
      width={width}
      height={(width * h) / w}
      viewBox={`0 0 ${w} ${h}`}
      opacity={opacity}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Object.entries(drawing.colors).map(([letter, color]) => (
        <Path key={letter} d={pixelPath(drawing.rows, letter)} fill={palette[color]} />
      ))}
    </Svg>
  );
}

export const PixelArt = memo(PixelArtComponent);
