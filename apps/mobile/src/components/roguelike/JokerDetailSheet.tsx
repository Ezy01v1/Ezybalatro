import { copiedJoker, JOKERS, type JokerInstance } from '@naipes/engine';
import { StyleSheet, View } from 'react-native';
import { ArtWindow } from '@/components/shared/ArtWindow';
import { EditionStrip, editionColor } from '@/components/shared/EditionTag';
import { useGame } from '@/game/store';
import { es, JOKER_TEXTS, RARITY_TEXTS } from '@/i18n/es';
import { RarityTag, rarityOf } from '@/components/shared/RarityTag';
import { JokerArt } from '@/components/shared/JokerArt';
import { Button, Text } from '@/ui/primitives';
import { Sheet } from '@/components/shared/Sheet';
import { spacing } from '@/theme/tokens';

/** For a joker that copies: who it is copying now, given the order of the row. */
function useCopying(joker: JokerInstance | null): string | null {
  const jokers = useGame((s) => s.run?.jokers);
  if (!joker || !jokers || !JOKERS.find((j) => j.id === joker.jokerId)?.copies) return null;
  const index = jokers.findIndex((j) => j.instanceId === joker.instanceId);
  if (index < 0) return null;
  const copied = copiedJoker(jokers, index);
  return copied
    ? es.game.copying(JOKER_TEXTS[copied.jokerId]?.name ?? copied.jokerId)
    : es.game.copyingNobody;
}

export function JokerDetailSheet({
  joker,
  onClose,
  action,
}: {
  joker: JokerInstance | null;
  onClose: () => void;
  /** Extra action (e.g. sell in the shop). */
  action?: {
    label: string;
    onPress: () => void;
    testID?: string;
    /** Waiting for the second tap: the button turns red and `hint` says what it does. */
    armed?: boolean;
    hint?: string;
  };
}) {
  const text = joker
    ? (JOKER_TEXTS[joker.jokerId] ?? { name: joker.jokerId, description: '' })
    : null;
  const copying = useCopying(joker);
  const rarity = joker ? rarityOf(joker.jokerId) : undefined;
  return (
    <Sheet
      visible={!!joker}
      title={text?.name ?? ''}
      onClose={onClose}
      testID="joker-detail"
      nativeGestures={!!action}
      art={
        joker ? (
          <ArtWindow large edge={joker.edition ? editionColor(joker.edition) : undefined}>
            <JokerArt jokerId={joker.jokerId} size={96} />
          </ArtWindow>
        ) : null
      }
    >
      {rarity ? (
        <View style={styles.rarity}>
          <RarityTag
            rarity={rarity}
            label={es.rarity.detail(RARITY_TEXTS[rarity]?.name ?? '')}
            testID="joker-detail-rarity"
          />
        </View>
      ) : null}
      <Text variant="body" center>
        {text?.description}
      </Text>
      {copying ? (
        <Text variant="bodyMedium" center testID="joker-detail-copying">
          {copying}
        </Text>
      ) : null}
      {joker?.edition ? (
        <EditionStrip edition={joker.edition} testID="joker-detail-edition" />
      ) : null}
      {action?.armed && action.hint ? (
        <Text
          variant="bodyMedium"
          tone="danger"
          center
          accessibilityLiveRegion="polite"
          testID="joker-detail-hint"
        >
          {action.hint}
        </Text>
      ) : null}
      <View style={styles.actions}>
        {action ? (
          <Button
            nativeGesture
            testID={action.testID}
            variant={action.armed ? 'destroy' : 'secondary'}
            label={action.label}
            onPress={action.onPress}
            style={styles.action}
          />
        ) : null}
        <Button label={es.game.close} onPress={onClose} style={styles.action} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  rarity: { alignItems: 'center' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
