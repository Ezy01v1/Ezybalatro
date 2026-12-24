import { DEFAULT_CONTENT } from '@naipes/engine';
import {
  BURST_DRAWING,
  consumableDrawing,
  packDrawing,
  VOUCHER_DRAWING,
} from '@/components/shared/item-drawings';

import { JAGUAR_TABLE } from '@/components/shared/card-back';
import * as menu from '@/components/shared/menu-drawings';
import * as table from '@/components/table/table-drawings';

const drawings = [
  ...DEFAULT_CONTENT.consumables.map((c) => [c.id, consumableDrawing(c.id)] as const),
  ...DEFAULT_CONTENT.packs.map((p) => [p.id, packDrawing(p.id)] as const),
  ['voucher', VOUCHER_DRAWING] as const,
];

describe('pixel art of the shop, the menu and the table', () => {
  it.each(drawings)('%s fills a 16×16 grid with colors of its own legend', (_id, drawing) => {
    expect(drawing.rows).toHaveLength(16);
    for (const row of drawing.rows) expect(row).toHaveLength(16);
    const used = new Set(drawing.rows.join('').replaceAll('.', ''));
    expect([...used].sort()).toEqual(Object.keys(drawing.colors).sort());
  });

  const { AVATARS, ...scenes } = table;
  it.each([
    ...Object.entries({ ...menu, ...scenes, JAGUAR_TABLE }),
    ...AVATARS.map((a, i) => [`avatar ${i}`, a] as const),
  ])('%s: rows of one width, colors of its own legend', (_id, d) => {
    expect(new Set(d.rows.map((r) => r.length)).size).toBe(1);
    const used = new Set(d.rows.join('').replaceAll('.', ''));
    expect([...used].sort()).toEqual(Object.keys(d.colors).sort());
  });

  it('the burst rows have the same width', () => {
    expect(new Set(BURST_DRAWING.rows.map((r) => r.length)).size).toBe(1);
  });

  it('each pack has its own drawing, and each ink its own color', () => {
    expect(new Set(DEFAULT_CONTENT.packs.map((p) => packDrawing(p.id))).size).toBe(3);
    const inks = ['paint_s', 'paint_h', 'paint_d', 'paint_c'];
    expect(new Set(inks.map((id) => consumableDrawing(id).colors.s)).size).toBe(4);
  });
});
