import { StyleSheet } from 'react-native';
import { CHIP } from '@/components/shared/menu-drawings';
import { PixelArt } from '@/components/shared/pixel-art';
import { es } from '@/i18n/es';
import { formatNumber } from '@/game/format';
import { shadows, spacing, touchTarget } from '@/theme/tokens';
import { Chip } from '@/ui/Panel';
import { Text } from '@/ui/primitives';

/** `balance` null means unknown/loading: shows an em dash. */
/** `stale` renders the value muted (last known balance, no network). */
export function BalanceBadge({ balance, stale }: { balance: number | null; stale?: boolean }) {
  const text = balance == null ? '—' : formatNumber(balance);
  return (
    <Chip style={styles.badge} accessible accessibilityLabel={es.menu.balanceA11y(text)}>
      <PixelArt drawing={CHIP} width={24} />
      <Text variant="button" tone={stale ? 'muted' : 'money'} testID="balance-value">
        {text}
      </Text>
    </Chip>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touchTarget,
    boxShadow: shadows.hard,
  },
});
