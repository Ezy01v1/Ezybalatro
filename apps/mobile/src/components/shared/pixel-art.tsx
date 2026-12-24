import { memo } from 'react';
import Svg, { Path } from 'react-native-svg';
import { palette } from '@/theme/tokens';

export type PaletteColor = keyof typeof palette;

/** A drawing on a pixel grid: one string per row, one letter per pixel, "." is transparent. */
export interface PixelDrawing {
  readonly rows: readonly string[];
  readonly colors: Readonly<Record<string, PaletteColor>>;
}

type Box = readonly [color: PaletteColor, x: number, y: number, w: number, h: number];

/** A bigger drawing, painted box by box: the last one goes on top. */
export function pixelScene(width: number, height: number, boxes: readonly Box[]): PixelDrawing {
  const grid = Array.from({ length: height }, () => Array<string>(width).fill('.'));
  const letters = new Map<PaletteColor, string>();
  for (const [color, x, y, w, h] of boxes) {
    if (!letters.has(color)) letters.set(color, String.fromCharCode(97 + letters.size));
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) grid[j]![i] = letters.get(color)!;
  }
  return {
    rows: grid.map((row) => row.join('')),
    colors: Object.fromEntries([...letters].map(([color, letter]) => [letter, color])),
  };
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
