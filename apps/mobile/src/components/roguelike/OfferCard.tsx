import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArtWindow } from '@/components/shared/ArtWindow';
import { es } from '@/i18n/es';
import { outlineWidth, palette, shadows, spacing } from '@/theme/tokens';
import { Button, Text } from '@/ui/primitives';
import { SurfaceContext } from '@/ui/surface';

export interface OfferProps {
  /** Position in `run.shop`: the test ids are `offer-<index>` and `buy-<index>`. */
  index: number;
  art: ReactNode;
  title: string;
  /** Rarity tag, over the drawing. */
  tag?: ReactNode;
  /** Second line: "Elige 1 de 3". */
  line2?: string;
  description: string;
  /** Edition strip, or where it can be used, under the description. */
  extra?: ReactNode;
  /** What `tag` and `extra` say, for screen readers. */
  extraLabel?: string;
  /** Why it cannot be bought. */
  status: string | null;
  price: number;
  sold: boolean;
  onBuy: (index: number) => void;
}

const spoken = (offer: OfferProps) =>
  [offer.title, offer.line2, offer.extraLabel, offer.description, offer.status]
    .filter(Boolean)
    .join('. ');

function BuyButton({ offer, label }: { offer: OfferProps; label: string }) {
  const { index, title, price, status, sold, onBuy } = offer;
  const off = sold || !!status;
  return (
    <Button
      testID={`buy-${index}`}
      variant="buy"
      label={sold ? es.shop.bought : price === 0 ? es.shop.free : label}
      accessibilityLabel={sold ? `${title}: ${es.shop.bought}` : es.shop.buyA11y(title, price)}
      accessibilityHint={status ?? undefined}
      inactive={off}
      onPress={off ? undefined : () => onBuy(index)}
      style={styles.buy}
    />
  );
}

/** One offer of a pair: picture, name, effect and the buy button at the bottom. */
export function OfferCard({ tone = 'cream', ...offer }: OfferProps & { tone?: 'cream' | 'paper' }) {
  const { index, art, title, tag, line2, description, extra, status, sold } = offer;
  return (
    <View
      testID={`offer-${index}`}
      style={[styles.card, { backgroundColor: palette[tone] }, sold && styles.sold]}
    >
      <SurfaceContext value="paper">
        <View style={styles.info} accessible accessibilityLabel={spoken(offer)}>
          {tag ? <View style={styles.tag}>{tag}</View> : null}
          <ArtWindow>{art}</ArtWindow>
          <Text variant="subtitle" center>
            {title}
          </Text>
          {line2 ? (
            <Text variant="caption" center>
              {line2}
            </Text>
          ) : null}
          <Text variant="caption" tone="muted" center>
            {description}
          </Text>
          {extra}
        </View>
        {status ? (
          <Text variant="caption" tone="danger" center>
            {status}
          </Text>
        ) : null}
        <BuyButton offer={offer} label={es.shop.buy(offer.price)} />
      </SurfaceContext>
    </View>
  );
}

/** The voucher: a wide ticket, with the price on its stub. */
export function VoucherTicket(offer: OfferProps) {
  const { index, art, title, description, status, price, sold } = offer;
  return (
    <View testID={`offer-${index}`} style={[styles.ticket, sold && styles.sold]}>
      <SurfaceContext value="paper">
        <View style={styles.ticketInfo} accessible accessibilityLabel={spoken(offer)}>
          <ArtWindow>{art}</ArtWindow>
          <View style={styles.ticketText}>
            <Text variant="subtitle">{title}</Text>
            <Text variant="caption" tone="muted">
              {description}
            </Text>
          </View>
        </View>
        <View style={styles.stub}>
          <BuyButton offer={offer} label={`$${price}`} />
          {status ? (
            <Text variant="caption" tone="danger" center>
              {status}
            </Text>
          ) : null}
        </View>
      </SurfaceContext>
      <View style={[styles.notch, styles.notchLeft]} />
      <View style={[styles.notch, styles.notchRight]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: spacing.sm,
    gap: spacing.sm,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    boxShadow: shadows.hard,
  },
  sold: { opacity: 0.55 },
  info: { flexGrow: 1, gap: spacing.xs },
  tag: { alignItems: 'center' },
  buy: { paddingHorizontal: spacing.xs },
  ticket: {
    flexDirection: 'row',
    backgroundColor: palette.cream,
    borderWidth: outlineWidth,
    borderColor: palette.goldDark,
    boxShadow: shadows.hard,
  },
  ticketInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    paddingRight: spacing.sm,
  },
  ticketText: { flex: 1, gap: spacing.xxs },
  stub: { width: 112, justifyContent: 'center', gap: spacing.sm, padding: spacing.md },
  notch: {
    position: 'absolute',
    top: '50%',
    marginTop: -6,
    width: 6,
    height: 12,
    backgroundColor: palette.outline,
  },
  notchLeft: { left: -outlineWidth },
  notchRight: { right: -outlineWidth },
});
