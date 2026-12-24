import { router } from 'expo-router';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { haptics, playSound } from '@/feedback/feedback';
import { es } from '@/i18n/es';
import { useSettings } from '@/settings/settings';
import { colors, layout, spacing, touchTarget } from '@/theme/tokens';
import { Button, DecoRule, Screen, Text } from '@/ui/primitives';

const t = es.settings;

function Toggle({
  testID,
  label,
  help,
  value,
  onChange,
}: {
  testID: string;
  label: string;
  help: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text variant="bodyMedium">{label}</Text>
        <Text variant="caption" tone="muted">
          {help}
        </Text>
      </View>
      <Switch
        testID={testID}
        accessibilityLabel={label}
        accessibilityHint={help}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.fg}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const sound = useSettings((s) => s.sound);
  const vibration = useSettings((s) => s.haptics);
  const set = useSettings((s) => s.set);
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <Text variant="display" accessibilityRole="header">
          {t.title}
        </Text>
        <DecoRule />
        <Toggle
          testID="setting-sound"
          label={t.sound}
          help={t.soundHelp}
          value={sound}
          onChange={(value) => {
            set({ sound: value });
            // Silent when it was just turned off: hearing it is the confirmation.
            playSound('chips');
          }}
        />
        <Toggle
          testID="setting-haptics"
          label={t.haptics}
          help={t.hapticsHelp}
          value={vibration}
          onChange={(value) => {
            set({ haptics: value });
            haptics.play();
          }}
        />
        <DecoRule />
        <Button
          testID="open-help"
          variant="secondary"
          label={es.help.title}
          onPress={() => router.push('/help')}
        />
        <Button
          testID="open-tutorial"
          variant="secondary"
          label={t.repeatTutorial}
          onPress={() => router.push('/tutorial')}
        />
        <Button
          testID="open-profile"
          variant="secondary"
          label={t.profile}
          onPress={() => router.push('/profile')}
        />
        <Button variant="ghost" label={t.back} onPress={() => router.back()} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: layout.gutter, paddingTop: spacing.xxl, gap: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touchTarget },
  rowText: { flex: 1 },
});
