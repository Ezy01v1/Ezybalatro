import { buildRunConfig, DIFFICULTIES, STARTING_DECKS } from '@naipes/engine';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SetupPicker } from '@/components/menu/SetupPicker';
import { ArtWindow } from '@/components/shared/ArtWindow';
import { SEED_PACKET } from '@/components/shared/menu-drawings';
import { PixelArt } from '@/components/shared/pixel-art';
import { normalizeSeed, parseShareCode, shareCode } from '@/game/seed';
import { useGame } from '@/game/store';
import { weeklyConfigForSeed } from '@/game/weekly';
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
  const [picked, setPicked] = useState({
    deckId: STARTING_DECKS[0]!.id,
    difficultyId: DIFFICULTIES[0]!.id,
  });
  // Read on every render, never written back: a code typed by hand is a valid one halfway through.
  const code = parseShareCode(text);
  const setup = code ?? picked;
  const weekly = weeklyConfigForSeed(code?.seed ?? normalizeSeed(text));

  const pick = (change: Partial<typeof picked>) => {
    const next = { deckId: setup.deckId, difficultyId: setup.difficultyId, ...change };
    if (code?.unlockedJokers) {
      setText(
        shareCode({
          seed: code.seed,
          config: {
            ...buildRunConfig(next.deckId, next.difficultyId),
            unlockedJokers: code.unlockedJokers,
          },
        }),
      );
    } else if (code) setText(code.seed);
    setPicked(next);
  };

  const submit = () => {
    const seed = code?.seed ?? normalizeSeed(text);
    if (!seed) return setError(es.seed.empty);
    const config = weekly ?? {
      ...buildRunConfig(setup.deckId, setup.difficultyId),
      ...(code?.unlockedJokers ? { unlockedJokers: code.unlockedJokers } : {}),
    };
    startRun(seed, config);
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
              maxLength={64}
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
          {weekly?.challenge ? (
            <Panel tone="cream" contentStyle={styles.field}>
              <Text variant="title">{es.modes.weeklyChallenges[weekly.challenge].title}</Text>
              <Text>{es.modes.weeklyChallenges[weekly.challenge].rule}</Text>
            </Panel>
          ) : (
            <SetupPicker
              deckId={setup.deckId}
              difficultyId={setup.difficultyId}
              onDeck={(deckId) => pick({ deckId })}
              onDifficulty={(difficultyId) => pick({ difficultyId })}
            />
          )}
        </ScrollView>
        <View style={styles.footer}>
          <Button
            variant="ghost"
            label={es.seed.back}
            onPress={() => router.back()}
            style={styles.half}
          />
          <Button testID="seed-start" label={es.seed.start} onPress={submit} style={styles.half} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { padding: layout.gutter, gap: spacing.lg },
  art: { alignItems: 'center' },
  field: { padding: spacing.md, gap: spacing.sm },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: layout.gutter,
    paddingVertical: spacing.sm,
  },
  half: { flex: 1 },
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
