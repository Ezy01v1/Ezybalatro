import { useNetInfo } from '@react-native-community/netinfo';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { invalidateMe, lastKnownBalance, useMe } from '@/api/me';
import { BalanceBadge } from '@/components/menu/BalanceBadge';
import { FairSign } from '@/components/menu/FairSign';
import { ModeCard } from '@/components/menu/ModeCard';
import { useGame } from '@/game/store';
import { es } from '@/i18n/es';
import { useSettings } from '@/settings/settings';
import { layout, outlineWidth, palette, spacing, touchTarget } from '@/theme/tokens';
import { Lights } from '@/ui/Awning';
import { Button, Screen, Text } from '@/ui/primitives';

export default function HomeScreen() {
  const run = useGame((s) => s.run);
  const saveStatus = useGame((s) => s.saveStatus);
  const startRun = useGame((s) => s.startRun);
  const tutorialDone = useSettings((s) => s.tutorialDone);
  const canContinue = !!run && (run.status === 'in_progress' || !!run.bossCopyCards?.length);

  const me = useMe();
  const online = useNetInfo().isConnected !== false;
  // undefined = still reading the cache, null = nothing cached yet.
  const [known, setKnown] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void lastKnownBalance().then((v) => {
      if (alive) setKnown(v);
    });
    return () => {
      alive = false;
    };
  }, [me.data]);

  // Coming back from the table the balance changed: refetch it (not on the first focus).
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (!firstFocus.current) void invalidateMe();
      firstFocus.current = false;
    }, []),
  );

  const balance = me.data?.balance ?? known ?? null;
  const loading = balance == null && (known === undefined || (me.isPending && online));
  const showWelcome = balance == null && !loading;

  return (
    <Screen background="plum">
      <Lights />
      <View style={styles.top}>
        <BalanceBadge balance={balance} stale={!online && balance != null} />
        <Button
          testID="settings"
          variant="secondary"
          glyph
          label={es.menu.settingsGlyph}
          accessibilityLabel={es.menu.settings}
          onPress={() => router.push('/settings')}
          style={styles.gear}
        />
      </View>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <FairSign name={es.appName} />
        <ModeCard
          tone="tin"
          title={es.home.roguelike}
          hint={es.menu.roguelikeHint}
          badge={
            canContinue ? (
              <Text variant="caption" style={styles.inProgress}>
                {es.menu.runInProgress(run.ante)}
              </Text>
            ) : undefined
          }
        >
          {saveStatus === 'corrupt' ? (
            <Text variant="caption" tone="danger" accessibilityLiveRegion="polite">
              {es.home.corruptSave}
            </Text>
          ) : null}
          {canContinue ? (
            <Button
              testID="continue-run"
              label={es.home.continueRun}
              accessibilityHint={es.home.continueHint(run.ante)}
              onPress={() => router.push('/run')}
            />
          ) : null}
          <View style={canContinue ? styles.row : styles.column}>
            <Button
              testID="new-run"
              variant={canContinue ? 'secondary' : 'primary'}
              label={es.home.newRun}
              onPress={() => {
                // The very first run opens the tutorial, which can be skipped.
                if (!tutorialDone && !canContinue) return router.push('/tutorial');
                startRun();
                router.push('/run');
              }}
              style={canContinue && styles.newRun}
            />
            <Button
              testID="seeded-run"
              variant="ghost"
              label={es.home.seededRun}
              onPress={() => router.push('/seed')}
              style={canContinue && styles.seeded}
            />
          </View>
          <Button
            testID="open-modes"
            variant="ghost"
            label={es.home.modes}
            onPress={() => router.push('/modes')}
          />
        </ModeCard>

        <ModeCard tone="cream" title={es.menu.tableTitle} hint={es.menu.tableHint}>
          {showWelcome ? <Text variant="caption">{es.menu.welcomeChips}</Text> : null}
          {!online ? (
            <Text variant="caption" tone="danger" accessibilityLiveRegion="polite">
              {es.menu.offline}
            </Text>
          ) : null}
          <Button
            testID="quick-table"
            variant="buy"
            label={es.menu.quickTable}
            disabled={!online}
            onPress={() => router.push('/table')}
          />
        </ModeCard>
        <Button
          testID="open-progress"
          variant="ghost"
          label={es.progress.title}
          onPress={() => router.push('/progress')}
          style={styles.progress}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: layout.gutter,
    paddingTop: spacing.xs,
    // Over the wheel, which goes up behind it.
    zIndex: 1,
  },
  gear: { width: touchTarget, paddingHorizontal: 0 },
  body: { flexGrow: 1, paddingHorizontal: layout.gutter, gap: spacing.lg },
  inProgress: {
    color: palette.outline,
    backgroundColor: palette.turquoise,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    paddingHorizontal: spacing.sm,
  },
  row: { flexDirection: 'row', gap: spacing.sm },
  column: { gap: spacing.sm },
  newRun: { flex: 2, paddingHorizontal: spacing.xs },
  seeded: { flex: 3, paddingHorizontal: spacing.xs },
  progress: { marginBottom: spacing.md },
});
