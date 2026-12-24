import { StyleSheet } from 'react-native';
import { spacing } from '@/theme/tokens';
import { Panel } from './Panel';
import { Text } from './primitives';

/** The tin sign with the name of a menu screen. */
export function ScreenTitle({ children }: { children: string }) {
  return (
    <Panel tone="tin" contentStyle={styles.sign}>
      <Text variant="display" center accessibilityRole="header">
        {children}
      </Text>
    </Panel>
  );
}

const styles = StyleSheet.create({ sign: { paddingHorizontal: spacing.lg } });
