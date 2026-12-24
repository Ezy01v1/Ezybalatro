import { PixelArt, type PixelDrawing } from './pixel-art';

/** The default card back, the jaguar, at its smallest (docs/design/pixel-art/reversos/jaguar-mini.svg). */
const JAGUAR_MINI: PixelDrawing = {
  rows: [
    'dddddddddd',
    'dnnnnnnnnd',
    'dngnnnngnd',
    'dnggggggnd',
    'dngnggngnd',
    'dnngccgnnd',
    'dnnnnnnnnd',
    'dnnnnnnnnd',
    'dnngccgnnd',
    'dngnggngnd',
    'dnggggggnd',
    'dngnnnngnd',
    'dnnnnnnnnd',
    'dddddddddd',
  ],
  colors: { d: 'goldDark', n: 'night', g: 'gold', c: 'cream' },
};

export function DeckIcon() {
  return <PixelArt drawing={JAGUAR_MINI} width={JAGUAR_MINI.rows[0]!.length} />;
}
