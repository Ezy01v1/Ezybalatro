import type { PixelDrawing } from './pixel-art';

/**
 * Pixel art of the menu screens (docs/design/pixel-art, screens 17 to 26). Icons are 12×12 and
 * pictures 24×24 or smaller: use sizes that are multiples of the grid.
 */
const draw = (colors: PixelDrawing['colors'], rows: string[]): PixelDrawing => ({ rows, colors });

export const SPEAKER = draw({ c: 'cream', g: 'gold', b: 'goldDark', q: 'turquoise' }, [
  '............',
  '......gb....',
  '.....ggb....',
  '....gggb..q.',
  '.cccgggb....',
  '.cccgggb.qq.',
  '.cccgggb.qq.',
  '.cccgggb....',
  '....gggb..q.',
  '.....ggb....',
  '......gb....',
  '............',
]);

export const PHONE = draw({ o: 'outline', q: 'turquoise', c: 'cream' }, [
  '....oooo....',
  '...oooooo...',
  '...oqqqqo...',
  'c..oqqqqo..c',
  'cc.oqqqqo.cc',
  '.c.oqqqqo.c.',
  '.c.oqqqqo.c.',
  'cc.oqqqqo.cc',
  'c..oqqqqo..c',
  '...oooooo...',
  '...ooccoo...',
  '....oooo....',
]);

export const BOOK = draw({ o: 'outline', c: 'cream', g: 'gold' }, [
  '............',
  'oooooooooooo',
  'occcccoggggo',
  'ocooocoggggo',
  'occcccoggggo',
  'ocooocoggggo',
  'occcccoggggo',
  'ocooocoggggo',
  'occcccoggggo',
  'oooooooooooo',
  '............',
  '............',
]);

export const REPEAT = draw({ t: 'teal', r: 'red' }, [
  '............',
  '...tttttr...',
  '...tttttrr..',
  '.tt.....rrr.',
  '.tt.....rr..',
  '.tt.....r...',
  '...r.....tt.',
  '..rr.....tt.',
  '.rrr.....tt.',
  '..rrttttt...',
  '...rttttt...',
  '............',
]);

export const PERSON = draw({ o: 'outline', t: 'teal', q: 'turquoise' }, [
  '....oooo....',
  '....oqqo....',
  '....oqqo....',
  '....oooo....',
  '.....tt.....',
  '..oooooooo..',
  '..oqqqqqqo..',
  '..oqttttqo..',
  '..oqttttqo..',
  '..oqqqqqqo..',
  '..oooooooo..',
  '............',
]);

export const CHEVRON = draw({ o: 'outline' }, [
  'oo....',
  '.oo...',
  '..oo..',
  '...oo.',
  '..oo..',
  '.oo...',
  'oo....',
]);

/** Points at the hand in the tutorial. */
export const ARROW_DOWN = draw({ o: 'outline', g: 'gold' }, [
  '...oooo...',
  '...oggo...',
  '...oggo...',
  'oooggggooo',
  '.oggggggo.',
  '..oggggo..',
  '...oggo...',
  '....oo....',
]);

export const CARDS = draw({ c: 'cream', g: 'gold', o: 'outline' }, [
  'ccccccc.....',
  'ccccccc.....',
  'cc.gggggggg.',
  'cc.gggggggg.',
  'cc.ggoooogg.',
  'cc.ggoooogg.',
  'cc.ggoooogg.',
  'cc.ggoooogg.',
  'cc.ggoooogg.',
  '...gggggggg.',
  '...gggggggg.',
  '............',
]);

export const TROPHY = draw({ g: 'gold', b: 'goldDark', c: 'cream' }, [
  '............',
  '..gggggggg..',
  'gggcgggggggg',
  'g.gcgggggg.g',
  'g.gcgggggg.g',
  '.ggcggggggg.',
  '...gggggg...',
  '....gggg....',
  '.....bb.....',
  '.....bb.....',
  '...bbbbbb...',
  '...bbbbbb...',
]);

export const FLAME = draw({ r: 'red', o: 'orange', g: 'gold' }, [
  '.....r......',
  '.....rr.....',
  '....rrr..r..',
  '....rrrr.r..',
  '..r.roorrr..',
  '..rrroorrr..',
  '..rrooooorr.',
  '..rroggoorr.',
  '..rroggggor.',
  '..rrogggoor.',
  '...rroggorr.',
  '....rrrrrr..',
]);

