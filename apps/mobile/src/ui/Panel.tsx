import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { outlineWidth, palette, shadows, spacing } from '@/theme/tokens';
import { SurfaceContext, type Surface } from './surface';

export type PanelTone = 'tin' | 'paper' | 'cream' | 'night';

const TONES: Record<PanelTone, { fill: string; edge: string | null; surface: Surface }> = {
  /** Riveted tin plate: game information. */
  tin: { fill: palette.teal, edge: palette.turquoise, surface: 'tin' },
  /** Lottery paper: progress and texts. */
  paper: { fill: palette.paper, edge: palette.goldDark, surface: 'paper' },
  cream: { fill: palette.cream, edge: palette.goldDark, surface: 'paper' },
  night: { fill: palette.night, edge: null, surface: 'dark' },
};

export interface PanelProps extends Omit<ViewProps, 'style'> {
  tone: PanelTone;
  children?: ReactNode;
  /** Replaces the inner edge (gold for "this one"). */
  edge?: string;
  /** Outer box: margins, flex. */
  style?: StyleProp<ViewStyle>;
  /** Inner box: padding, gap, direction. */
  contentStyle?: StyleProp<ViewStyle>;
}

/** The box everything sits on: dark outline, inner edge and a hard shadow. */
export function Panel({ tone, children, edge, style, contentStyle, ...rest }: PanelProps) {
  const { fill, surface, ...base } = TONES[tone];
  const inner = edge ?? base.edge;
  return (
    <View {...rest} style={[styles.outer, { backgroundColor: fill }, style]}>
      <View
        style={[
          styles.inner,
          inner ? { borderWidth: outlineWidth, borderColor: inner } : null,
          contentStyle,
        ]}
      >
        <SurfaceContext value={surface}>{children}</SurfaceContext>
      </View>
      {tone === 'tin' ? RIVETS.map((at, i) => <View key={i} style={[styles.rivet, at]} />) : null}
    </View>
  );
}

const IN = 4;
const RIVETS = [
  { top: IN, left: IN },
  { top: IN, right: IN },
  { bottom: IN, left: IN },
  { bottom: IN, right: IN },
] as const;

/** Small dark box for a value ("$4", "nv 1"): accents are readable inside, whatever is outside. */
export function Chip({
  children,
  style,
  ...rest
}: Omit<ViewProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  return (
    <View {...rest} style={[styles.chip, style]}>
      <SurfaceContext value="dark">{children}</SurfaceContext>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { borderWidth: outlineWidth, borderColor: palette.outline, boxShadow: shadows.hard },
  inner: { flexGrow: 1, padding: spacing.sm },
  rivet: {
    position: 'absolute',
    width: 4,
    height: 4,
    backgroundColor: palette.cream,
    pointerEvents: 'none',
  },
  chip: {
    backgroundColor: palette.night,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
