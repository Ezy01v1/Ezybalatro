import { useNetInfo } from '@react-native-community/netinfo';
import { NICKNAME_REGEX } from '@naipes/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { patchMe, useMe } from '@/api/me';
import { queryClient } from '@/api/queryClient';
import { deleteAccount } from '@/auth/account';
import { CHIP, HUMMINGBIRD, WARNING } from '@/components/shared/menu-drawings';
import { PixelArt } from '@/components/shared/pixel-art';
import { Sheet } from '@/components/shared/Sheet';
import { formatNumber } from '@/game/format';
import { es } from '@/i18n/es';
import { layout, outlineWidth, palette, spacing, touchTarget, typography } from '@/theme/tokens';
import { Chip, Panel } from '@/ui/Panel';
import { Button, Screen, Text } from '@/ui/primitives';
import { ScreenTitle } from '@/ui/ScreenTitle';

type SaveState =
  { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved' } | { kind: 'error'; text: string };
type DeleteState =
  { kind: 'idle' } | { kind: 'confirm' } | { kind: 'deleting' } | { kind: 'error'; text: string };

/** Maps a failed DELETE /v1/me to a message; a thrown TypeError is fetch failing to reach the server. */
function deleteErrorText(error: unknown): string {
  if (error instanceof TypeError) return es.profile.deleteOffline;
  if (error instanceof Error && error.message === 'ACCOUNT_BUSY') return es.profile.deleteBusy;
  return es.profile.deleteFailed;
}

export default function ProfileScreen() {
  const me = useMe();
  const online = useNetInfo().isConnected !== false;
  const [draft, setDraft] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>({ kind: 'idle' });
  const [del, setDel] = useState<DeleteState>({ kind: 'idle' });

  const profile = me.data;
  const nickname = draft ?? profile?.nickname ?? '';
  const valid = NICKNAME_REGEX.test(nickname);
  const changed = !!profile && nickname !== profile.nickname;
  const deleting = del.kind === 'deleting';

  const onSave = async () => {
    if (!valid) return setSave({ kind: 'error', text: es.profile.nicknameInvalid });
    setSave({ kind: 'saving' });
    try {
      const updated = await patchMe({ nickname });
      queryClient.setQueryData(['me'], updated);
      setDraft(null);
      setSave({ kind: 'saved' });
    } catch (error) {
      const taken = error instanceof Error && error.message === 'NICKNAME_TAKEN';
      setSave({ kind: 'error', text: taken ? es.profile.nicknameTaken : es.profile.saveFailed });
    }
  };

  const onDelete = async () => {
    setDel({ kind: 'deleting' });
    try {
      await deleteAccount();
    } catch (error) {
      setDel({ kind: 'error', text: deleteErrorText(error) });
      return;
    }
    router.replace('/');
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ScreenTitle>{es.profile.title}</ScreenTitle>

        {!online ? (
          <Text variant="caption" tone="danger" accessibilityLiveRegion="polite">
            {es.profile.offline}
          </Text>
        ) : null}

        {!profile ? (
          <Panel tone="night" contentStyle={styles.panel}>
            <Text tone="muted" accessibilityLiveRegion="polite">
              {me.isError ? es.profile.loadFailed : '…'}
            </Text>
            {me.isError ? (
              <Button
                testID="profile-retry"
                variant="secondary"
                label={es.profile.retry}
                disabled={!online}
                onPress={() => void me.refetch()}
              />
            ) : null}
          </Panel>
        ) : (
          <>
            <Panel tone="night" contentStyle={styles.panel}>
              <View style={styles.identity}>
                <View style={styles.avatar}>
                  <PixelArt drawing={HUMMINGBIRD} width={72} />
                </View>
                <View style={styles.nickname}>
                  <Text variant="subtitle" nativeID="nickname-label">
                    {es.profile.nicknameLabel}
                  </Text>
                  <TextInput
                    testID="nickname-input"
                    accessibilityLabelledBy="nickname-label"
                    accessibilityLabel={es.profile.nicknameLabel}
                    value={nickname}
                    onChangeText={(value) => {
                      setDraft(value);
                      setSave({ kind: 'idle' });
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={20}
                    editable={online && !deleting}
                    returnKeyType="done"
                    onSubmitEditing={() => changed && online && void onSave()}
                    style={styles.input}
                  />
                </View>
              </View>
              {save.kind === 'error' ? (
                <Text variant="caption" tone="danger" accessibilityLiveRegion="assertive">
                  {save.text}
                </Text>
              ) : save.kind === 'saved' ? (
                <Text variant="caption" tone="success" accessibilityLiveRegion="polite">
                  {es.profile.saved}
                </Text>
              ) : (
                <Text variant="caption" tone="muted">
                  {es.profile.nicknameHelp}
                </Text>
              )}
              <Button
                testID="nickname-save"
                label={save.kind === 'saving' ? es.profile.saving : es.profile.save}
                disabled={!changed || !online || save.kind === 'saving' || deleting}
                onPress={() => void onSave()}
              />
            </Panel>

            <Panel tone="tin" contentStyle={styles.panel}>
              <View style={styles.balance}>
                <PixelArt drawing={CHIP} width={32} />
                <Text variant="subtitle" style={styles.balanceLabel}>
                  {es.profile.balanceLabel}
                </Text>
                <Chip>
                  <Text variant="numeric" tone="money" testID="profile-balance">
                    {formatNumber(profile.balance)}
                  </Text>
                </Chip>
              </View>
              <Text variant="caption">{es.profile.refill}</Text>
            </Panel>

            {profile.isGuest ? (
              <Panel tone="paper" contentStyle={styles.panel}>
                <Text variant="subtitle">{es.profile.guestTitle}</Text>
                <Text variant="caption" tone="muted">
                  {es.profile.guestBody}
                </Text>
              </Panel>
            ) : null}

            <View style={styles.exit}>
              {del.kind === 'error' ? (
                <Text variant="caption" tone="danger" accessibilityLiveRegion="assertive">
                  {del.text}
                </Text>
              ) : null}
              <Button
                testID="delete-account"
                variant="danger"
                label={es.profile.deleteAction}
                disabled={!online}
                onPress={() => setDel({ kind: 'confirm' })}
              />
            </View>
            <Sheet
              visible={del.kind === 'confirm' || deleting}
              title={es.profile.deleteTitle}
              // Once it started there is nothing to cancel.
              onClose={deleting ? undefined : () => setDel({ kind: 'idle' })}
              testID="delete-sheet"
              art={
                <View style={styles.warning}>
                  <PixelArt drawing={WARNING} width={56} />
                </View>
              }
            >
              <Text center accessibilityLiveRegion="polite">
                {es.profile.deleteWarning}
              </Text>
              <Button
                testID="delete-confirm"
                variant="destroy"
                label={deleting ? es.profile.deleting : es.profile.deleteConfirm}
                disabled={deleting}
                onPress={() => void onDelete()}
              />
              <Button
                testID="delete-cancel"
                variant="secondary"
                label={es.profile.deleteCancel}
                disabled={deleting}
                onPress={() => setDel({ kind: 'idle' })}
              />
            </Sheet>
          </>
        )}

        <Button
          testID="profile-back"
          variant="ghost"
          label={es.profile.back}
          disabled={deleting}
          onPress={() => router.back()}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, padding: layout.gutter, gap: spacing.lg },
  panel: { padding: spacing.md, gap: spacing.sm },
  identity: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  avatar: {
    width: 80,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.plum,
    borderWidth: outlineWidth,
    borderColor: palette.gold,
  },
  nickname: { flex: 1, gap: spacing.xs },
  input: {
    ...typography.subtitle,
    color: palette.outline,
    minHeight: touchTarget,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    backgroundColor: palette.cream,
    paddingHorizontal: spacing.md,
  },
  balance: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  balanceLabel: { flex: 1 },
  // Away from the rest: the one thing here that cannot be undone.
  exit: { flexGrow: 1, justifyContent: 'flex-end', gap: spacing.sm },
  warning: { alignItems: 'center' },
});
