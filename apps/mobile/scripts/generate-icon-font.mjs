#!/usr/bin/env node
/**
 * Builds assets/fonts/NaipesIcons.ttf from src/theme/pixel-glyphs.json: the symbols that Jersey 15
 * and VT323 do not have (suits, ★, ↻, ✓, ⚙, ½), drawn for this project on the same pixel grid.
 * Without it Android would fall back to a system font, or to color emoji for the suits.
 * Re-run after editing a glyph:
 *   node apps/mobile/scripts/generate-icon-font.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const glyphs = JSON.parse(readFileSync(join(root, 'src/theme/pixel-glyphs.json'), 'utf8'));

const PX = 64;
const EM = 16 * PX; // VT323 is drawn on 16 pixels per em
const ASCENT = 12 * PX;
const DESCENT = -4 * PX;

const u16 = (...v) => Buffer.from(v.flatMap((n) => [(n >> 8) & 255, n & 255]));
const u32 = (...v) => Buffer.concat(v.map((n) => u16(Math.floor(n / 65536) & 0xffff, n & 0xffff)));
const pad4 = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);

/** Lit pixels as rectangles [x0, y0, x1, y1] in font units, y up, baseline at the bottom row. */
function rectangles(rows) {
  const out = [];
  rows.forEach((row, r) => {
    for (const run of row.matchAll(/#+/g)) {
      const y = (rows.length - 1 - r) * PX;
      out.push([run.index * PX, y, (run.index + run[0].length) * PX, y + PX]);
    }
  });
  return out;
}

function glyf(rects) {
  if (rects.length === 0) return Buffer.alloc(0);
  const xs = rects.flatMap((r) => [r[0], r[2]]);
  const ys = rects.flatMap((r) => [r[1], r[3]]);
  // Clockwise: bottom-left, top-left, top-right, bottom-right.
  const points = rects.flatMap(([x0, y0, x1, y1]) => [
    [x0, y0],
    [x0, y1],
    [x1, y1],
    [x1, y0],
  ]);
  const deltas = (axis) => points.map((p, i) => p[axis] - (i ? points[i - 1][axis] : 0));
  return pad4(
    Buffer.concat([
      u16(rects.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)),
      u16(...rects.map((_, i) => i * 4 + 3)),
      u16(0), // no instructions
      Buffer.alloc(points.length, 1), // on-curve, 16-bit deltas
      u16(...deltas(0)),
      u16(...deltas(1)),
    ]),
  );
}

const entries = Object.entries(glyphs)
  .map(([char, rows]) => ({ code: char.codePointAt(0), rows }))
  .sort((a, b) => a.code - b.code);
const notdef = { rects: [], advance: 8 * PX };
const all = [
  notdef,
  ...entries.map(({ rows }) => ({ rects: rectangles(rows), advance: (rows[0].length + 1) * PX })),
];
const outlines = all.map((g) => glyf(g.rects));
const offsets = outlines.reduce((acc, b) => [...acc, acc.at(-1) + b.length], [0]);
const maxAdvance = Math.max(...all.map((g) => g.advance));
const maxHeight = Math.max(...entries.map((e) => e.rows.length)) * PX;

function cmap() {
  const segments = [
    ...entries.map((e, i) => [e.code, e.code, i + 1 - e.code]),
    [0xffff, 0xffff, 1],
  ];
  const n = segments.length;
  const power = 2 ** Math.floor(Math.log2(n));
  const body = Buffer.concat([
    u16(n * 2, power * 2, Math.log2(power), (n - power) * 2),
    u16(...segments.map((s) => s[1])),
    u16(0),
    u16(...segments.map((s) => s[0])),
    u16(...segments.map((s) => s[2])),
    u16(...segments.map(() => 0)),
  ]);
  const table = Buffer.concat([u16(4, body.length + 6, 0), body]);
  return Buffer.concat([u16(0, 2), u16(0, 3), u32(20), u16(3, 1), u32(20), table]);
}

function name() {
  const strings = [
    [1, 'NaipesIcons'],
    [2, 'Regular'],
    [3, 'NaipesIcons 1'],
    [4, 'NaipesIcons'],
    [5, 'Version 1.0'],
    [6, 'NaipesIcons'],
  ];
  const data = strings.map(([, s]) => Buffer.from(s, 'utf16le').swap16());
  let at = 0;
  const records = strings.map(([id], i) => {
    const record = u16(3, 1, 0x409, id, data[i].length, at);
    at += data[i].length;
    return record;
  });
  return Buffer.concat([u16(0, strings.length, 6 + 12 * strings.length), ...records, ...data]);
}

const tables = {
  'OS/2': Buffer.concat([
    u16(4, maxAdvance, 400, 5, 0, 512, 512, 0, 128, 512, 512, 0, 384, 64, 256, 0),
    Buffer.alloc(10),
    u32(0, 0, 0, 0),
    Buffer.from('NAIP'),
    u16(0x40, entries[0].code, entries.at(-1).code, ASCENT, DESCENT, 0, ASCENT, -DESCENT),
    u32(1, 0),
    u16(7 * PX, 7 * PX, 0, 32, 1),
  ]),
  cmap: cmap(),
  glyf: Buffer.concat(outlines),
  head: Buffer.concat([
    u32(0x10000, 0x10000, 0, 0x5f0f3cf5),
    u16(0x000b, EM),
    u32(0, 0, 0, 0), // fixed dates: the file is reproducible
    u16(0, 0, maxAdvance, maxHeight, 0, 8, 2, 1, 0),
  ]),
  hhea: Buffer.concat([
    u32(0x10000),
    u16(ASCENT, DESCENT, 0, maxAdvance, 0, 0, maxAdvance, 1, 0, 0, 0, 0, 0, 0, 0, all.length),
  ]),
  hmtx: u16(
    ...all.flatMap((g) => [g.advance, g.rects.length ? Math.min(...g.rects.map((r) => r[0])) : 0]),
  ),
  loca: u32(...offsets),
  maxp: Buffer.concat([
    u32(0x10000),
    u16(
      all.length,
      Math.max(...all.map((g) => g.rects.length * 4)),
      Math.max(...all.map((g) => g.rects.length)),
      0,
      0,
      2,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ),
  ]),
  name: name(),
  post: Buffer.concat([u32(0x30000, 0), u16(0, 0), u32(0, 0, 0, 0, 0)]),
};

const checksum = (b) => {
  const p = pad4(b);
  let sum = 0;
  for (let i = 0; i < p.length; i += 4) sum = (sum + p.readUInt32BE(i)) >>> 0;
  return sum;
};
const tags = Object.keys(tables).sort((a, b) => (a < b ? -1 : 1));
const power = 2 ** Math.floor(Math.log2(tags.length));
let offset = 12 + 16 * tags.length;
const directory = [];
for (const tag of tags) {
  directory.push(
    Buffer.concat([Buffer.from(tag), u32(checksum(tables[tag]), offset, tables[tag].length)]),
  );
  offset += pad4(tables[tag]).length;
}
const font = Buffer.concat([
  u32(0x10000),
  u16(tags.length, power * 16, Math.log2(power), (tags.length - power) * 16),
  ...directory,
  ...tags.map((t) => pad4(tables[t])),
]);
const headAt = directory.find((d) => d.toString('latin1', 0, 4) === 'head').readUInt32BE(8);
font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0, headAt + 8);

mkdirSync(join(root, 'assets/fonts'), { recursive: true });
writeFileSync(join(root, 'assets/fonts/NaipesIcons.ttf'), font);
console.log(`NaipesIcons.ttf: ${entries.length} glyphs, ${font.length} bytes`);
