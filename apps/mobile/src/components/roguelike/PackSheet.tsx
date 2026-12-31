import { MIDNIGHT_PASS_ID, type OpenPack, type RunState } from '@naipes/engine';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion, ZoomIn } from 'react-native-reanimated';
import { initialWindowMetrics } from 'react-native-safe-area-context';
import { ArtWindow } from '@/components/shared/ArtWindow';
import { JokerArt } from '@/components/shared/JokerArt';
import { JOKER_ART } from '@/components/shared/joker-drawings';
import { CardFace } from '@/components/shared/CardFace';
import { BURST_DRAWING, consumableDrawing, packDrawing } from '@/components/shared/item-drawings';
import { PixelArt } from '@/components/shared/pixel-art';
import { RarityTag, rarityOf } from '@/components/shared/RarityTag';
import { haptics, playSound } from '@/feedback/feedback';
import { useGame } from '@/game/store';
import {
  CONSUMABLE_TEXTS,
  ENHANCEMENT_TEXTS,
  es,
  JOKER_TEXTS,
  PACK_TEXTS,
  RANK_NAMES,
  RARITY_TEXTS,
  SUIT_NAMES,
} from '@/i18n/es';
import { layout, motion, outlineWidth, palette, spacing, typography } from '@/theme/tokens';
import { Button, Text } from '@/ui/primitives';
import { SurfaceContext } from '@/ui/surface';
import { useArmed } from '@/ui/useArmed';

/** Size of one pixel of the pack at the top. */
const PACK_PIXEL = 5;
const noop = () => {};

type PackItem = OpenPack['items'][number];

/** What a player reads about an option: its name, what it does and (for cards) what it adds. */
function describe(item: PackItem): { name: string; description: string; note?: string } {
  if (item.kind === 'joker') {
    const text = JOKER_TEXTS[item.jokerId];
    return { name: text?.name ?? item.jokerId, description: text?.description ?? '' };
  }
  if (item.kind === 'consumable') {
    const text = CONSUMABLE_TEXTS[item.consumableId];
    return {
      name: text?.name ?? item.consumableId,
      // "Gemelo. Gemelo…" would say it twice.
      description:
        text && text.kind !== text.name
          ? `${text.kind}. ${text.description}`
          : (text?.description ?? ''),
    };
  }
  const enhancement = ENHANCEMENT_TEXTS[item.enhancement];
  return {
    name: es.packs.cardItem(RANK_NAMES[item.rank], SUIT_NAMES[item.suit]),
    description: enhancement ? `${enhancement.name}: ${enhancement.description}` : '',
    note: enhancement?.name,
  };
}

interface OptionProps {
  item: PackItem;
  index: number;
  error: boolean;
  onPress: () => void;
}

const optionProps = ({ item, index, onPress }: OptionProps) => {
  const { name, description } = describe(item);
  const rarity = item.kind === 'joker' ? rarityOf(item.jokerId) : undefined;
  const said = [
    `${name}: ${description}`,
    rarity ? es.rarity.a11y(RARITY_TEXTS[rarity]?.name ?? rarity) : '',
    item.kind === 'card' ? es.packs.cardNote : '',
    item.taken ? es.packs.taken : '',
  ];
  return {
    testID: `pack-item-${index}`,
    accessibilityRole: 'button',
    accessibilityLabel: said.filter(Boolean).join('. '),
    accessibilityHint: item.taken ? undefined : es.packs.pickHint,
    accessibilityState: { disabled: item.taken, selected: item.taken },
    onPress: item.taken ? undefined : onPress,
  } as const;
};

function Taken() {
  return (
    <Text variant="caption" center style={styles.taken}>
      {es.packs.taken}
    </Text>
  );
}

function LegendaryArt({ jokerId }: { jokerId: string }) {
  const reduced = useReducedMotion();
  const drawing = JOKER_ART[jokerId];
  if (reduced || !drawing) return <JokerArt jokerId={jokerId} size={64} />;
  const silhouette = {
    ...drawing,
    colors: Object.fromEntries(
      Object.keys(drawing.colors).map((color) => [color, 'goldDark'] as const),
    ),
  };
  return (
    <View pointerEvents="none" style={styles.legendaryArt}>
      <PixelArt drawing={silhouette} width={64} />
      <Animated.View
        entering={FadeIn.delay(100).duration(motion.duration.slow)}
        style={StyleSheet.absoluteFill}
      >
        <JokerArt jokerId={jokerId} size={64} />
      </Animated.View>
    </View>
  );
}

