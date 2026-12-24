import { createContext } from 'react';
import { colors, palette } from '@/theme/tokens';

export type Tone =
  'fg' | 'muted' | 'primary' | 'chips' | 'mult' | 'money' | 'danger' | 'success' | 'primaryFg';

/** What is behind the text: the same tone needs another color to stay readable (AA) on each one. */
export type Surface = 'dark' | 'tin' | 'paper';

export const SurfaceContext = createContext<Surface>('dark');

/** Accents have too little contrast on tin and paper: there they turn into plain text. */
const ON_TIN: Partial<Record<Tone, string>> = {
  muted: palette.cream,
  primary: palette.cream,
  chips: palette.cream,
  mult: palette.cream,
  money: palette.cream,
  success: palette.cream,
};
const ON_PAPER: Partial<Record<Tone, string>> = {
  fg: palette.outline,
  muted: palette.plum,
  primary: palette.outline,
  chips: palette.outline,
  mult: palette.outline,
  money: palette.outline,
  success: palette.outline,
};

export function toneColor(tone: Tone, surface: Surface): string {
  if (surface === 'tin') return ON_TIN[tone] ?? colors[tone];
  if (surface === 'paper') return ON_PAPER[tone] ?? colors[tone];
  return colors[tone];
}
