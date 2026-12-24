#!/usr/bin/env node
/**
 * Generates the tileable checkered backgrounds (assets/images/dither-*.png, @1x to @3x): cells of
 * 2 dp in two palette colors. Tiled by the native image view, so a full screen costs one texture.
 *   node apps/mobile/scripts/generate-dither.mjs
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'images');
const TILE = 32; // dp
const CELL = 2; // dp
const TILES = {
  tin: ['#140F1F', '#0F3B41'],
  plum: ['#140F1F', '#2A1638'],
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const box = Buffer.alloc(body.length + 8);
  box.writeUInt32BE(data.length, 0);
  body.copy(box, 4);
  box.writeUInt32BE(crc32(body), body.length + 4);
  return box;
};

for (const [name, colors] of Object.entries(TILES)) {
  for (const scale of [1, 2, 3]) {
    const size = TILE * scale;
    const header = Buffer.alloc(13);
    header.writeUInt32BE(size, 0);
    header.writeUInt32BE(size, 4);
    header.set([8, 3, 0, 0, 0], 8); // 8-bit palette
    const pixels = Buffer.alloc((size + 1) * size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        pixels[y * (size + 1) + 1 + x] =
          (Math.floor(x / (CELL * scale)) + Math.floor(y / (CELL * scale))) % 2;
    writeFileSync(
      join(out, `dither-${name}${scale === 1 ? '' : `@${scale}x`}.png`),
      Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk('IHDR', header),
        chunk('PLTE', Buffer.from(colors.flatMap(rgb))),
        chunk('IDAT', deflateSync(pixels, { level: 9 })),
        chunk('IEND', Buffer.alloc(0)),
      ]),
    );
  }
}