/** A joker or a consumable: a paper row with its picture. */
function RowOption(props: OptionProps) {
  const { item, error } = props;
  if (item.kind === 'card') return null;
  const { name, description } = describe(item);
  const rarity = item.kind === 'joker' ? rarityOf(item.jokerId) : undefined;
  return (
    <Pressable
      {...optionProps(props)}
      style={({ pressed }) => [
        styles.row,
        rarity === 'legendary' && styles.legendary,
        pressed && !item.taken && styles.pressed,
        item.taken && styles.dimmed,
        error && styles.rowError,
      ]}
    >
      <SurfaceContext value="paper">
        <ArtWindow>
          {item.kind === 'joker' ? (
            rarity === 'legendary' ? (
              <LegendaryArt jokerId={item.jokerId} />
            ) : (
              <JokerArt jokerId={item.jokerId} size={64} />
            )
          ) : (
            <PixelArt drawing={consumableDrawing(item.consumableId)} width={64} />
          )}
        </ArtWindow>
        <View style={styles.rowText}>
          <View style={styles.rowTitle}>
            <Text variant="subtitle">{name}</Text>
            {rarity ? <RarityTag rarity={rarity} /> : null}
          </View>
          <Text variant="caption" tone="muted">
            {description}
          </Text>
          {item.taken ? <Taken /> : null}
        </View>
      </SurfaceContext>
    </Pressable>
  );
}

/** A card: its face, with the name and the enhancement below. */
function CardOption(props: OptionProps) {
  const { item, error } = props;
  if (item.kind !== 'card') return null;
  const enhancement = ENHANCEMENT_TEXTS[item.enhancement];
  return (
    <Pressable
      {...optionProps(props)}
      style={({ pressed }) => [
        styles.card,
        pressed && !item.taken && styles.pressed,
        item.taken && styles.dimmed,
        error && styles.rowError,
      ]}
    >
      <CardFace card={item} />
      <Text variant="caption" center>
        {describe(item).name}
      </Text>
      {enhancement ? (
        <>
          <Text
            variant="caption"
            center
            style={[styles.enhancement, enhancement.timing === 'held' && styles.held]}
          >
            {enhancement.name}
          </Text>
          <Text variant="caption" tone="muted" center>
            {enhancement.description}
          </Text>
        </>
      ) : null}
      {item.taken ? <Taken /> : null}
    </Pressable>
  );
}

/**
 * The open pack, over the shop. It cannot be dismissed: the player picks or skips. Shown whenever
 * the run has an open pack, so it comes back after the app was closed. `onPicked` tells the shop
 * what was just added, for its notice.
 */
export function PackSheet({
  run,
  onPicked,
}: {
  run: RunState;
  onPicked: (message: string) => void;
}) {
  // The body (and its error and armed-skip state) unmounts when the pack closes, so the next
  // pack of the same shop visit starts clean.
  return run.openPack ? <PackSheetBody open={run.openPack} onPicked={onPicked} /> : null;
}

