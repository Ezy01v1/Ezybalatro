import { StyleSheet, View } from 'react-native';
import { sealDrawing } from './item-drawings';
import { PixelArt } from './pixel-art';

/** The wax seal of a card. Decorative: the card reads the name of its seal aloud. */
export function SealMark({
  seal,
  size = 'card',
  testID,
}: {
  /** Engine seal id. Unknown ids paint nothing. */
  seal: string;
  /** `card` sits in the lower left corner, the part a fan leaves visible; `tile` flows. */
  size?: 'card' | 'tile';
  testID?: string;
}) {
  const drawing = sealDrawing(seal);
  if (!drawing) return null;
  return (
    <View testID={testID} pointerEvents="none" style={size === 'card' && styles.onCard}>
      <PixelArt drawing={drawing} width={18} />
    </View>
  );
}

const styles = StyleSheet.create({
  onCard: { position: 'absolute', left: 3, bottom: 5 },
});
