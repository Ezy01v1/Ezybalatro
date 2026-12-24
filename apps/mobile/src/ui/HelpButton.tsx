import { es } from '@/i18n/es';
import { touchTarget } from '@/theme/tokens';
import { Button } from './primitives';

/** Square "?" that opens the help. */
export function HelpButton({ onPress }: { onPress: () => void }) {
  return (
    <Button
      testID="help-button"
      variant="secondary"
      label={es.help.openGlyph}
      accessibilityLabel={es.help.open}
      onPress={onPress}
      style={{ width: touchTarget, paddingHorizontal: 0 }}
    />
  );
}
