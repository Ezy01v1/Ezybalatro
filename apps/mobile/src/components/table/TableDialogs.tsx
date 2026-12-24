import type { ReactNode } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { formatNumber } from '@/game/format';
import { es } from '@/i18n/es';
import { ArtWindow } from '@/components/shared/ArtWindow';
import { PixelArt, type PixelDrawing } from '@/components/shared/pixel-art';
import { colors, palette, spacing } from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { Button, Text } from '@/ui/primitives';
import { CHIP_BAG, CLOSED_STALL, DOOR, OTHER_PHONE } from './table-drawings';

const t = es.table;

function Dialog({
  testID,
  message,
  art,
  artWidth = 96,
  opaque,
  children,
}: {
  testID: string;
  message: string;
  art: PixelDrawing;
  artWidth?: number;
  /** Hides the table behind: it is over. */
  opaque?: boolean;
  children: ReactNode;
}) {
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={[styles.backdrop, opaque && styles.opaque]}>
        <Panel tone="cream" contentStyle={styles.box} testID={testID} accessibilityViewIsModal>
          <ArtWindow large={!opaque}>
            <PixelArt drawing={art} width={artWidth} />
          </ArtWindow>
          <Text variant="subtitle" center>
            {message}
          </Text>
          {children}
        </Panel>
      </View>
    </Modal>
  );
}

export type TableDialog =
  | { kind: 'closed' }
  | { kind: 'left'; chips: number }
  | { kind: 'replaced' }
  | { kind: 'leaveConfirm' };

/** End-of-table and confirmation dialogs. */
export function TableDialogs({
  dialog,
  onExit,
  onFindAnother,
  onConfirmLeave,
  onCancelLeave,
}: {
  dialog: TableDialog | null;
  onExit: () => void;
  onFindAnother: () => void;
  onConfirmLeave: () => void;
  onCancelLeave: () => void;
}) {
  if (!dialog) return null;
  switch (dialog.kind) {
    case 'closed':
      return (
        <Dialog
          testID="dialog-closed"
          message={t.tableClosed}
          art={CLOSED_STALL}
          artWidth={240}
          opaque
        >
          <Button label={t.findAnother} onPress={onFindAnother} />
          <Button label={t.backToMenu} variant="ghost" onPress={onExit} />
        </Dialog>
      );
    case 'left':
      return (
        <Dialog
          testID="dialog-left"
          message={t.leftWith(formatNumber(dialog.chips))}
          art={CHIP_BAG}
        >
          <Button label={t.backToMenu} onPress={onExit} />
        </Dialog>
      );
    case 'replaced':
      return (
        <Dialog testID="dialog-replaced" message={t.replaced} art={OTHER_PHONE}>
          <Button label={t.backToMenu} onPress={onExit} />
        </Dialog>
      );
    case 'leaveConfirm':
      return (
        <Dialog testID="dialog-leave" message={t.leaveConfirm} art={DOOR}>
          <Button label={t.leave} variant="destroy" onPress={onConfirmLeave} />
          <Button label={t.cancel} variant="secondary" onPress={onCancelLeave} />
        </Dialog>
      );
  }
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  opaque: { backgroundColor: palette.tealDeep },
  box: { padding: spacing.lg, gap: spacing.md },
});
