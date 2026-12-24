import type { JokerInstance } from '@naipes/engine';
import { StyleSheet, View } from 'react-native';
import { ArtWindow } from '@/components/shared/ArtWindow';
import { EditionStrip, editionColor } from '@/components/shared/EditionTag';
import { es, JOKER_TEXTS, RARITY_TEXTS } from '@/i18n/es';
import { RarityTag, rarityOf } from '@/components/shared/RarityTag';
import { JokerArt } from '@/components/shared/JokerArt';
import { Button, Text } from '@/ui/primitives';
import { Sheet } from '@/components/shared/Sheet';
import { spacing } from '@/theme/tokens';

export function JokerDetailSheet({
  joker,
  onClose,
  action,
}: {
  joker: JokerInstance | null;
  onClose: () => void;
  /** Extra action (e.g. sell in the shop). */
  action?: { label: string; onPress: () => void; testID?: string };
}) {
  const text = joker
    ? (JOKER_TEXTS[joker.jokerId] ?? { name: joker.jokerId, description: '' })
    : null;
  const rarity = joker ? rarityOf(joker.jokerId) : undefined;
  return (
    <Sheet
      visible={!!joker}
      title={text?.name ?? ''}
      onClose={onClose}
      testID="joker-detail"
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
      {joker?.edition ? (
        <EditionStrip edition={joker.edition} testID="joker-detail-edition" />
      ) : null}
      <View style={styles.actions}>
        {action ? (
          <Button
            testID={action.testID}
            variant="secondary"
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
