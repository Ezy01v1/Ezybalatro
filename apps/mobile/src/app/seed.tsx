import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { ArtWindow } from '@/components/shared/ArtWindow';
import { SEED_PACKET } from '@/components/shared/menu-drawings';
import { PixelArt } from '@/components/shared/pixel-art';
import { normalizeSeed } from '@/game/seed';
import { useGame } from '@/game/store';
import { es } from '@/i18n/es';
import {
  colors,
  layout,
  outlineWidth,
  palette,
  spacing,
  touchTarget,
  typography,
} from '@/theme/tokens';
import { Panel } from '@/ui/Panel';
import { Button, Screen, Text } from '@/ui/primitives';
import { ScreenTitle } from '@/ui/ScreenTitle';

export default function SeedScreen() {
  const startRun = useGame((s) => s.startRun);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const seed = normalizeSeed(text);
    if (!seed) return setError(es.seed.empty);
    startRun(seed);
    router.replace('/run');
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        // Android too: the app draws edge to edge, so the window no longer shrinks for the keyboard.
        behavior="padding"
        style={styles.fill}
      >
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <ScreenTitle>{es.seed.title}</ScreenTitle>
          <View style={styles.art}>
            <ArtWindow large>
              <PixelArt drawing={SEED_PACKET} width={144} />
            </ArtWindow>
          </View>
          <Panel tone="cream" contentStyle={styles.field}>
            <Text variant="caption" nativeID="seed-label">
              {es.seed.label}
            </Text>
            <TextInput
              testID="seed-input"
              accessibilityLabelledBy="seed-label"
              accessibilityLabel={es.seed.label}
              value={text}
              onChangeText={(value) => {
                setText(value);
                setError(null);
              }}
              placeholder={es.seed.placeholder}
              placeholderTextColor={colors.muted}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={32}
              returnKeyType="go"
              onSubmitEditing={submit}
              style={styles.input}
            />
            {error ? (
              <Text variant="caption" tone="danger" accessibilityLiveRegion="assertive">
                {error}
              </Text>
            ) : (
              <Text variant="caption" tone="muted">
                {es.seed.help}
              </Text>
            )}
          </Panel>
          <Button testID="seed-start" label={es.seed.start} onPress={submit} />
          <Button variant="ghost" label={es.seed.back} onPress={() => router.back()} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { flexGrow: 1, padding: layout.gutter, gap: spacing.lg },
  // The middle of the free space: with the keyboard open the list scrolls to the field.
  art: { flexGrow: 1, justifyContent: 'center' },
  field: { padding: spacing.md, gap: spacing.sm },
  input: {
    ...typography.title,
    color: colors.fg,
    minHeight: touchTarget,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    backgroundColor: palette.night,
    paddingHorizontal: spacing.md,
  },
});
