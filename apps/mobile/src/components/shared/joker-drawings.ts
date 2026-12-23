/**
 * Joker illustrations as data: original line-and-shape drawings on a 48×48 grid, made for this
 * project with the "Gran Salón" palette. `JokerArt` paints them; adding a joker is adding an entry.
 * No React here, so a script can also render the whole set.
 */

/** Palette slots; `JokerArt` maps them to theme colors. */
export type ArtTone = 'brass' | 'gold' | 'ivory' | 'teal' | 'coral' | 'muted' | 'dark';

export interface ArtShape {
  readonly d: string;
  readonly tone: ArtTone;
  /** Stroke width; a shape without it is filled. */
  readonly line?: number;
  readonly transform?: string;
}

const fill = (tone: ArtTone, d: string, transform?: string): ArtShape => ({
  d,
  tone,
  ...(transform ? { transform } : {}),
});
const line = (tone: ArtTone, d: string, width = 2.5, transform?: string): ArtShape => ({
  d,
  tone,
  line: width,
  ...(transform ? { transform } : {}),
});

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const ellipse = (x: number, y: number, rx: number, ry: number) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
const rect = (x: number, y: number, w: number, h: number, r = 0) =>
  r === 0
    ? `M${x} ${y}h${w}v${h}h${-w}z`
    : `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
/** Star with `n` points. */
const star = (x: number, y: number, outer: number, inner: number, n = 5) =>
  `M${Array.from({ length: 2 * n }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / n - Math.PI / 2;
    return `${(x + r * Math.cos(a)).toFixed(2)} ${(y + r * Math.sin(a)).toFixed(2)}`;
  }).join('L')}z`;
/** Rays from radius `a` to radius `b`, between two angles in degrees (0 = right, 90 = down). */
const rays = (x: number, y: number, a: number, b: number, n: number, from = 0, to = 360) =>
  Array.from({ length: n }, (_, i) => {
    const step = to - from === 360 ? 360 / n : (to - from) / (n - 1);
    const t = ((from + step * i) * Math.PI) / 180;
    const p = (r: number) =>
      `${(x + r * Math.cos(t)).toFixed(2)} ${(y + r * Math.sin(t)).toFixed(2)}`;
    return `M${p(a)}L${p(b)}`;
  }).join('');

// Suits on their own 24×24 grid (same drawings as SuitIcon), placed with `at`.
const SPADE =
  'M12 2C9.2 5.8 4 8.8 4 13a4 4 0 0 0 6.8 2.9L10 22h4l-.8-6.1A4 4 0 0 0 20 13c0-4.2-5.2-7.2-8-11z';
const HEART =
  'M12 21.5S3.5 15.9 3.5 9.8A4.6 4.6 0 0 1 12 7.2a4.6 4.6 0 0 1 8.5 2.6c0 6.1-8.5 11.7-8.5 11.7z';
const DIAMOND = 'M12 1.8L19.2 12 12 22.2 4.8 12z';
const CLUB =
  'M12 2.5a3.9 3.9 0 0 0-3.4 5.8A3.9 3.9 0 1 0 10.7 15L10 22h4l-.7-7a3.9 3.9 0 1 0 2.1-6.7A3.9 3.9 0 0 0 12 2.5z';
/** Places a 24×24 suit centered on (x, y) with the given size. */
const at = (x: number, y: number, size: number) =>
  `translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`;

const CROWN = 'M9 34L6 15l10 8 8-13 8 13 10-8-3 19z';
/** A card standing at (x, y), rotated around its base. */
const card = (x: number, y: number, angle: number, tone: ArtTone = 'ivory'): ArtShape[] => [
  fill(tone, rect(-7, -20, 14, 20, 2), `translate(${x} ${y}) rotate(${angle})`),
  line('dark', rect(-7, -20, 14, 20, 2), 1.2, `translate(${x} ${y}) rotate(${angle})`),
];
const coin = (x: number, y: number, r: number): ArtShape[] => [
  fill('gold', circle(x, y, r)),
  line('brass', circle(x, y, r - 1.2), 1.6),
];
/** A pile of `n` coins seen from the side. */
const pile = (x: number, base: number, n: number): ArtShape[] =>
  Array.from({ length: n }, (_, i) => [
    fill('gold', rect(x, base - 4.4 * (i + 1), 11, 3.6, 1.6)),
    line('brass', `M${x + 3} ${base - 4.4 * (i + 1) + 1.8}h5`, 1),
  ]).flat();
const LETTER_A = 'M-4 5L0-6L4 5M-2.6 1.4h5.2';

export const JOKER_ART: Readonly<Record<string, readonly ArtShape[]>> = {
  ember: [
    fill('coral', 'M25 4c1 9 11 13 11 24a12 12 0 0 1-24 0c0-6 4-9 6-13 1 4 2 6 4 7 2-6 0-12 3-18z'),
    fill('gold', 'M24 25c1 4 6 6 6 11a6 6 0 0 1-12 0c0-5 5-7 6-11z'),
  ],
  prism: [
    fill('teal', 'M24 3l8 10v22l-8 9-8-9V13z'),
    fill('ivory', 'M24 3l8 10-8 5-8-5z'),
    fill('coral', 'M24 18l8-5v22l-8 9z'),
    fill('gold', 'M38 21l5 6v11l-5 5-5-5V27zM10 25l4 5v9l-4 4-4-4v-9z'),
  ],
  stubborn_heart: [
    fill('coral', HEART, at(24, 24, 44)),
    line('dark', 'M24 13l-5 8 8 5-5 11', 2.5),
    line('ivory', 'M12 17c1-3 3-4 5-4', 2),
  ],
  veteran: [
    fill('teal', 'M14 4h9l5 16h-9z'),
    fill('coral', 'M34 4h-9l-5 16h9z'),
    fill('gold', circle(24, 31, 13)),
    line('brass', circle(24, 31, 10.5), 1.5),
    fill('dark', star(24, 31, 8, 3.4)),
  ],
  piggy_bank: [
    ...coin(24, 9, 6),
    fill('coral', ellipse(23, 28, 15, 11)),
    fill('coral', 'M12 34h6v9h-6zM28 34h6v9h-6z'),
    fill('coral', 'M27 15l9-3-1 9z'),
    fill('coral', rect(35, 24, 8, 9, 3)),
    line('dark', 'M39 27v3M19 21h9', 2),
    fill('dark', circle(32, 24, 1.5)),
    line('coral', 'M8 27c-4-1-4-5-1-6', 2),
  ],
  spade_leaf: [
    fill('teal', SPADE, at(24, 23, 42)),
    line('dark', 'M24 11v27M24 20l-6 5M24 20l6 5M24 27l-7 4M24 27l7 4', 1.8),
  ],
  rough_diamond: [
    fill('teal', 'M14 9h20l9 11-19 21L5 20z'),
    line('dark', 'M5 20h38M14 9l5 11 5 21 5-21 5-11M19 20l5-11 5 11', 1.6),
    fill('ivory', star(38, 8, 6, 1.6, 4)),
  ],
  old_clover: [
    fill('teal', CLUB, at(24, 23, 42)),
    line('brass', 'M25 40c1 3 4 4 8 3', 2.5),
    line('dark', 'M24 13v9M14 25l7 1M34 25l-7 1', 1.8),
  ],
  happy_couple: [
    line('gold', circle(17, 28, 11), 4),
    line('ivory', circle(31, 28, 11), 4),
    line('gold', 'M24.6 20a11 11 0 0 1 3.3 7', 4),
    fill('coral', HEART, at(24, 9, 12)),
  ],
  spiral_stair: [
    line('brass', 'M24 4v40', 3),
    fill('ivory', 'M24 38h17v4H24zM24 31H9v4h15zM24 24h14v4H24zM24 17H12v4h12zM24 10h11v4H24z'),
  ],
  fan: [
    fill('coral', 'M24 41L4 21a28 28 0 0 1 40 0z'),
    fill('brass', 'M24 41l-7-7a10 10 0 0 1 14 0z'),
    line('dark', 'M24 41L12 15.500M24 41V12.800M24 41l12-25.5', 1.6),
    line('gold', 'M4 21a28 28 0 0 1 40 0', 2.5),
    fill('gold', circle(24, 41, 2.5)),
  ],
  dynamic_trio: [
    fill('gold', star(24, 13, 10, 4.2)),
    fill('coral', star(13, 32, 10, 4.2)),
    fill('teal', star(35, 32, 10, 4.2)),
  ],
  minimalist: [
    line('ivory', circle(24, 24, 17), 1.8),
    fill('coral', circle(30, 19, 4.5)),
    line('brass', 'M12 31h24', 1.8),
  ],
  steady_hand: [
    fill('ivory', rect(13, 9, 5, 22, 2.5)),
    fill('ivory', rect(19, 5, 5, 26, 2.5)),
    fill('ivory', rect(25, 7, 5, 24, 2.5)),
    fill('ivory', rect(31, 12, 5, 20, 2.5)),
    fill('ivory', 'M13 25h23v7c0 7-5 11-11 11-7 0-10-4-13-9l-6-8c-1-3 3-4 5-2l2 3z'),
    line('brass', 'M18 33c4 2 9 2 13-1', 2),
  ],
  wise_discard: [
    fill('brass', 'M10 8l7 5h14l7-5v20c0 9-6 15-14 15S10 37 10 28z'),
    fill('ivory', circle(17.5, 20, 6)),
    fill('ivory', circle(30.5, 20, 6)),
    fill('dark', circle(17.5, 20, 2.5)),
    fill('dark', circle(30.5, 20, 2.5)),
    fill('coral', 'M24 23l3 5-3 4-3-4z'),
    line('dark', 'M17 35l3 2 4-2 4 2 3-2', 1.6),
  ],
  saver: [
    ...pile(5, 42, 3),
    ...pile(18.5, 42, 5),
    ...pile(32, 42, 8),
    line('teal', 'M6 23L17 13M17 13h-6M17 13v6', 2),
  ],
  last_breath: [
    fill('brass', 'M11 5h26v4H11zM11 39h26v4H11z'),
    line('ivory', 'M14 9c0 9 8 10 8 15s-8 6-8 15M34 9c0 9-8 10-8 15s8 6 8 15', 2),
    fill('coral', 'M16 39c1-6 5-7 8-9 3 2 7 3 8 9z'),
    line('coral', 'M24 21v9', 1.6),
    fill('coral', 'M20 17h8l-4 5z'),
  ],
  ace_sleeve: [
    ...card(27, 30, 12),
    line('coral', LETTER_A, 1.9, 'translate(29 20) rotate(12)'),
    fill('teal', 'M6 27l28 6-3 13H3z'),
    fill('ivory', 'M7.5 24l28 6-1.2 5-28-6z'),
    fill('gold', circle(29, 32, 1.6)),
  ],
  figurine: [
    fill('gold', CROWN),
    fill('brass', rect(9, 36, 30, 5, 1.5)),
    fill('coral', circle(24, 28, 3)),
    fill('teal', `${circle(14.5, 29, 2)}${circle(33.5, 29, 2)}`),
  ],
  tip_jar: [
    ...coin(18, 35, 5),
    ...coin(29, 35.5, 5),
    ...coin(24, 27, 5),
    line('ivory', 'M13 14c-3 3-4 5-4 9v15c0 3 2 5 5 5h20c3 0 5-2 5-5V23c0-4-1-6-4-9z', 2),
    fill('muted', rect(12, 10, 24, 4, 1.5)),
    ...coin(24, 5.5, 3.8),
  ],
  court_echo: [
    line('teal', CROWN, 1.6, 'translate(-3.6 -5) scale(1.150)'),
    fill('gold', CROWN, 'translate(6 8) scale(.75)'),
    fill('brass', rect(13, 36, 22, 4, 1.5)),
    line('teal', 'M7 40c4 5 30 5 34 0', 1.8),
  ],
  first_encore: [
    ...card(12, 42, 0, 'gold'),
    ...card(25, 42, 0),
    ...card(38, 42, 0),
    line('coral', 'M6 17a7 7 0 1 1 9 2M15 19l.5-5M15 19l5 .8', 2.2),
  ],
  last_encore: [
    ...card(10, 42, 0),
    ...card(23, 42, 0),
    ...card(36, 42, 0, 'gold'),
    line('coral', 'M42 17a7 7 0 1 0-9 2M33 19l-.5-5M33 19l-5 .8', 2.2),
  ],
  heart_echo: [
    line('coral', HEART, 1, at(24, 24, 50)),
    line('coral', HEART, 1.5, at(24, 24, 37)),
    fill('coral', HEART, at(24, 24, 24)),
  ],
  lucky_coin: [
    fill('gold', circle(22, 26, 17)),
    line('brass', circle(22, 26, 14), 1.8),
    fill('teal', CLUB, at(22, 26, 20)),
    fill('ivory', star(40, 9, 7, 1.8, 4)),
  ],
  loaded_die: [
    fill('ivory', rect(-14, -14, 28, 28, 5), 'translate(24 24) rotate(14)'),
    fill(
      'dark',
      `${circle(-7, -7, 2.5)}${circle(7, -7, 2.5)}${circle(-7, 7, 2.5)}${circle(7, 7, 2.5)}`,
      'translate(24 24) rotate(14)',
    ),
    fill('coral', circle(24, 24, 4.2)),
  ],
  spark: [
    fill('gold', star(21, 26, 19, 4.5, 4)),
    fill('coral', star(38, 11, 8, 2, 4)),
    fill('ivory', star(39, 37, 6, 1.6, 4)),
  ],
  crowd: [
    fill('teal', `${circle(11, 18, 5.5)}M2 41c0-10 3-15 9-15s9 5 9 15z`),
    fill('coral', `${circle(37, 18, 5.5)}M28 41c0-10 3-15 9-15s9 5 9 15z`),
    fill('dark', `${circle(24, 14, 8)}M11 43c0-13 5-20 13-20s13 7 13 20z`),
    fill('gold', `${circle(24, 14, 6.5)}M13 43c0-12 4-18 11-18s11 6 11 18z`),
  ],
  thin_deck: [
    fill('muted', 'M8 34l24-9 8 4-24 10z'),
    fill('ivory', 'M8 29l24-9 8 4-24 10z'),
    line('coral', 'M18 29l12-4.5', 2),
    line('teal', 'M24 4v9M20 10l4 4 4-4', 2.2),
  ],
  student: [
    fill('ivory', 'M24 14c-5-4-12-5-19-4v26c7-1 14 0 19 4 5-4 12-5 19-4V10c-7-1-14 0-19 4z'),
    line('dark', 'M24 14v26', 1.8),
    line('muted', 'M10 17c4 0 7 .5 10 2M10 23c4 0 7 .5 10 2M38 17c-4 0-7 .5-10 2', 1.8),
    fill('coral', 'M31 24h5v13l-2.5-2.500L31 37z'),
  ],
  first_light: [
    fill('gold', 'M12 32a12 12 0 0 1 24 0z'),
    line('gold', rays(24, 32, 16, 22, 7, 190, 350), 2.5),
    line('teal', 'M3 33h42M9 39h30M16 44h16', 2.5),
  ],
  boss_hunter: [
    line('ivory', circle(24, 24, 15), 2.5),
    line('coral', 'M24 3v12M24 33v12M3 24h12M33 24h12', 2.5),
    fill('gold', CROWN, 'translate(14.4 14.5) scale(.4)'),
  ],
  rising_tide: [
    line('ivory', 'M24 20V4M17 10l7-7 7 7', 3),
    line('teal', 'M3 27c4-5 7-5 10.5 0s7 5 10.5 0 7-5 10.5 0 7 5 10.5 0', 3),
    line('teal', 'M3 35c4-5 7-5 10.5 0s7 5 10.5 0 7-5 10.5 0 7 5 10.5 0', 3),
    line('muted', 'M3 43c4-5 7-5 10.5 0s7 5 10.5 0 7-5 10.5 0 7 5 10.5 0', 3),
  ],
  big_tip: [
    ...coin(15, 13, 6),
    ...coin(31, 9, 6),
    fill('muted', 'M12 22h24l-2 14H14z'),
    fill('coral', 'M12.9 29h22.200l-.7 5H13.600z'),
    fill('muted', ellipse(24, 38, 20, 5)),
    fill('dark', ellipse(24, 22, 12, 3)),
  ],
  extra_pocket: [
    ...card(17, 28, -10),
    ...card(30, 28, 10, 'gold'),
    fill('teal', 'M7 20h34v14c0 6-8 9-17 11C15 43 7 40 7 34z'),
    line('ivory', 'M11 25h26', 1.6),
    fill('gold', circle(24, 33, 2)),
  ],
  boss_breather: [
    line('ivory', 'M4 18h23c8 0 8-11 1-11-4 0-6 3-5 6', 3),
    line('teal', 'M4 26h33c8 0 8 11 1 11-4 0-6-3-5-6', 3),
    line('muted', 'M4 34h17c6 0 6 9 0 9-3 0-4-2-4-4', 3),
  ],
  ensemble: [
    line('muted', 'M24 8L40 20 34 39H14L8 20z', 2),
    fill('gold', circle(24, 8, 5.5)),
    fill('coral', circle(40, 20, 5.5)),
    fill('teal', circle(34, 39, 5.5)),
    fill('ivory', circle(14, 39, 5.5)),
    fill('brass', circle(8, 20, 5.5)),
    fill('ivory', star(24, 25, 7, 3)),
  ],
  level_scholar: [
    fill('teal', 'M12 24v10c6 6 18 6 24 0V24l-12 6z'),
    fill('ivory', 'M24 8l22 11-22 11L2 19z'),
    line('gold', 'M24 19l16 4v11', 2.2),
    fill('gold', circle(40, 36, 3)),
  ],
  snowball: [
    line('teal', 'M2 22L46 45', 3),
    fill('ivory', circle(30, 22, 13)),
    line('muted', 'M22 24a9 9 0 0 1 6-10', 2),
    fill('ivory', `${circle(10, 17, 3.2)}${circle(4, 11, 2)}`),
  ],
  full_hand: [
    ...card(24, 42, -44),
    ...card(24, 42, -22),
    ...card(24, 42, 44),
    ...card(24, 42, 22),
    ...card(24, 42, 0, 'gold'),
    fill('coral', DIAMOND, at(24, 31, 9)),
  ],
  low_roller: [
    fill('ivory', rect(7, 7, 22, 32, 3)),
    fill('coral', DIAMOND, at(18, 16, 10)),
    fill('coral', DIAMOND, at(18, 30, 10)),
    line('teal', 'M38 11v27M32 32l6 7 6-7', 3),
  ],
  echo_ace: [
    line('gold', rect(5, 4, 30, 40, 4), 1.2),
    line('gold', rect(9, 7, 28, 36, 3.5), 1.6),
    fill('ivory', rect(14, 10, 25, 32, 3)),
    line('coral', LETTER_A, 1.9, 'translate(26.5 27) scale(1.7)'),
  ],
  grand_prism: [
    line('coral', rays(24, 24, 19, 23, 4, 0), 2.5),
    line('teal', rays(24, 24, 19, 23, 4, 45, 405), 2.5),
    fill('ivory', 'M24 7l14 9v16l-14 9-14-9V16z'),
    fill('teal', 'M24 7l14 9-14 8z'),
    fill('coral', 'M10 32l14 9V24z'),
    fill('gold', 'M38 16v16l-14-8z'),
  ],
  banker: [
    fill('gold', 'M24 5l20 11v3H4v-3z'),
    fill('ivory', 'M8 21h5v15H8zM17 21h5v15h-5zM26 21h5v15h-5zM35 21h5v15h-5z'),
    fill('brass', 'M5 38h38v5H5z'),
    fill('dark', circle(24, 13, 2.5)),
  ],
  foursome: [
    fill('teal', SPADE, at(14, 14, 20)),
    fill('coral', HEART, at(34, 14, 20)),
    fill('gold', DIAMOND, at(14, 34, 20)),
    fill('ivory', CLUB, at(34, 34, 20)),
  ],
  twin_echo: [
    ...card(16, 38, -8, 'gold'),
    ...card(32, 38, 8, 'gold'),
    line('coral', 'M10 11c7-8 21-8 28 0M38 11l-1-6M38 11l-6 .5', 2.2),
    line('teal', 'M38 42c-7 5-21 5-28 0', 2.2),
  ],
  war_chest: [
    fill('brass', 'M6 22c0-9 5-13 12-13h12c7 0 12 4 12 13z'),
    fill('brass', rect(6, 24, 36, 17, 2)),
    line('dark', 'M14 10v31M34 10v31', 2.5),
    fill('gold', rect(19, 19, 10, 11, 2)),
    line('dark', 'M24 23v3', 2.5),
  ],
  star_dealer: [
    line('teal', ellipse(24, 26, 21, 8), 2, 'rotate(-18 24 26)'),
    fill('gold', star(24, 24, 17, 7.2)),
    fill('coral', circle(42, 16, 3.2)),
    fill('ivory', circle(6, 35, 3.2)),
  ],
  golden_age: [
    line('gold', rays(24, 24, 15, 22, 16), 2.5),
    fill('gold', circle(24, 24, 12)),
    line('brass', circle(24, 24, 9), 1.8),
    line('dark', 'M24 17v7l5 3', 2.5),
  ],
  last_stand: [
    fill('gold', 'M21 4h6l10 36H11z'),
    fill('coral', 'M2 3h15c0 14-4 27-10 40H2zM46 3H31c0 14 4 27 10 40h5z'),
    fill('ivory', ellipse(24, 40, 13, 3.5)),
    fill('dark', `${circle(24, 26, 3)}M19.5 40c0-7 1-10 4.5-10s4.5 3 4.5 10z`),
  ],
};
