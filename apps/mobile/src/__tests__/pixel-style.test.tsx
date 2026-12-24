import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { pixelPath } from '@/components/shared/pixel-art';
import glyphs from '@/theme/pixel-glyphs.json';
import { fonts, palette } from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { Button, Text } from '@/ui/primitives';

/** No Node types in this app: just what the font check needs. */
const { readFileSync } = jest.requireActual<{
  readFileSync: (path: string) => {
    readUInt16BE: (at: number) => number;
    readUInt32BE: (at: number) => number;
    toString: (encoding: string, from: number, to: number) => string;
  };
}>('fs');

const color = (text: string) =>
  (StyleSheet.flatten(screen.getByText(text).props.style) as { color: string }).color;

describe('pixelPath', () => {
  it('joins equal runs of consecutive rows in one box', () => {
    expect(pixelPath(['##.', '##.', '..#'], '#')).toBe('M0 0h2v2h-2zM2 2h1v1h-1z');
  });

  it('only takes the pixels of its letter', () => {
    expect(pixelPath(['ab', 'ba'], 'b')).toBe('M1 0h1v1h-1zM0 1h1v1h-1z');
  });
});

describe('icon font', () => {
  it('has a glyph for each symbol of the drawings (regenerate it after editing them)', () => {
    const font = readFileSync('assets/fonts/NaipesIcons.ttf');
    const count = font.readUInt16BE(4);
    const table = Array.from({ length: count }, (_, i) => 12 + i * 16).find(
      (at) => font.toString('latin1', at, at + 4) === 'maxp',
    )!;
    const numGlyphs = font.readUInt16BE(font.readUInt32BE(table + 8) + 4);
    expect(numGlyphs).toBe(Object.keys(glyphs).length + 1); // + .notdef
  });

  it.each(Object.keys(glyphs))(
    'Text draws %s with it and leaves the rest alone',
    async (symbol) => {
      await render(<Text>{`Nada ${symbol}\uFE0E más`}</Text>);
      const node = screen.getByText(symbol, { exact: true });
      expect(StyleSheet.flatten(node.props.style)).toEqual({ fontFamily: fonts.icons });
      expect(screen.getByText(`Nada ${symbol} más`)).toBeTruthy();
    },
  );
});

describe('text on each surface', () => {
  it('drops the accents that cannot be read on tin or paper', async () => {
    await render(
      <>
        <Text tone="money">oscuro</Text>
        <Panel tone="tin">
          <Text tone="money">hojalata</Text>
        </Panel>
        <Panel tone="paper">
          <Text tone="money">papel</Text>
        </Panel>
      </>,
    );
    expect(color('oscuro')).toBe(palette.gold);
    expect(color('hojalata')).toBe(palette.cream);
    expect(color('papel')).toBe(palette.outline);
  });

  it('a ghost button keeps a visible edge on paper', async () => {
    await render(
      <Panel tone="cream">
        <Button testID="close" variant="ghost" label="Cerrar" />
      </Panel>,
    );
    const style = StyleSheet.flatten(screen.getByTestId('close').props.style) as {
      borderColor: string;
    };
    expect(style.borderColor).toBe(palette.outline);
  });
});
