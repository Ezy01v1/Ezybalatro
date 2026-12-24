import { pixelScene, type PaletteColor, type PixelDrawing } from '@/components/shared/pixel-art';

/** Pixel art of the table screens (docs/design/pixel-art, screens 27 to 35). */

const face = (skin: PaletteColor, rows: string[]): PixelDrawing => {
  const all: PixelDrawing['colors'] = { x: skin, o: 'outline', w: 'cream', g: 'gold', r: 'red' };
  const used = new Set(rows.join(''));
  return { rows, colors: Object.fromEntries(Object.entries(all).filter(([k]) => used.has(k))) };
};

/** The six players of the fair, on an 8×8 grid. One per seat, so nobody shares it at a table. */
export const AVATARS: readonly PixelDrawing[] = [
  // Chick
  face('gold', [
    '..xxxx..',
    '.xxxxxx.',
    'xxxxxxxx',
    'xoxxxxox',
    'xxxrrxxx',
    'xxxrrxxx',
    'xxxxxxxx',
    '.xxxxxx.',
  ]),
  // Fox
  face('orange', [
    'x......x',
    'xx....xx',
    'xxxxxxxx',
    'xoxxxxox',
    'xxxxxxxx',
    'wwxxxxww',
    '.wwooww.',
    '..wwww..',
  ]),
  // Frog
  face('green', [
    '.ww..ww.',
    'xwoxxowx',
    'xxxxxxxx',
    'xxxxxxxx',
    'xrrrrrrx',
    'xxxxxxxx',
    'xxxxxxxx',
    '.xxxxxx.',
  ]),
  // Bear
  face('blue', [
    'xx....xx',
    'xxxxxxxx',
    'xxxxxxxx',
    'xoxxxxox',
    'xxxwwxxx',
    'xxwoowxx',
    'xxxwwxxx',
    '.xxxxxx.',
  ]),
  // Owl
  face('lilac', [
    'x......x',
    'xxxxxxxx',
    'xwwxxwwx',
    'xwoxxowx',
    'xxxggxxx',
    'xxxggxxx',
    'xxxxxxxx',
    '.xxxxxx.',
  ]),
  // Parrot
  face('red', [
    '...xx...',
    '.xxxxxx.',
    'xxxxxxxx',
    'xwoxxowx',
    'xxggggxx',
    'xxggggxx',
    'xxxggxxx',
    '.xxxxxx.',
  ]),
];

/** Two stacked chips, on an 8×8 grid. */
export const CHIPS: PixelDrawing = {
  rows: [
    '........',
    '.gggggg.',
    '.cggggc.',
    '.bbbbbb.',
    '.rrrrrr.',
    '.crrrrc.',
    '.rrrrrr.',
    '........',
  ],
  colors: { g: 'gold', c: 'cream', b: 'goldDark', r: 'red' },
};

/** Signal bars crossed out: the player has no connection. */
export const NO_SIGNAL: PixelDrawing = {
  rows: ['r....l.', '.r...l.', '..rl.l.', '...r.l.', '.l.lrl.', '.l.l.r.', '.l.l.lr'],
  colors: { r: 'red', l: 'lilac' },
};

export const MENU: PixelDrawing = {
  rows: [
    'cccccccccc',
    'cccccccccc',
    '..........',
    'cccccccccc',
    'cccccccccc',
    '..........',
    'cccccccccc',
    'cccccccccc',
  ],
  colors: { c: 'cream' },
};

/** The waiter of the fair sets the table while the server answers. */
export const WAITER = pixelScene(40, 30, [
  // Night: stars, a tent and the wheel far away.
  ['lilac', 5, 2, 1, 1],
  ['lilac', 14, 4, 1, 1],
  ['cream', 24, 1, 1, 1],
  ['lilac', 38, 3, 1, 1],
  ['plum', 1, 9, 12, 9],
  ['plumHigh', 3, 7, 8, 2],
  ['plumHigh', 6, 5, 2, 2],
  ['plum', 26, 4, 10, 1],
  ['plum', 26, 13, 10, 1],
  ['plum', 25, 5, 1, 8],
  ['plum', 36, 5, 1, 8],
  ['plumHigh', 26, 9, 10, 1],
  ['plumHigh', 31, 5, 1, 13],
  ['tealDeep', 0, 18, 40, 12],
  // Waiter
  ['gold', 7, 6, 2, 1],
  ['goldDark', 7, 7, 1, 1],
  ['outline', 4, 8, 7, 5],
  ['teal', 5, 9, 5, 3],
  ['cream', 5, 9, 2, 1],
  ['cream', 8, 9, 2, 1],
  ['red', 7, 11, 1, 1],
  ['outline', 4, 13, 7, 8],
  ['turquoise', 5, 14, 5, 6],
  ['cream', 6, 15, 3, 2],
  ['gold', 2, 16, 2, 1],
  ['gold', 11, 16, 5, 1],
  ['cream', 13, 15, 2, 1],
  ['outline', 5, 21, 2, 4],
  ['outline', 8, 21, 2, 4],
  ['goldDark', 4, 25, 3, 1],
  ['goldDark', 8, 25, 3, 1],
  // Table and chairs
  ['goldDark', 20, 14, 4, 3],
  ['goldDark', 29, 14, 4, 3],
  ['goldDark', 24, 26, 5, 2],
  ['goldDark', 36, 19, 3, 4],
  ['outline', 17, 17, 19, 9],
  ['goldDark', 18, 18, 17, 7],
  ['teal', 19, 19, 15, 5],
  ['cream', 18, 18, 1, 1],
  ['cream', 34, 18, 1, 1],
  ['cream', 18, 24, 1, 1],
  ['cream', 34, 24, 1, 1],
]);

