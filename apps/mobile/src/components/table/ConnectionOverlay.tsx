import { StyleSheet, View } from 'react-native';
import { ArtWindow } from '@/components/shared/ArtWindow';
import { PixelArt } from '@/components/shared/pixel-art';
import { Sheet } from '@/components/shared/Sheet';
import { es } from '@/i18n/es';
import type { TableStatus } from '@/table/tableStore';
import { colors, layout, outlineWidth, palette, shadows, spacing } from '@/theme/tokens';
import { Dots } from '@/ui/Dots';
import { Panel } from '@/ui/Panel';
import { Button, Screen, Text } from '@/ui/primitives';
import { UNPLUGGED, WAITER } from './table-drawings';

const t = es.table;

/** Connection states over the table (design 4b §1 "Estados de conexión"). */
export function ConnectionOverlay({
  status,
  onCancel,
  onRetry,
  onExit,
}: {
  status: TableStatus;
  onCancel: () => void;
  onRetry: () => void;
  onExit: () => void;
}) {
  if (status === 'connecting' || status === 'waking' || status === 'idle') {
    const waking = status === 'waking';
    return (
      <View style={styles.cover} testID="connecting">
        <Screen style={styles.searching}>
          <View style={styles.middle}>
            <ArtWindow>
              <PixelArt drawing={WAITER} width={280} />
            </ArtWindow>
            <View style={styles.dots}>
              <Dots />
            </View>
            <Panel tone="tin" contentStyle={styles.message}>
              <Text variant="display" center accessibilityLiveRegion="polite">
                {t.searching}
              </Text>
              {waking ? (
                <Text center accessibilityLiveRegion="polite">
                  {t.waking}
                </Text>
              ) : null}
            </Panel>
          </View>
          {/* Its place is kept from the start: the message above does not move when it appears. */}
          <View style={styles.exit}>
            {waking ? <Button label={t.cancel} variant="secondary" onPress={onCancel} /> : null}
          </View>
        </Screen>
      </View>
    );
  }
  if (status === 'reconnecting') {
    return (
      <View style={styles.band} testID="reconnecting" accessibilityLiveRegion="polite">
        <Text variant="title" style={styles.bandText}>
          {t.reconnecting}
        </Text>
        <Dots color={palette.outline} />
      </View>
    );
  }
  if (status === 'failed') {
    return (
      <Sheet
        visible
        title={t.menuTitle}
        testID="connect-failed"
        art={
          <ArtWindow large>
            <PixelArt drawing={UNPLUGGED} width={240} />
          </ArtWindow>
        }
      >
        <Text center>{t.connectFailed}</Text>
        <Button label={t.retry} onPress={onRetry} />
        <Button label={t.backToMenu} variant="ghost" onPress={onExit} />
      </Sheet>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.bg },
  searching: { paddingHorizontal: layout.gutter },
  middle: { flex: 1, justifyContent: 'center', gap: spacing.lg },
  dots: { alignItems: 'center' },
  message: { padding: spacing.lg, gap: spacing.sm },
  exit: { minHeight: 64 },
  band: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: spacing.md,
    backgroundColor: palette.orange,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    boxShadow: shadows.hard,
  },
  bandText: { flex: 1, color: palette.outline },
});