export const FLAG = draw({ c: 'cream', q: 'turquoise', g: 'gold' }, [
  'c...........',
  'cqqqqqqqqqq.',
  'cqqqqqqqqqq.',
  'cqqqggqqqq..',
  'cqqqggqqq...',
  'cqqqqqqqqq..',
  'cqqqqqqqqqq.',
  'c...........',
  'c...........',
  'c...........',
  'c...........',
  'c...........',
]);

export const WARNING = draw({ o: 'outline', g: 'gold', r: 'red' }, [
  '......oo......',
  '......oo......',
  '.....oggo.....',
  '.....oggo.....',
  '....oggggo....',
  '....ogrrgo....',
  '...oggrrggo...',
  '...oggrrggo...',
  '..ogggrrgggo..',
  '..oggggggggo..',
  '.oggggrrggggo.',
  '.oggggggggggo.',
  'oooooooooooooo',
]);

/** A casino chip, on an 8×8 grid. */
export const CHIP = draw({ q: 'turquoise', t: 'teal', g: 'gold', c: 'cream' }, [
  '..qccq..',
  '.qttttq.',
  'qttggttq',
  'ctggggtc',
  'ctggggtc',
  'qttggttq',
  '.qttttq.',
  '..qccq..',
]);

/** The guide of the tutorial. */
export const PARROT = draw(
  { r: 'red', g: 'green', o: 'outline', b: 'gold', q: 'turquoise', c: 'cream' },
  [
    '................',
    '.....rrrr.......',
    '....rrrr........',
    '....ggggg.......',
    '...ggggggg......',
    '...gggccggbb....',
    '...gggcoggbbb...',
    '...ggggggg.bb...',
    '...qqqggg.......',
    '..qqqqqgg.......',
    '..qqrrrqg.......',
    '..qqrrrqq.......',
    '..qqqrrqq.......',
    '.q.qqqqq........',
    'q...b..b........',
    '....b..b........',
  ],
);

/** The avatar of the profile. */
export const HUMMINGBIRD = draw(
  { t: 'teal', q: 'turquoise', o: 'outline', g: 'gold', r: 'red', d: 'tealDeep', c: 'cream' },
  [
    '........................',
    '........................',
    '...qqqqqq...............',
    '....qqqqqqq.............',
    '.....qqqqqqq.tttt.......',
    '......tqqqqqttttttt.....',
    '.......tttqqttttcotggggg',
    '........ttttttttttt.....',
    '.........ttttrrrrt......',
    '.........tttqrrrr.......',
    '........tttqqqrr........',
    '........tttqqqq.........',
    '.......ttttqqq..........',
    '......dttttqq...........',
    '.....dddttt.............',
    '....qddd................',
    '...qqqd.................',
    '..qqqq..................',
    '..qq....................',
    '........................',
  ],
);

/** A seed packet whose plant gives a card. */
export const SEED_PACKET = draw(
  {
    b: 'goldDark',
    p: 'paper',
    c: 'cream',
    t: 'teal',
    g: 'gold',
    v: 'green',
    r: 'red',
    o: 'outline',
  },
  [
    '................oooooooo',
    '................occcccco',
    '..bbbbbbbbbbb...orrccrro',
    '..bbbbbbbbbbb...orrrrrro',
    '..ppppppppppp...ocrrrrco',
    '..pcccccccccp...occrrcco',
    '..pcccccccccp...occcccco',
    '..pcctttttccp...occcccco',
    '..pcttgggttcp...oooooooo',
    '..pctgggggtcp.......v...',
    '..pctgggggtcp....vv.v...',
    '..pcttgggttcp.....vvv...',
    '..pcctttttccp.......v.vv',
    '..pcccccccccp.......vvv.',
    '..pcccvvvcccp.......v...',
    '..pccccvccccp.......v...',
    '..pcccccccccp..bbbbbbbbb',
    '..ppppppppppp..bbbbbbbbb',
    '..ppppppppppp...bbbbbbb.',
    '................bbbbbbb.',
  ],
);
