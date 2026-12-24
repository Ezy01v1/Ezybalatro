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

/** Every study shares the book and every card enhancement the anvil: the name tells them apart. */
export const consumableDrawing = (id: string): PixelDrawing =>
  id.startsWith('study_') ? STUDY : (CONSUMABLES[id] ?? UPGRADE);

const PACKS: Record<string, PixelDrawing> = {
  pack_joker: PACK_JOKER,
  pack_consumable: PACK_CONSUMABLE,
  pack_card: PACK_CARD,
};
export const packDrawing = (id: string): PixelDrawing => PACKS[id] ?? PACK_CONSUMABLE;
