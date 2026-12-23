import type { JokerInstance } from '@naipes/engine';
import { StyleSheet, View } from 'react-native';
import { EDITION_TEXTS, es, JOKER_TEXTS, RARITY_TEXTS } from '@/i18n/es';
import { rarityOf } from '@/components/shared/RarityTag';
import { JokerArt } from '@/components/shared/JokerArt';
import { Button, Text } from '@/ui/primitives';
import { Sheet } from '@/components/shared/Sheet';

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
  return (
    <Sheet visible={!!joker} title={text?.name ?? ''} onClose={onClose} testID="joker-detail">
      {joker ? (
        <View style={styles.art}>
          <JokerArt jokerId={joker.jokerId} size={96} />
        </View>
      ) : null}
      <Text variant="body" center>
        {text?.description}
      </Text>
      {joker && rarityOf(joker.jokerId) ? (
        <Text variant="caption" tone="muted" center testID="joker-detail-rarity">
          {es.rarity.detail(RARITY_TEXTS[rarityOf(joker.jokerId)!]?.name ?? '')}
        </Text>
      ) : null}
      {joker?.edition ? (
        <Text variant="caption" tone="primary" center testID="joker-detail-edition">
          {es.editions.detail(
            EDITION_TEXTS[joker.edition]?.name ?? joker.edition,
            EDITION_TEXTS[joker.edition]?.description ?? '',
          )}
        </Text>
      ) : null}
      {action ? (
        <Button
          testID={action.testID}
          variant="secondary"
          label={action.label}
          onPress={action.onPress}
        />
      ) : null}
      <Button variant="ghost" label={es.game.close} onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({ art: { alignItems: 'center' } });
