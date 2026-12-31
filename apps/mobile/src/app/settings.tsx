import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { BOOK, CHEVRON, PERSON, PHONE, REPEAT, SPEAKER } from '@/components/shared/menu-drawings';
import { PixelArt, type PixelDrawing } from '@/components/shared/pixel-art';
import { haptics, playSound } from '@/feedback/feedback';
import { es } from '@/i18n/es';
import { useSettings } from '@/settings/settings';
import { layout, spacing } from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { PixelSwitch } from '@/ui/PixelSwitch';
import { Button, Screen, Text } from '@/ui/primitives';
import { ScreenTitle } from '@/ui/ScreenTitle';

const t = es.settings;
const ICON = 24;

/** The whole plate is the switch: easier to hit than the drawing. */
function Toggle({
  testID,
  icon,
  label,
  help,
  value,
  onChange,
}: {
  testID: string;
  icon: PixelDrawing;
  label: string;
  help: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={help}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
    >
      <Panel tone="tin" contentStyle={styles.toggle}>
        <View style={styles.row}>
          <PixelArt drawing={icon} width={ICON} />
          <Text variant="title" style={styles.label}>
            {label}
          </Text>
          <PixelSwitch on={value} />
        </View>
        <Text variant="caption">{help}</Text>
      </Panel>
    </Pressable>
  );
}

function NavRow({
  testID,
  icon,
  label,
  path,
}: {
  testID: string;
  icon: PixelDrawing;
  label: string;
  path: '/help' | '/tutorial' | '/profile';
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push(path)}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Panel tone="paper" contentStyle={[styles.row, styles.nav]}>
        <PixelArt drawing={icon} width={ICON} />
        <Text variant="subtitle" style={styles.label}>
          {label}
        </Text>
        <PixelArt drawing={CHEVRON} width={12} />
      </Panel>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const sound = useSettings((s) => s.sound);
  const musicVolume = useSettings((s) => s.musicVolume);
  const vibration = useSettings((s) => s.haptics);
  const set = useSettings((s) => s.set);
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <ScreenTitle>{t.title}</ScreenTitle>
        <Toggle
          testID="setting-sound"
          icon={SPEAKER}
          label={t.sound}
          help={t.soundHelp}
          value={sound}
          onChange={(value) => {
            set({ sound: value });
            // Silent when it was just turned off: hearing it is the confirmation.
            playSound('chips');
          }}
        />
        <Panel tone="tin" contentStyle={styles.toggle}>
          <Text variant="title">{t.music}</Text>
          <View style={styles.row}>
            <Button
              testID="setting-music-down"
              variant="ghost"
              label="−"
              accessibilityLabel={t.musicDown}
              disabled={musicVolume === 0}
              onPress={() => set({ musicVolume: Math.max(0, musicVolume - 10) })}
            />
            <Text
              variant="subtitle"
              center
              style={styles.label}
              accessibilityLabel={t.musicVolume(musicVolume)}
              accessibilityLiveRegion="polite"
            >
              {musicVolume} %
            </Text>
            <Button
              testID="setting-music-up"
              variant="ghost"
              label="+"
              accessibilityLabel={t.musicUp}
              disabled={musicVolume === 100}
              onPress={() => set({ musicVolume: Math.min(100, musicVolume + 10) })}
            />
          </View>
        </Panel>
        <Toggle
          testID="setting-haptics"
          icon={PHONE}
          label={t.haptics}
          help={t.hapticsHelp}
          value={vibration}
          onChange={(value) => {
            set({ haptics: value });
            haptics.play();
          }}
        />
        <NavRow testID="open-help" icon={BOOK} label={es.help.title} path="/help" />
        <NavRow testID="open-tutorial" icon={REPEAT} label={t.repeatTutorial} path="/tutorial" />
        <NavRow testID="open-profile" icon={PERSON} label={t.profile} path="/profile" />
      </ScrollView>
      <View style={styles.footer}>
        <Button label={t.back} onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: layout.gutter, gap: spacing.lg },
  toggle: { padding: spacing.md, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  nav: { padding: spacing.md },
  label: { flex: 1 },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  footer: { paddingHorizontal: layout.gutter, paddingVertical: spacing.sm },
});
