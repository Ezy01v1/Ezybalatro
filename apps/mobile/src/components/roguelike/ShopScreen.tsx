import {
  DEFAULT_CONTENT,
  findConsumable,
  jokerFits,
  jokerSellValue,
  jokerSlotsFor,
  nextRerollCost,
  midnightPassChoices,
  shopOfferPrice,
  type RunState,
  type ShopOffer,
} from '@naipes/engine';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { JokerArt } from '@/components/shared/JokerArt';
import { EditionStrip, editionDetail } from '@/components/shared/EditionTag';
import { consumableDrawing, packDrawing, VOUCHER_DRAWING } from '@/components/shared/item-drawings';
import { PixelArt } from '@/components/shared/pixel-art';
import { RarityTag, rarityOf } from '@/components/shared/RarityTag';
import { playSound } from '@/feedback/feedback';
import { formatMoney } from '@/game/format';
import { useGame } from '@/game/store';
import {
  BOSS_TEXTS,
  CONSUMABLE_TEXTS,
  es,
  JOKER_TEXTS,
  PACK_TEXTS,
  RARITY_TEXTS,
  VOUCHER_TEXTS,
} from '@/i18n/es';
import { layout, outlineWidth, palette, shadows, spacing } from '@/theme/tokens';
import { Awning } from '@/ui/Awning';
import { HelpButton } from '@/ui/HelpButton';
import { Notice } from '@/ui/Notice';
import { Chip, Panel } from '@/ui/Panel';
import { Button, Screen, Text } from '@/ui/primitives';
import { useArmed } from '@/ui/useArmed';
import { useTransientNotice } from '@/ui/useTransientNotice';
import { ConsumableSheet } from './ConsumableSheet';
import { ConsumableTray } from './ConsumableTray';
import { DeckSheet } from './DeckSheet';
import { JokerDetailSheet } from './JokerDetailSheet';
import { JokerRail } from './JokerRail';
import { OfferCard, VoucherTicket, type OfferProps } from './OfferCard';
import { PackSheet } from './PackSheet';
import { TagPills } from './TagPills';
import { VoucherPills } from './VoucherPills';

/** Multiples of the grid of each drawing. */
const JOKER_ART_SIZE = 96;
const ITEM_ART_SIZE = 48;

/** What an offer shows. The engine decides if it can be bought; this only explains what is missing. */
function offerProps(offer: ShopOffer, index: number, run: RunState): Omit<OfferProps, 'onBuy'> {
  const price = shopOfferPrice(run, offer);
  const missing = price - run.money;
  const short = missing > 0 ? es.shop.missing(missing) : null;
  const noConsumableRoom = run.consumables.length >= run.config.consumableSlots;
  const base = { index, price, sold: offer.sold };
  const status = (blocked: string | null) => (offer.sold ? null : (blocked ?? short));
  switch (offer.kind) {
    case 'joker': {
      const text = JOKER_TEXTS[offer.jokerId];
      const rarity = rarityOf(offer.jokerId) ?? 'common';
      const edition = offer.edition;
      return {
        ...base,
        art: <JokerArt jokerId={offer.jokerId} size={JOKER_ART_SIZE} />,
        title: text?.name ?? offer.jokerId,
        description: text?.description ?? '',
        tag:
          rarity === 'common' ? undefined : (
            <RarityTag rarity={rarity} testID={`offer-rarity-${index}`} />
          ),
        extra: edition ? (
          <EditionStrip edition={edition} testID={`offer-edition-${index}`} />
        ) : undefined,
        extraLabel: [
          rarity === 'common' ? '' : es.rarity.a11y(RARITY_TEXTS[rarity]?.name ?? rarity),
          edition ? editionDetail(edition) : '',
        ]
          .filter(Boolean)
          .join('. '),
        status: status(jokerFits(run, edition) ? null : es.shop.full),
      };
    }
    case 'consumable': {
      const text = CONSUMABLE_TEXTS[offer.consumableId];
      // Consumables that ask for cards can only be used in a blind: say so before buying.
      const where = findConsumable(offer.consumableId)?.targets
        ? es.consumables.whereBlind
        : es.consumables.whereAny;
      return {
        ...base,
        art: <PixelArt drawing={consumableDrawing(offer.consumableId)} width={ITEM_ART_SIZE} />,
        title: text?.name ?? offer.consumableId,
        description: text?.description ?? '',
        extra: (
          <Text variant="caption" center>
            {where}
          </Text>
        ),
        extraLabel: where,
        status: status(noConsumableRoom ? es.shop.fullConsumables : null),
      };
    }
    case 'pack': {
      const text = PACK_TEXTS[offer.packId];
      const def = DEFAULT_CONTENT.packs.find((p) => p.id === offer.packId);
      const noRoom =
        def?.kind === 'joker' && run.jokers.length >= jokerSlotsFor(run)
          ? es.shop.noJokerSlot
          : def?.kind === 'consumable' && noConsumableRoom
            ? es.shop.noConsumableSlot
            : null;
      return {
        ...base,
        art: <PixelArt drawing={packDrawing(offer.packId)} width={ITEM_ART_SIZE} />,
        title: text?.name ?? offer.packId,
        line2: def ? es.shop.packPick(def.size, def.picks) : undefined,
        description: text?.description ?? '',
        status: status(noRoom),
      };
    }
    case 'voucher': {
      const text = VOUCHER_TEXTS[offer.voucherId];
      return {
        ...base,
        art: <PixelArt drawing={VOUCHER_DRAWING} width={ITEM_ART_SIZE} />,
        title: text?.name ?? offer.voucherId,
        description: text?.description ?? '',
        status: status(null),
      };
    }
  }
}

