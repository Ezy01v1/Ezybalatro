import { PixelArt, type PixelDrawing } from './pixel-art';

/** The fair's ferris wheel (docs/design/pixel-art, screens 06 and 07), on a 40×40 grid. */
const ROWS = [
  '........................................',
  '........................................',
  '..................gggg..................',
  '..................gggg..................',
  '.............rrrrrggggrrrrr.............',
  '.............rrrrrggggrrrrr.............',
  '.......ttt.........ss.........eee.......',
  '.......tttrrr......ss......rrreee.......',
  '.......tttrrr......ss......rrreee.......',
  '......rr.ss........ss........ss.rr......',
  '......rr.ss........ss........ss.rr......',
  '......rr...........ss...........rr......',
  '......rr...........ss...........rr......',
  '....rr.............ss.............rr....',
  '....rr.............ss.............rr....',
  '....rr.............ss.............rr....',
  '....rr.............ss.............rr....',
  '....rr.............ss.............rr....',
  '..eeee............gggg............gggg..',
  '..eeeessssssssssssggggssssssssssssgggg..',
  '..eeeessssssssssssggggssssssssssssgggg..',
  '..eeee............gggg............gggg..',
  '....rr............ssss............rr....',
  '....rr............ssss............rr....',
  '....rr............ssss............rr....',
  '....rr............ssss............rr....',
  '....rr............ssss............rr....',
  '......rr..........ssss..........rr......',
  '......rr..........ssss..........rr......',
  '......rr.ss.......ssss.......ss.rr......',
  '......rr.ss...ll..ssss..ll...ss.rr......',
  '.......ooorrr.ll..ssss..ll.rrrggg.......',
  '.......ooorrr.ll..ssss..ll.rrrggg.......',
  '.......ooo....ll..ssss..ll....ggg.......',
  '.............rrrrrttttrrrrr.............',
  '.............rrrrrttttrrrrr.............',
  '..............ll..tttt..ll..............',
  '..........bbbbbbbbttttbbbbbbbb..........',
  '..........bbbbbbbbbbbbbbbbbbbb..........',
  '..........bbbbbbbbbbbbbbbbbbbb..........',
];

const LIT: PixelDrawing = {
  rows: ROWS,
  colors: {
    s: 'plumHigh',
    l: 'plum',
    b: 'tealDeep',
    r: 'teal',
    g: 'gold',
    t: 'turquoise',
    e: 'red',
    o: 'orange',
  },
};

/** Lights off: the same wheel after a lost run. */
const DARK: PixelDrawing = {
  rows: ROWS,
  colors: {
    s: 'plumHigh',
    l: 'plum',
    b: 'tealDeep',
    r: 'plumHigh',
    g: 'tealDeep',
    t: 'tealDeep',
    e: 'tealDeep',
    o: 'tealDeep',
  },
};

export function FerrisWheel({ lit, width = 240 }: { lit: boolean; width?: number }) {
  return <PixelArt drawing={lit ? LIT : DARK} width={width} opacity={lit ? 0.9 : 0.7} />;
}
