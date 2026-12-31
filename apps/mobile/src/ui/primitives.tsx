import { Children, use, type ComponentProps, type ReactNode } from 'react';
import {
  ImageBackground,
  Pressable,
  Text as RNText,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps as RNTextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Pressable as GesturePressable } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  colors,
  fonts,
  outlineWidth,
  palette,
  shadows,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';
import { SurfaceContext, toneColor, type Tone } from './surface';

type Variant = keyof typeof typography;

export interface TextProps extends RNTextProps {
  variant?: Variant;
  tone?: Tone;
  center?: boolean;
}

/** Symbols that only the icon font has, with the "draw as text" mark that may follow them. */
const SYMBOL = /([♠♥♦♣★↻✓⚙½])\uFE0E?/;

/** The symbols inside a string, set in the icon font (a system font would draw emoji). */
function withSymbols(children: ReactNode): ReactNode {
  // Most texts have none: they go through untouched.
  if (!Children.toArray(children).some((c) => typeof c === 'string' && SYMBOL.test(c)))
    return children;
  return Children.map(children, (child) => {
    if (typeof child !== 'string' || !SYMBOL.test(child)) return child;
    // Splitting by a captured group: the odd positions are the symbols.
    return child.split(SYMBOL).map((part, i) =>
      i % 2 === 1 ? (
        <RNText key={i} style={styles.symbol}>
          {part}
        </RNText>
      ) : (
        part
      ),
    );
  });
}

/** Text that only takes tokens. Scales with the system text size unless capped by the caller. */
export function Text({
  variant = 'body',
  tone = 'fg',
  center,
  style,
  children,
  ...rest
}: TextProps) {
  const surface = use(SurfaceContext);
  return (
    <RNText
      {...rest}
      style={[
        typography[variant] as TextStyle,
        { color: toneColor(tone, surface) },
        // Red on paper or tin is hard to read: errors get their own dark strip there.
        tone === 'danger' && surface !== 'dark' && styles.dangerStrip,
        center && styles.center,
        style,
      ]}
    >
      {withSymbols(children)}
    </RNText>
  );
}

interface ButtonAppearance {
  label: string;
  /** Secondary detail shown after the label ("Jugar mano 3"). */
  detail?: string;
  /** `primary` (gold) is the one main action of a screen; `buy` (turquoise) pays for an offer; `danger`
   * (red edge) leads to something that cannot be undone and `destroy` (red) does it. */
  variant?: 'primary' | 'buy' | 'secondary' | 'ghost' | 'danger' | 'destroy';
  style?: StyleProp<ViewStyle>;
  /** For a label that is one symbol: it needs a bigger size than a word. */
  glyph?: boolean;
  /** Shrinks a label that does not fit, instead of cutting it (amounts). */
  fit?: boolean;
  /** Visually and semantically disabled but still announced with a reason. */
  inactive?: boolean;
}

export type ButtonProps = ButtonAppearance &
  (
    | (Omit<PressableProps, 'style' | 'children'> & { nativeGesture?: never })
    | (Omit<ComponentProps<typeof GesturePressable>, 'style' | 'children'> & {
        nativeGesture: true;
      })
  );

export function Button({
  label,
  detail,
  variant = 'primary',
  style,
  glyph,
  fit,
  inactive,
  disabled,
  ...rest
}: ButtonProps) {
  const off = !!(inactive || disabled);
  // A cream edge is invisible on paper: there the ghost button is drawn the other way round.
  const onPaper = use(SurfaceContext) === 'paper' && variant === 'ghost';
  const color = off ? palette.plum : onPaper ? palette.outline : LABEL_COLOR[variant];
  const buttonStyle = ({ pressed }: { pressed: boolean }) => [
    styles.button,
    styles[variant],
    onPaper && styles.ghostOnPaper,
    off && styles.inactive,
    pressed && !off && styles.pressed,
    style,
  ];
  const content = (
    <Text
      variant={glyph ? 'display' : 'button'}
      center
      numberOfLines={1}
      adjustsFontSizeToFit={fit}
      minimumFontScale={fit ? 0.6 : undefined}
      style={{ color }}
    >
      {label}
      {detail ? <Text variant="button" style={{ color }}>{` ${detail}`}</Text> : null}
    </Text>
  );
  const accessibilityState = { disabled: off };

  if (rest.nativeGesture) {
    const { nativeGesture, ...gestureProps } = rest;
    return (
      <GesturePressable
        accessible={nativeGesture}
        accessibilityRole="button"
        accessibilityState={accessibilityState}
        disabled={off}
        {...gestureProps}
        style={buttonStyle}
      >
        {content}
      </GesturePressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={accessibilityState}
      disabled={off}
      {...rest}
      style={buttonStyle}
    >
      {content}
    </Pressable>
  );
}

const BACKGROUNDS = {
  tin: require('../../assets/images/dither-tin.png'),
  plum: require('../../assets/images/dither-plum.png'),
} as const;

export function Screen({
  children,
  style,
  background = 'tin',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** `tin` for the game, `plum` for the menu and the end of a run. */
  background?: keyof typeof BACKGROUNDS;
}) {
  return (
    <ImageBackground source={BACKGROUNDS[background]} resizeMode="repeat" style={styles.screen}>
      <SafeAreaView style={[styles.fill, style]} edges={['top', 'bottom', 'left', 'right']}>
        {children}
      </SafeAreaView>
    </ImageBackground>
  );
}

/** Divider: a hard line with a square stud in the middle. */
export function DecoRule({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[styles.rule, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.ruleLine} />
      <View style={styles.ruleStud} />
      <View style={styles.ruleLine} />
    </View>
  );
}

const LABEL_COLOR = {
  primary: palette.outline,
  buy: palette.outline,
  secondary: palette.cream,
  ghost: palette.cream,
  danger: palette.red,
  destroy: palette.outline,
} as const;

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  symbol: { fontFamily: fonts.icons },
  dangerStrip: { backgroundColor: palette.night, paddingHorizontal: spacing.xs },
  screen: { flex: 1, backgroundColor: colors.bg },
  fill: { flex: 1 },
  button: {
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    boxShadow: shadows.hard,
  },
  primary: { backgroundColor: palette.gold },
  buy: { backgroundColor: palette.turquoise },
  secondary: { backgroundColor: palette.plumHigh },
  ghost: { backgroundColor: palette.night, borderColor: palette.cream },
  ghostOnPaper: { backgroundColor: palette.cream, borderColor: palette.outline },
  danger: { backgroundColor: palette.night, borderColor: palette.red },
  destroy: { backgroundColor: palette.red },
  // Keep the hit area anchored under the finger while the shadow gives press feedback.
  pressed: { boxShadow: shadows.small },
  inactive: {
    backgroundColor: palette.paper,
    borderColor: palette.outline,
    boxShadow: 'none',
  },
  rule: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  ruleLine: { flex: 1, height: outlineWidth, backgroundColor: palette.goldDark },
  ruleStud: { width: 6, height: 6, backgroundColor: palette.gold },
});
