import { SUITS, type RunCard, type RunState, type Suit } from '@naipes/engine';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { EnhancementBadge } from '@/components/shared/EnhancementBadge';
import { SealMark } from '@/components/shared/SealMark';
import { Sheet } from '@/components/shared/Sheet';
import { SuitIcon } from '@/components/shared/SuitIcon';
import { ENHANCEMENT_TEXTS, es, RANK_LABELS, RANK_NAMES, SEAL_TEXTS, SUIT_NAMES } from '@/i18n/es';
import { colors, layout, outlineWidth, palette, spacing, typography } from '@/theme/tokens';
import { Button, Text } from '@/ui/primitives';

/** The body scrolls inside this share of the window: the header and the close button stay put. */
const BODY_MAX_SHARE = 0.6;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Rank high to low; duplicates stay together (same rank, enhancement and seal, then by id for a stable order). */
const byRankDesc = (a: RunCard, b: RunCard) =>
  b.rank - a.rank ||
  (a.enhancement ?? '').localeCompare(b.enhancement ?? '') ||
  (a.seal ?? '').localeCompare(b.seal ?? '') ||
  a.id.localeCompare(b.id);

const cardLabel = (card: RunCard) => {
  const enhancement = card.enhancement ? ENHANCEMENT_TEXTS[card.enhancement]?.name : undefined;
  const seal = card.seal ? SEAL_TEXTS[card.seal]?.name : undefined;
  return [RANK_NAMES[card.rank], enhancement, seal].filter(Boolean).join(' ');
};

/** `drawn`: it already left the draw pile of this blind. */
function Tile({ card, drawn }: { card: RunCard; drawn: boolean }) {
  return (
    <View
      testID={`deck-card-${card.id}`}
      accessible={false}
      style={[styles.tile, drawn && styles.drawn]}
    >
      <Text style={typography.tileIndex} maxFontSizeMultiplier={1}>
        {RANK_LABELS[card.rank]}
      </Text>
      {card.enhancement ? (
        <EnhancementBadge
          enhancement={card.enhancement}
          size="tile"
          testID={`deck-badge-${card.id}`}
        />
      ) : null}
      {card.seal ? <SealMark seal={card.seal} size="tile" testID={`deck-seal-${card.id}`} /> : null}
    </View>
  );
}

function SuitSection({
  suit,
  cards,
  drawn,
}: {
  suit: Suit;
  cards: readonly RunCard[];
  drawn: ReadonlySet<string>;
}) {
  const name = capitalize(SUIT_NAMES[suit]);
  const list = cards.length > 0 ? cards.map(cardLabel).join(', ') : es.consumables.deck.emptySuit;
  const out = cards.filter((c) => drawn.has(c.id));
  const label = es.consumables.deck.suitA11y(name, cards.length, list);
  return (
    <View
      testID={`deck-suit-${suit}`}
      accessible
      accessibilityLabel={
        out.length > 0
          ? `${label}. ${es.consumables.deck.drawnA11y(out.map(cardLabel).join(', '))}`
          : label
      }
      style={styles.section}
    >
      <View style={styles.sectionHeader}>
        <SuitIcon suit={suit} size={14} />
        <Text variant="caption" style={styles.sectionName}>
          {name}
        </Text>
        <Text variant="caption">{cards.length}</Text>
      </View>
      {cards.length > 0 ? (
        <View style={styles.tiles}>
          {cards.map((card) => (
            <Tile key={card.id} card={card} drawn={drawn.has(card.id)} />
          ))}
        </View>
      ) : (
        <Text variant="caption" tone="muted">
          {es.consumables.deck.emptySuit}
        </Text>
      )}
    </View>
  );
}

/**
 * Read-only list of the whole deck by suit. A card is listed under the suit and rank it has now
 * (read from the card, never from its id), so painted or raised cards show up in their new place.
 * In a blind the header also says how many cards are left to draw.
 */
export function DeckSheet({
  visible,
  run,
  onClose,
}: {
  visible: boolean;
  run: RunState;
  onClose: () => void;
}) {
  const { height } = useWindowDimensions();
  const inBlind = run.phase === 'blind';
  // Which cards are out is no secret (they were in the hand); the order of the pile is never shown.
  const pile = new Set(run.drawPile.map((c) => c.id));
  const drawn = new Set(inBlind ? run.deck.filter((c) => !pile.has(c.id)).map((c) => c.id) : []);
  const summary = inBlind
    ? `${es.consumables.deck.total(run.deck.length)} · ${es.consumables.deck.drawLeft(run.drawPile.length)}`
    : es.consumables.deck.total(run.deck.length);
  return (
    <Sheet
      visible={visible}
      title={es.consumables.deck.title}
      onClose={onClose}
      testID="deck-sheet"
    >
      <View style={styles.header}>
        <Text testID="deck-total" center>
          {summary}
        </Text>
        <Text variant="caption" tone="muted">
          {es.consumables.deck.legend}
          {inBlind ? ` ${es.consumables.deck.drawnLegend}` : ''}
        </Text>
      </View>
      <ScrollView
        style={{ maxHeight: height * BODY_MAX_SHARE }}
        contentContainerStyle={styles.body}
        indicatorStyle="black"
        persistentScrollbar
      >
        {SUITS.map((suit) => (
          <SuitSection
            key={suit}
            suit={suit}
            drawn={drawn}
            cards={run.deck.filter((c) => c.suit === suit).sort(byRankDesc)}
          />
        ))}
      </ScrollView>
      <Button testID="deck-close" label={es.game.close} onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  body: { gap: spacing.sm },
  section: {
    gap: spacing.xs,
    padding: 6,
    backgroundColor: palette.paper,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionName: { flex: 1 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tile: {
    width: layout.deckTile.width,
    height: layout.deckTile.height,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card.face,
    borderWidth: outlineWidth,
    borderColor: colors.card.edge,
  },
  drawn: {
    backgroundColor: palette.paper,
    borderStyle: 'dashed',
    borderColor: palette.plum,
  },
});