/** A stall with the shutter down. */
export const CLOSED_STALL = pixelScene(40, 30, [
  ['lilac', 4, 3, 1, 1],
  ['cream', 19, 1, 1, 1],
  ['lilac', 35, 4, 1, 1],
  ['tealDeep', 0, 24, 40, 6],
  ['outline', 5, 5, 24, 19],
  ['cream', 6, 6, 22, 3],
  ['red', 6, 6, 4, 3],
  ['red', 14, 6, 4, 3],
  ['red', 22, 6, 4, 3],
  ['teal', 7, 10, 20, 13],
  ['tealDeep', 7, 12, 20, 1],
  ['tealDeep', 7, 14, 20, 1],
  ['tealDeep', 7, 16, 20, 1],
  ['tealDeep', 7, 18, 20, 1],
  ['tealDeep', 7, 20, 20, 1],
  ['lilac', 16, 18, 2, 1],
  ['gold', 15, 19, 4, 3],
  ['outline', 17, 20, 1, 1],
  // A stool
  ['paper', 32, 14, 6, 2],
  ['goldDark', 32, 16, 1, 9],
  ['goldDark', 37, 16, 1, 9],
  ['goldDark', 33, 20, 4, 1],
]);

/** The cable of the fair lights, unplugged. */
export const UNPLUGGED = pixelScene(40, 14, [
  ['lilac', 2, 3, 5, 1],
  ['lilac', 7, 4, 5, 1],
  ['lilac', 12, 5, 5, 1],
  ['lilac', 17, 6, 2, 1],
  ['plumHigh', 4, 4, 2, 2],
  ['turquoise', 4, 6, 2, 2],
  ['plumHigh', 9, 5, 2, 2],
  ['red', 9, 7, 2, 2],
  ['plumHigh', 14, 6, 2, 2],
  ['gold', 14, 8, 2, 2],
  ['orange', 20, 4, 1, 1],
  ['gold', 21, 7, 1, 1],
  ['orange', 20, 9, 1, 1],
  ['lilac', 23, 7, 5, 1],
  ['teal', 28, 4, 5, 7],
  ['turquoise', 29, 5, 3, 5],
  ['cream', 33, 5, 4, 1],
  ['cream', 33, 9, 4, 1],
]);

/** An open door: leaving the table. */
export const DOOR = pixelScene(16, 16, [
  ['goldDark', 2, 1, 9, 14],
  ['outline', 3, 2, 7, 13],
  ['red', 3, 2, 4, 13],
  ['gold', 5, 8, 1, 2],
  ['cream', 11, 7, 3, 2],
  ['cream', 12, 5, 1, 6],
  ['cream', 13, 6, 1, 4],
]);

/** A bag of chips: what you take home. */
export const CHIP_BAG = pixelScene(16, 16, [
  ['goldDark', 5, 1, 6, 2],
  ['gold', 4, 3, 8, 1],
  ['goldDark', 3, 4, 10, 1],
  ['goldDark', 2, 5, 12, 9],
  ['paper', 3, 5, 10, 8],
  ['teal', 5, 7, 6, 4],
  ['turquoise', 6, 8, 4, 2],
  ['cream', 7, 8, 2, 2],
]);

/** The table is open on another phone. */
export const OTHER_PHONE = pixelScene(16, 16, [
  ['lilac', 1, 2, 6, 11],
  ['plumHigh', 2, 3, 4, 8],
  ['turquoise', 8, 3, 7, 12],
  ['outline', 9, 4, 5, 9],
  ['teal', 9, 6, 5, 4],
  ['gold', 11, 7, 1, 2],
  ['cream', 11, 14, 1, 1],
]);
