import type { PaletteColor, PixelDrawing } from './pixel-art';

/**
 * Pixel art of consumables, packs and the voucher (docs/design/pixel-art, sheet c6), on a 16×16
 * grid: use sizes that are multiples of 16.
 */
const draw = (colors: PixelDrawing['colors'], rows: string[]): PixelDrawing => ({ rows, colors });

/** An open book: levels up a hand. */
const STUDY = draw({ b: 'goldDark', c: 'cream', p: 'paper', t: 'teal', q: 'turquoise', r: 'red' }, [
  '................',
  '................',
  '.bbbbbbbbbbbbbb.',
  '.bcccccbbpppppb.',
  '.bctttcbbprrppb.',
  '.bcccccbbprrppb.',
  '.bcttccbbpppppb.',
  '.bcccccbbptttpb.',
  '.bcqqqcbbpppppb.',
  '.bcqqqcbbpttppb.',
  '.bcqqqcbbpppppb.',
  '.bcccccbbpppppb.',
  '.bbbbbbbbbbbbbb.',
  '........rr......',
  '........rr......',
  '................',
]);

/** Hammer and anvil: enhances cards. */
const UPGRADE = draw(
  { l: 'lilac', c: 'cream', b: 'goldDark', g: 'gold', t: 'teal', q: 'turquoise' },
  [
    '................',
    '....cccccccc....',
    '....llllllll....',
    '....llllllll....',
    '.......bb.......',
    '..g....bb....g..',
    '.......bb.......',
    '....g..bb..g....',
    '.......bb.......',
    '................',
    '..qqqqqqqqqqqq..',
    '..tttttttttttt..',
    '..tcttttttttct..',
    '....tttttttt....',
    '..tttttttttttt..',
    '................',
  ],
);

/** Ink bottle: the drop on the label has the color of the suit it paints. */
const ink = (suit: PaletteColor) =>
  draw({ b: 'goldDark', t: 'teal', q: 'turquoise', p: 'plumHigh', c: 'cream', s: suit }, [
    '................',
    '......bbbb......',
    '......bbbb......',
    '.....qqqqqq.....',
    '.....tttttt.....',
    '...pppppppppp...',
    '...pppppppppp...',
    '...pqccccccpp...',
    '...pqccssccpp...',
    '...pqcsssscpp...',
    '...pqcsssscpp...',
    '...pqccssccpp...',
    '...pqccccccpp...',
    '...pppppppppp...',
    '...pppppppppp...',
    '................',
  ]);

/** A ladder to the sun: raises the rank. */
const ASCEND = draw({ g: 'gold', c: 'cream', b: 'goldDark' }, [
  '.......gg.......',
  '.....g.gg.g.....',
  '......gggg......',
  '....gggccggg....',
  '......gggg......',
  '.....g.gg.g.....',
  '....b..gg..b....',
  '....b......b....',
  '....bggggggb....',
  '....b......b....',
  '....bggggggb....',
  '....b......b....',
  '....bggggggb....',
  '....b......b....',
  '....bggggggb....',
  '....b......b....',
]);

/** A press over a torn card: destroys it. */
const SCRAP = draw({ l: 'lilac', c: 'cream', r: 'red', p: 'plumHigh', o: 'orange' }, [
  '................',
  '......cccc......',
  '.......ll.......',
  '.......ll.......',
  '..cccccccccccc..',
  '..llllllllllll..',
  '................',
  '....ccc.cccc....',
  '.o..crr.rrcc..o.',
  '....ccr.rrcc....',
  '....ccc.cccc....',
  '................',
  '..llllllllllll..',
  '..pppppppppppp..',
  '...o...r....o...',
  '................',
]);

/** Two equal cards: copies one. */
const TWIN = draw({ c: 'cream', r: 'red', q: 'turquoise' }, [
  '........q.......',
  '........q.......',
  '.cccccc.q.......',
  '.cccccc.q.......',
  '.ccrrcc.q.......',
  '.crrrrc.q.cccccc',
  '.ccrrcc.q.cccccc',
  '.cccccc.q.ccrrcc',
  '.cccccc.q.crrrrc',
  '........q.ccrrcc',
  '........q.cccccc',
  '........q.cccccc',
  '........q.......',
  '........q.......',
  '........q.......',
  '................',
]);

/** The packs share the wrapper; the picture in the window says what is inside. */
const PACK_JOKER = draw(
  { l: 'lilac', c: 'cream', p: 'plumHigh', g: 'gold', r: 'red', q: 'turquoise', n: 'night' },
  [
    '..llllllllllll..',
    '..lclclclclclc..',
    '..pppppppppppp..',
    '..pggggggggggp..',
    '..pgnnnnnnnngp..',
    '..pgnrnqqnrngp..',
    '..pgnrnqqnrngp..',
    '..pgnrrqqrrngp..',
    '..pgnggggggngp..',
    '..pgnggggggngp..',
    '..pgnnnnnnnngp..',
    '..pggggggggggp..',
    '..pppppppppppp..',
    '..pppppppppppp..',
    '..lclclclclclc..',
    '..llllllllllll..',
  ],
);
const PACK_CONSUMABLE = draw(
  { l: 'lilac', c: 'cream', t: 'teal', q: 'turquoise', n: 'tealDeep', g: 'gold' },
  [
    '..llllllllllll..',
    '..lclclclclclc..',
    '..tttttttttttt..',
    '..tqqqqqqqqqqt..',
    '..tqnnnccnnnqt..',
    '..tqnnnccnnnqt..',
    '..tqnnggggnnqt..',
    '..tqccgccgccqt..',
    '..tqccgccgccqt..',
    '..tqnnggggnnqt..',
    '..tqnnnccnnnqt..',
    '..tqqqqqqqqqqt..',
    '..tttttttttttt..',
    '..tttttttttttt..',
    '..lclclclclclc..',
    '..llllllllllll..',
  ],
);
const PACK_CARD = draw({ l: 'lilac', c: 'cream', r: 'red', o: 'orange', n: 'outline' }, [
  '..llllllllllll..',
  '..lclclclclclc..',
  '..rrrrrrrrrrrr..',
  '..orccccccccrr..',
  '..orcnnnnnncrr..',
  '..orcnccccncrr..',
  '..orcncrrcncrr..',
  '..orcnrrrrncrr..',
  '..orcnrrrrncrr..',
  '..orcncrrcncrr..',
  '..orcnccccncrr..',
  '..orcnnnnnncrr..',
  '..orccccccccrr..',
  '..rrrrrrrrrrrr..',
  '..lclclclclclc..',
  '..llllllllllll..',
]);

