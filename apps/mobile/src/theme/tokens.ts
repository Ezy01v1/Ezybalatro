/**
 * Design tokens — «Hojalata y lotería», pixel art (docs/design/pixel-art/DESIGN.md, ADR 0007).
 * Components use these tokens, never raw hex values or magic numbers.
 */

/** The 16 colors of the design. Prefer the semantic `colors` below; art and panels use these. */
export const palette = {
  outline: '#0A0710',
  night: '#140F1F',
  plum: '#2A1638',
  plumHigh: '#45235A',
  tealDeep: '#0F3B41',
  teal: '#1F7A78',
  turquoise: '#45D0B5',
  gold: '#F2B63C',
  goldDark: '#A8691F',
  cream: '#FFF1CF',
  paper: '#E9CFA0',
  red: '#E5414F',
  orange: '#F47B3A',
  blue: '#3E8FE0',
  green: '#5DBB4B',
  lilac: '#A997C0',
} as const;

/** Semantic colors, for text and boxes over `night`. On paper, `Text` picks readable ones itself. */
export const colors = {
  bg: palette.night,
  surface: palette.night,
  surfaceRaised: palette.plum,
  fg: palette.cream,
  muted: palette.lilac,
  border: palette.plumHigh,
  primary: palette.gold,
  primaryPressed: palette.gold,
  primaryFg: palette.outline,
  secondary: palette.plumHigh,
  secondaryPressed: palette.plum,
  secondaryFg: palette.cream,
  chips: palette.turquoise,
  mult: palette.red,
  money: palette.gold,
  success: palette.green,
  danger: palette.red,
  focus: palette.turquoise,
  card: {
    face: palette.cream,
    dimmed: palette.paper,
    ink: palette.outline,
    edge: palette.outline,
    back: palette.night,
    backEdge: palette.goldDark,
  },
  suit: { s: palette.outline, h: palette.red, d: palette.blue, c: palette.green },
  overlay: 'rgba(10, 7, 16, 0.78)',
} as const;

/** Both families have a single weight: never set `fontWeight`, Android would smear the pixels. */
export const fonts = {
  /** Titles, numbers, buttons, card ranks. */
  display: 'Jersey15_400Regular',
  /** Body text and labels. */
  text: 'VT323_400Regular',
  /** Symbols the other two lack (scripts/generate-icon-font.mjs). `Text` switches to it by itself. */
  icons: 'NaipesIcons',
} as const;

/** Sizes in px at text scale 1.0. Text follows the system text size (allowFontScaling). */
export const typography = {
  display: { fontFamily: fonts.display, fontSize: 32, lineHeight: 34 },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 26 },
  subtitle: { fontFamily: fonts.display, fontSize: 20, lineHeight: 22 },
  body: { fontFamily: fonts.text, fontSize: 20, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.display, fontSize: 20, lineHeight: 22 },
  caption: { fontFamily: fonts.text, fontSize: 16, lineHeight: 18 },
  button: { fontFamily: fonts.display, fontSize: 20, lineHeight: 22 },
  scoreXL: { fontFamily: fonts.display, fontSize: 32, lineHeight: 34 },
  numeric: { fontFamily: fonts.display, fontSize: 24, lineHeight: 26 },
  cardIndex: { fontFamily: fonts.display, fontSize: 20, lineHeight: 22 },
  /** Rank on a deck-viewer tile. */
  tileIndex: { fontFamily: fonts.display, fontSize: 15, lineHeight: 16 },
  /** Three-letter tags (enhancement, edition, rarity). */
  badge: { fontFamily: fonts.text, fontSize: 15, lineHeight: 16 },
} as const;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
/** Pixel art has no round corners. */
export const radii = { sm: 0, md: 0, lg: 0, card: 0, pill: 0 } as const;
/** Outline of every box, in dp. */
export const outlineWidth = 2;
/** Hard shadows, no blur (`boxShadow`). `picked` and `ring` mark a selected card. */
export const shadows = {
  small: `2px 2px 0px ${palette.outline}`,
  hard: `4px 4px 0px ${palette.outline}`,
  picked: `0px -4px 0px ${palette.turquoise}, 4px 4px 0px ${palette.outline}`,
  ring: `0px 0px 0px 2px ${palette.gold}, 4px 4px 0px ${palette.outline}`,
} as const;

/** Minimum touch target (AA requires 24; 44–48 recommended on touch). */
export const touchTarget = 48;

export const layout = {
  gutter: 16,
  card: { width: 70, height: 98, maxWidth: 77, lift: 16, arc: 10 },
  /** The played cards while they are counted: five of them fit in 328 px. */
  stageCard: { width: 60, height: 88, gap: 6 },
  jokerSlot: { width: 62, height: 96, gap: 4 },
  actionBarHeight: 48,
  /** Consumable tickets: compact (blind tool row) and wide (shop). Height = touch target. */
  consumableSlot: { minWidth: 48, height: 48, heightWide: 56 },
  /** Tile of a card in the deck viewer. */
  deckTile: { width: 36, height: 50, suitSize: 14 },
  /** Thumbnail of an option in the pack sheet. */
  packThumb: { width: 52, height: 72 },
  /** Two-line buy button of the compact offer rows. */
  priceButton: { minWidth: 80 },
  /** An option row of the pack sheet. */
  packRow: { minHeight: 80 },
  /** Cards and other fixed-size boxes cap text scaling so they do not overflow. */
  fixedBoxFontScale: 1.2,
} as const;

export const motion = {
  /** A button going down. */
  pressMs: 80,
  duration: { instant: 0, fast: 120, base: 220, slow: 300, scoreStep: 220, scoreStepMin: 90 },
  /** Cubic-bezier control points for Reanimated `Easing.bezier`. */
  easing: {
    out: [0.22, 1, 0.36, 1],
    inOut: [0.65, 0, 0.35, 1],
    in: [0.55, 0, 1, 0.45],
  },
  spring: { damping: 18, stiffness: 220, mass: 1 },
  stagger: { deal: 40, play: 50, discard: 30 },
  /** The scoring playback never takes longer than this; steps get shorter instead. */
  maxScoringMs: 2500,
  /** How long a transient notice ("Vendido por $1") stays on screen. */
  noticeMs: 2500,
  // Table mode (docs/design/fase4-mesa-diseno.md §3).
  dealStaggerMs: 60,
  dealMs: 220,
  flipMs: 260,
  chipsToPotMs: 300,
  potToWinnerMs: 450,
  timerLowAtMs: 5000,
  waitingHintAfterMs: 5000,
} as const;

/** Table mode colors, from the same palette. */
export const table = {
  felt: palette.tealDeep,
  feltEdge: palette.goldDark,
  seatEmpty: colors.border,
  timer: colors.chips,
  timerLow: colors.mult,
  winner: colors.money,
} as const;

export const sizes = {
  seatAvatar: 44,
  heroCard: { w: 64, h: 90 },
  boardCard: { w: 44, h: 62 },
  actionButtonMinHeight: 48,
} as const;
