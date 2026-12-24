import { StyleSheet, View } from 'react-native';
import { palette } from '@/theme/tokens';
import { BOSS_ART, JOKER_ART } from './joker-drawings';
import { PixelArt, type PixelDrawing } from './pixel-art';

/** The drawings are light shapes, so they bring their own dark window (like the cards of the design). */
function Picture({
  drawing,
  size,
  testID,
}: {
  drawing: PixelDrawing | undefined;
  size: number;
  testID: string;
}) {
  if (!drawing) return null;
  return (
    <View style={styles.window}>
      <PixelArt drawing={drawing} width={size} testID={testID} />
    </View>
  );
}

/** The illustration of a joker. Decorative: the name is always written next to it. */
export function JokerArt({ jokerId, size }: { jokerId: string; size: number }) {
  return <Picture drawing={JOKER_ART[jokerId]} size={size} testID={`joker-art-${jokerId}`} />;
}

/** The portrait of a boss, also next to its written name. */
export function BossArt({ bossId, size }: { bossId: string; size: number }) {
  return <Picture drawing={BOSS_ART[bossId]} size={size} testID={`boss-art-${bossId}`} />;
}

const styles = StyleSheet.create({ window: { backgroundColor: palette.night } });