/** A fair ticket: a permanent improvement. */
export const VOUCHER_DRAWING = draw({ g: 'gold', c: 'cream', r: 'red', t: 'teal', b: 'goldDark' }, [
  '................',
  '................',
  '................',
  'gggggggggggggggg',
  'gccccccccccbcccg',
  'gcrrrrcbbbccrrcg',
  'gcrggrcccccbrrcg',
  '.crggrcttcccccc.',
  '.crrrrcccccbccc.',
  'gcccccccccccrrcg',
  'gcbbbbbbbccbrrcg',
  'gccccccccccccccg',
  'gggggggggggggggg',
  '................',
  '................',
  '................',
]);

/** What flies out of a pack when it is torn open: goes right over its drawing. */
export const BURST_DRAWING = draw({ g: 'gold', q: 'turquoise', c: 'cream' }, [
  '......c..........c......',
  '...........gg...........',
  '...gg...qq.gg.qq...gg...',
  '........qq.gg.qq........',
  '.qq.....qq.gg.qq.....qq.',
]);

const CONSUMABLES: Record<string, PixelDrawing> = {
  paint_s: ink('outline'),
  paint_h: ink('red'),
  paint_d: ink('blue'),
  paint_c: ink('green'),
  elevate: ASCEND,
  scrap: SCRAP,
  twin: TWIN,
};

/** The wax of each seal, on the card and on the stamp that puts it. */
const SEAL_COLOR: Record<string, PaletteColor> = {
  gold: 'gold',
  echo: 'turquoise',
  swap: 'orange',
  study: 'lilac',
};
/** What tells the seals apart without color, 5×5, pressed on the wax. */
const SEAL_SIGN: Record<string, string[]> = {
  gold: ['.kkkk', 'k....', '.kkk.', '....k', 'kkkk.'],
  echo: ['.kkk.', 'k...k', 'k.k.k', 'k...k', '.kkk.'],
  swap: ['...k.', 'kkkkk', '.....', 'kkkkk', '.k...'],
  study: ['..k..', '.kkk.', 'k.k.k', '..k..', '..k..'],
};
const WAX = [
  '..sssss..',
  '.sssssss.',
  'sssssssss',
  'sssssssss',
  'sssssssss',
  'sssssssss',
  'sssssssss',
  '.sssssss.',
  '..sssss..',
];

/** A blob of wax with its sign, on a 9×9 grid. Null for an unknown seal. */
export function sealDrawing(seal: string): PixelDrawing | null {
  const color = SEAL_COLOR[seal];
  const sign = SEAL_SIGN[seal];
  if (!color || !sign) return null;
  const rows = WAX.map((row, y) =>
    [...row].map((s, x) => (sign[y - 2]?.[x - 2] === 'k' ? 'k' : s)).join(''),
  );
  return draw({ s: color, k: 'outline' }, rows);
}

/** A hand stamp over fresh wax of the color of its seal. */
const stamp = (seal: string) =>
  draw({ b: 'goldDark', g: 'gold', p: 'paper', s: SEAL_COLOR[seal]! }, [
    '................',
    '......bbbb......',
    '.....bbbbbb.....',
    '.....bbbbbb.....',
    '......bbbb......',
    '.......bb.......',
    '.......bb.......',
    '......bbbb......',
    '....gggggggg....',
    '....gggggggg....',
    '................',
    '....ssssssss....',
    '...ssssssssss...',
    '.pppssssssssppp.',
    '.pppppppppppppp.',
    '................',
  ]);

/** Every study shares the book and every card enhancement the anvil: the name tells them apart. */
export const consumableDrawing = (id: string): PixelDrawing =>
  id.startsWith('study_')
    ? STUDY
    : id.startsWith('stamp_')
      ? stamp(id.slice('stamp_'.length))
      : (CONSUMABLES[id] ?? UPGRADE);

const PACKS: Record<string, PixelDrawing> = {
  pack_joker: PACK_JOKER,
  pack_consumable: PACK_CONSUMABLE,
  pack_card: PACK_CARD,
  midnight_pass: draw({ g: 'gold', u: 'plum', c: 'cream', v: 'plumHigh' }, [
    '................',
    '................',
    '................',
    '..gggggggggggg..',
    '.guvcvuuuuuuuvg.',
    '.guvuuuccuuuvug.',
    '.guuucccuuuuuug.',
    '..guccccuuuvug..',
    '..gucccccuuuug..',
    '.guuuccccuuuuug.',
    '.gvuvuuuuvcvuug.',
    '.guuuuuuuuvuuug.',
    '..gggggggggggg..',
    '................',
    '................',
    '................',
  ]),
};
export const packDrawing = (id: string): PixelDrawing => PACKS[id] ?? PACK_CONSUMABLE;