function SectionTitle({ children }: { children: string }) {
  return (
    <Text variant="caption" accessibilityRole="header">
      {children}
    </Text>
  );
}

/** Offers in rows of two of the same height. */
function OfferPairs({ offers, tone }: { offers: OfferProps[]; tone?: 'cream' | 'paper' }) {
  const rows = offers.flatMap((_, i) => (i % 2 ? [] : [offers.slice(i, i + 2)]));
  return rows.map((row) => (
    <View key={row[0]!.index} style={styles.pair}>
      {row.map((offer) => (
        <OfferCard key={`${offer.index}-${offer.title}`} {...offer} tone={tone} />
      ))}
      {row.length === 1 ? <View style={styles.filler} /> : null}
    </View>
  ));
}

export function ShopScreen({ run, onHelp }: { run: RunState; onHelp?: () => void }) {
  const buy = useGame((s) => s.buy);
  const openMidnightPass = useGame((s) => s.openMidnightPass);
  const reroll = useGame((s) => s.reroll);
  const sellJoker = useGame((s) => s.sellJoker);
  const leaveShop = useGame((s) => s.leaveShop);
  const moveJoker = useGame((s) => s.moveJoker);
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = run.jokers.find((j) => j.instanceId === detailId) ?? null;
  // No time limit: closing the sheet is what cancels the sale.
  const [armedSell, setArmedSell] = useArmed<string>(null);
  const [consumableId, setConsumableId] = useState<string | null>(null);
  const [deckOpen, setDeckOpen] = useState(false);
  const [notice, showNotice] = useTransientNotice();

  const onBuy = (index: number) => {
    const offer = run.shop[index];
    const code = buy(index);
    if (code === null) {
      playSound(offer?.kind === 'pack' ? 'deal' : 'coin');
      if (offer?.kind === 'voucher')
        showNotice(es.shop.voucherBought(VOUCHER_TEXTS[offer.voucherId]?.short ?? offer.voucherId));
    } else if (code === 'NO_JOKER_SLOT') showNotice(es.shop.noJokerSlot);
    else if (code === 'NO_CONSUMABLE_SLOT')
      showNotice(offer?.kind === 'pack' ? es.shop.noConsumableSlot : es.consumables.errors.noSlot);
  };
  // Grouped on screen; the index (and test ids) stay the position in run.shop.
  const offersOf = (kind: ShopOffer['kind']): OfferProps[] =>
    run.shop.flatMap((offer, index) =>
      offer.kind === kind ? [{ ...offerProps(offer, index, run), onBuy }] : [],
    );
  const jokerOffers = offersOf('joker');
  const consumableOffers = offersOf('consumable');
  const packOffers = offersOf('pack');
  const voucherOffers = offersOf('voucher');
  const rerollCost = nextRerollCost(run);
  const hasMidnightChoice = midnightPassChoices(run).length > 0;
  const hasJokerSpace = jokerFits(run);
  const nextLabel =
    run.blind === 'boss' ? es.shop.nextBoss(BOSS_TEXTS[run.bossId]?.name ?? '') : es.shop.next;

  return (
    <Screen>
      <Awning />
      <Panel tone="tin" style={styles.header} contentStyle={styles.headerRow}>
        <Text variant="title" accessibilityRole="header" style={styles.title}>
          {es.shop.title}
        </Text>
        <Chip>
          <Text variant="numeric" tone="money">
            {formatMoney(run.money)}
          </Text>
        </Chip>
        {onHelp ? <HelpButton onPress={onHelp} /> : null}
      </Panel>
      <ScrollView contentContainerStyle={styles.content}>
        {run.midnightPass === 'available' ? (
          <Panel tone="cream" contentStyle={styles.section}>
            <SectionTitle>{es.shop.midnightPass}</SectionTitle>
            <Text variant="caption">
              {!hasMidnightChoice
                ? es.shop.midnightNoChoices
                : hasJokerSpace
                  ? es.shop.midnightReady
                  : es.shop.noJokerSlot}
            </Text>
            <Button
              testID="open-midnight-pass"
              label={es.shop.midnightOpen}
              disabled={!hasMidnightChoice || !hasJokerSpace}
              onPress={openMidnightPass}
            />
          </Panel>
        ) : null}
        <View style={styles.section}>
          <Text variant="caption" tone="muted">
            {es.shop.yourJokers}
          </Text>
          <JokerRail
            jokers={run.jokers}
            slots={jokerSlotsFor(run)}
            onPressJoker={setDetailId}
            onMove={moveJoker}
          />
        </View>
        <View style={styles.section}>
          <Text variant="caption" tone="muted">
            {es.shop.yourConsumables}
          </Text>
          <View style={styles.inventory}>
            <View style={styles.tray}>
              <ConsumableTray run={run} variant="wide" onPress={setConsumableId} />
            </View>
            <Button
              testID="deck-open"
              variant="ghost"
              label={`${es.consumables.deck.open} · ${run.deck.length}`}
              accessibilityLabel={es.consumables.deck.openA11y(run.deck.length)}
              onPress={() => setDeckOpen(true)}
              style={styles.deck}
            />
          </View>
        </View>
        {jokerOffers.length > 0 ? (
          <View style={styles.section}>
            <SectionTitle>{es.shop.jokers}</SectionTitle>
            <View style={styles.shelf}>
              <OfferPairs offers={jokerOffers} />
            </View>
          </View>
        ) : null}
        {consumableOffers.length > 0 ? (
          <View style={styles.section}>
            <SectionTitle>{es.shop.consumables}</SectionTitle>
            <OfferPairs offers={consumableOffers} />
          </View>
        ) : null}
        <View style={styles.section}>
          <Button
            testID="reroll-button"
            variant="secondary"
            label={
              run.freeRerolls > 0
                ? es.shop.freeRerolls(run.freeRerolls)
                : es.shop.reroll(rerollCost)
            }
            inactive={run.money < rerollCost}
            onPress={run.money < rerollCost ? undefined : () => reroll()}
          />
          <Text variant="caption" tone="muted" center style={styles.scope}>
            {es.shop.rerollScope}
          </Text>
        </View>
        {packOffers.length > 0 ? (
          <View style={styles.section}>
            <SectionTitle>{es.shop.packs}</SectionTitle>
            <OfferPairs offers={packOffers} tone="paper" />
          </View>
        ) : null}
        {voucherOffers.length > 0 ? (
          <View style={styles.section}>
            <SectionTitle>{es.shop.voucher}</SectionTitle>
            {voucherOffers.map((offer) => (
              <VoucherTicket key={offer.index} {...offer} />
            ))}
          </View>
        ) : null}
        <VoucherPills voucherIds={run.vouchers} />
        <TagPills tagIds={run.tags} />
      </ScrollView>
      <View style={styles.footer}>
        {/* Over the offers, so it is seen wherever the list is and never moves it. */}
        {notice ? (
          <View style={styles.notice}>
            <Notice message={notice} />
          </View>
        ) : null}
        <Button testID="next-blind-button" label={nextLabel} onPress={leaveShop} />
      </View>
      <ConsumableSheet
        run={run}
        instanceId={consumableId}
        onClose={() => setConsumableId(null)}
        onUsed={showNotice}
      />
      <DeckSheet visible={deckOpen} run={run} onClose={() => setDeckOpen(false)} />
      <PackSheet run={run} onPicked={showNotice} />
      <JokerDetailSheet
        joker={detail}
        onClose={() => {
          setDetailId(null);
          setArmedSell(null);
        }}
        action={
          detail
            ? {
                testID: 'sell-button',
                armed: armedSell === detail.instanceId,
                hint: es.shop.sellHint,
                label:
                  armedSell === detail.instanceId
                    ? es.shop.sellConfirm(jokerSellValue(detail))
                    : es.shop.sell(jokerSellValue(detail)),
                onPress: () => {
                  if (armedSell !== detail.instanceId) return setArmedSell(detail.instanceId);
                  sellJoker(detail.instanceId);
                  playSound('coin');
                  setDetailId(null);
                  setArmedSell(null);
                },
              }
            : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginHorizontal: layout.gutter, marginTop: spacing.sm, marginBottom: spacing.md },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  title: { flex: 1 },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg, paddingBottom: spacing.xl },
  section: { gap: spacing.sm },
  inventory: { flexDirection: 'row', gap: spacing.sm },
  tray: { flex: 1 },
  deck: { minHeight: layout.consumableSlot.heightWide },
  // The wooden shelf of the stall.
  shelf: {
    padding: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.md,
    backgroundColor: palette.goldDark,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    boxShadow: shadows.hard,
  },
  pair: { flexDirection: 'row', gap: spacing.sm },
  filler: { flex: 1 },
  scope: { marginTop: spacing.xs },
  footer: { paddingHorizontal: layout.gutter, paddingTop: spacing.sm, paddingBottom: spacing.sm },
  notice: {
    position: 'absolute',
    left: layout.gutter,
    right: layout.gutter,
    bottom: '100%',
    marginBottom: spacing.xs,
    pointerEvents: 'none',
  },
});