function PackSheetBody({
  open,
  onPicked,
}: {
  open: OpenPack;
  onPicked: (message: string) => void;
}) {
  const pickFromPack = useGame((s) => s.pickFromPack);
  const skipPack = useGame((s) => s.skipPack);
  const reduced = useReducedMotion();
  const [error, setError] = useState<{ index: number; message: string } | null>(null);
  const [armedSkip, setArmedSkip] = useArmed();

  // Every pick takes one option, so the picks made plus the picks left is the pack's total.
  const picked = open.items.filter((item) => item.taken).length;
  const total = picked + open.picksLeft;
  const nothingPicked = picked === 0;
  const hasCard = open.items.some((item) => item.kind === 'card');
  const hasLegendary = open.items.some(
    (item) => item.kind === 'joker' && rarityOf(item.jokerId) === 'legendary',
  );

  const onPick = (index: number) => {
    const item = open.items[index]!;
    const code = pickFromPack(index);
    if (code === null) {
      setError(null);
      playSound('select');
      haptics.select();
      const { name, note } = describe(item);
      onPicked(
        item.kind === 'card'
          ? es.packs.cardAdded(note ? `${name}, ${note}` : name)
          : es.packs.added(name),
      );
      return;
    }
    haptics.limit();
    setError({
      index,
      message:
        code === 'NO_JOKER_SLOT'
          ? es.packs.errors.noJokerSlot
          : code === 'NO_CONSUMABLE_SLOT'
            ? es.packs.errors.noConsumableSlot
            : es.packs.errors.generic,
    });
  };

  const onSkip = () => {
    if (nothingPicked && !armedSkip) return setArmedSkip(true);
    setArmedSkip(null);
    skipPack();
  };

  const renderOption = (item: PackItem, index: number) => {
    const Option = item.kind === 'card' ? CardOption : RowOption;
    return (
      <Option
        key={index}
        item={item}
        index={index}
        error={error?.index === index}
        onPress={() => onPick(index)}
      />
    );
  };

  return (
    // No way out but picking or skipping: the Android back button does nothing.
    <Modal
      visible
      animationType="none"
      onRequestClose={noop}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.screen} testID="pack-sheet" accessibilityViewIsModal>
        <ScrollView contentContainerStyle={styles.content} indicatorStyle="white">
          <Animated.View
            entering={(reduced ? FadeIn : ZoomIn).duration(motion.duration.base)}
            style={styles.header}
          >
            <PixelArt drawing={BURST_DRAWING} width={BURST_DRAWING.rows[0]!.length * PACK_PIXEL} />
            <PixelArt drawing={packDrawing(open.packId)} width={16 * PACK_PIXEL} />
          </Animated.View>
          <Text variant="display" center accessibilityRole="header">
            {open.packId === MIDNIGHT_PASS_ID
              ? es.shop.midnightPass
              : (PACK_TEXTS[open.packId]?.name ?? open.packId)}
          </Text>
          {hasLegendary ? (
            <Text variant="caption" tone="money" center>
              {es.packs.legendaryReveal}
            </Text>
          ) : null}
          <View style={styles.pick}>
            <Text variant="subtitle" center style={styles.pickChip}>
              {es.packs.pick(total, open.picksLeft)}
            </Text>
          </View>
          <Text variant="caption" tone="muted" center>
            {hasCard ? es.packs.cardNote : es.packs.pickHint}
          </Text>
          <View style={hasCard ? styles.cards : styles.rows}>{open.items.map(renderOption)}</View>
        </ScrollView>
        <View style={styles.errorSlot}>
          <Text
            testID="pack-error"
            variant="caption"
            tone="danger"
            center
            accessibilityLiveRegion="assertive"
          >
            {error?.message ?? ''}
          </Text>
        </View>
        <Button
          testID="pack-skip"
          variant="secondary"
          label={
            nothingPicked ? (armedSkip ? es.packs.skipConfirm : es.packs.skip) : es.packs.skipRest
          }
          onPress={onSkip}
        />
      </View>
    </Modal>
  );
}

const insets = initialWindowMetrics?.insets;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: layout.gutter,
    paddingTop: insets?.top ?? 0,
    paddingBottom: (insets?.bottom ?? 0) + spacing.lg,
    backgroundColor: palette.night,
  },
  content: { flexGrow: 1, paddingVertical: spacing.md, gap: spacing.sm },
  header: { alignItems: 'center' },
  legendaryArt: { backgroundColor: palette.night },
  pick: { alignItems: 'center' },
  pickChip: {
    color: palette.outline,
    backgroundColor: palette.turquoise,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  // In the middle of what is left, closer to the thumb.
  rows: { flexGrow: 1, justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  cards: {
    flexGrow: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.packRow.minHeight,
    padding: spacing.sm,
    backgroundColor: palette.cream,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
  },
  legendary: { borderColor: palette.gold },
  rowText: { flex: 1, gap: spacing.xs },
  rowTitle: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  card: {
    width: layout.packCard.width + 2 * outlineWidth,
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: outlineWidth,
    borderColor: 'transparent',
  },
  enhancement: {
    color: palette.outline,
    backgroundColor: palette.gold,
    paddingHorizontal: spacing.xs,
  },
  // Outlined, like its tag on the card: it acts while the card stays in the hand.
  held: {
    color: palette.cream,
    backgroundColor: 'transparent',
    borderWidth: outlineWidth,
    borderColor: palette.cream,
  },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  dimmed: { opacity: 0.6 },
  rowError: { borderColor: palette.red },
  taken: {
    alignSelf: 'center',
    color: palette.outline,
    backgroundColor: palette.turquoise,
    paddingHorizontal: spacing.xs,
  },
  // Two lines reserved, so showing the error never moves the list or the skip button.
  errorSlot: {
    minHeight: typography.caption.lineHeight * 2 + spacing.xs,
    justifyContent: 'center',
  },
});
