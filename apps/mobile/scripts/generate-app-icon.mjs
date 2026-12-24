// Draws the app icon (the jaguar of the card back, with a spade on its forehead) and writes every PNG
// that app.json uses. Run from the repo root: node apps/mobile/scripts/generate-app-icon.mjs
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

// Same values as `palette` in src/theme/tokens.ts.
const COLORS = {
  o: '#0A0710', // outline
  p: '#2A1638', // plum
  h: '#45235A', // plumHigh
  g: '#F2B63C', // gold
  d: '#A8691F', // goldDark
  c: '#FFF1CF', // cream
  t: '#45D0B5', // turquoise
  r: '#E5414F', // red
  w: '#FFFFFF', // monochrome layer only: Android tints it
};

/** Left half of the face; the right half is its mirror. */
const HALF = [
  '..oooo......',
  '.oggggo.....',
  '.oghhggooooo',
  '.oghhggggggg',
  '.ogggggdgggo',
  '..ogdgggggoo',
  '..oggggggooo',
  '.oggggdgoooo',
  '.ogdggggoooo',
  '.oggggggoogo',
  '.ogooooogggo',
  '.ogotctooggo',
  '.ogotootoggg',
  '.ogottttoggg',
  '.oggoooogggg',
  '.ogdggggcggg',
  '.oggggcccooo',
  '..ogdcccccoo',
  '..oggcocccco',
  '...oggcooooo',
  '....oogcccrr',
  '......oooooo',
];
const FACE = HALF.map((row) => row + [...row].reverse().join(''));

const rgba = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(255);

function png(size, pixel) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) raw.set(pixel(x, y), y * (size * 4 + 1) + 1 + x * 4);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Plum checkerboard, like the app's dithered backgrounds. */
const background = (x, y) => ((x + y) % 2 === 0 ? 'p' : 'h');
const face = (cells) => (x, y) => {
  const left = (cells - FACE[0].length) / 2;
  const top = (cells - FACE.length) / 2;
  const letter = FACE[y - top]?.[x - left];
  return letter === undefined || letter === '.' ? undefined : letter;
};

/** `cells` is the side of the pixel grid: fewer cells, bigger face. */
function write(name, cells, scale, letterAt) {
  const image = png(cells * scale, (x, y) => {
    const letter = letterAt(Math.floor(x / scale), Math.floor(y / scale));
    return letter ? rgba(COLORS[letter]) : [0, 0, 0, 0];
  });
  writeFileSync(new URL(`../assets/images/${name}.png`, import.meta.url), image);
}

const iconFace = face(32);
write('icon', 32, 32, (x, y) => iconFace(x, y) ?? background(x, y));
// Adaptive icon: launchers only show the middle two thirds (32 of 48 cells), cut to any shape.
const adaptiveFace = face(48);
write('android-icon-foreground', 48, 18, adaptiveFace);
write('android-icon-background', 48, 18, background);
write('android-icon-monochrome', 48, 9, (x, y) =>
  ['g', 'd', 'c'].includes(adaptiveFace(x, y)) ? 'w' : undefined,
);
write('splash-icon', 24, 16, face(24));
