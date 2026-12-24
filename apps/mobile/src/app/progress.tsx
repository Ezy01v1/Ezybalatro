import { DEFAULT_CONTENT, DEFAULT_RUN_CONFIG, type JokerDefinition } from '@naipes/engine';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { JokerDetailSheet } from '@/components/roguelike/JokerDetailSheet';
import { JokerArt } from '@/components/shared/JokerArt';
import { rarityColor } from '@/components/shared/RarityTag';
import { formatNumber } from '@/game/format';
import { BOSS_TEXTS, es, HAND_NAMES, JOKER_TEXTS, RARITY_TEXTS } from '@/i18n/es';
import { favoriteHand, runsPlayed, type Progress } from '@/progress/progress';
import { useProgress } from '@/progress/store';
import { colors, layout, radii, spacing, touchTarget } from '@/theme/tokens';
import { Button, DecoRule, Screen, Text } from '@/ui/primitives';

const t = es.progress;
const TABS = ['stats', 'collection'] as const;
type Tab = (typeof TABS)[number];

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <View
      style={styles.stat}
      accessible
      accessibilityLabel={`${label}: ${value}${detail ? `, ${detail}` : ''}`}
    >
      <Text variant="caption" tone="muted">
        {label}
      </Text>
      <Text variant="numeric">{value}</Text>
      {detail ? (
        <Text variant="caption" tone="muted">
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

function Stats({ progress: p }: { progress: Progress }) {
  const played = runsPlayed(p);
  const favorite = favoriteHand(p);
  if (played === 0 && !favorite)
    return (
      <Text tone="muted" center>
        {t.empty}
      </Text>
    );
  return (
    <View style={styles.stats}>
      <Stat label={t.played} value={formatNumber(played)} />
      <Stat
        label={t.won}
        value={formatNumber(p.won)}
        detail={played > 0 ? t.winRate(Math.round((100 * p.won) / played)) : undefined}
      />
      <Stat label={t.streak} value={formatNumber(p.streak)} detail={t.bestStreak(p.bestStreak)} />
      <Stat
        label={t.bestAnte}
        value={formatNumber(p.bestAnte)}
        detail={t.ofAntes(DEFAULT_RUN_CONFIG.antes)}
      />
      <Stat
        label={t.bestHand}
        value={p.bestHand ? formatNumber(p.bestHand.score) : '—'}
        detail={p.bestHand ? HAND_NAMES[p.bestHand.type] : undefined}
      />
      <Stat
        label={t.favorite}
        value={favorite ? HAND_NAMES[favorite] : '—'}
        detail={favorite ? t.times(p.handPlays[favorite]) : undefined}
      />
    </View>
  );
}

function JokerTile({
  joker,
  found,
  won,
  onPress,
}: {
  joker: JokerDefinition;
  found: boolean;
  won: boolean;
  onPress: () => void;
}) {
  const name = JOKER_TEXTS[joker.id]?.name ?? joker.id;
  const rarity = RARITY_TEXTS[joker.rarity]?.name ?? joker.rarity;
  return (
    <Pressable
      testID={`collection-${joker.id}`}
      accessibilityRole={found ? 'button' : undefined}
      accessibilityLabel={
        found ? `${name}, ${rarity}${won ? `, ${t.wonWith}` : ''}` : t.hiddenA11y(rarity)
      }
      disabled={!found}
      onPress={onPress}
      style={[styles.tile, { borderColor: found ? rarityColor(joker.rarity) : colors.border }]}
    >
      {found ? (
        <JokerArt jokerId={joker.id} size={40} />
      ) : (
        <Text variant="title" tone="muted" maxFontSizeMultiplier={layout.fixedBoxFontScale}>
          ?
        </Text>
      )}
      {won ? (
        <Text style={styles.star} tone="money" maxFontSizeMultiplier={1}>
          ★
        </Text>
      ) : null}
    </Pressable>
  );
}

function Collection({ progress }: { progress: Progress }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { jokers, bosses } = DEFAULT_CONTENT;
  const foundJokers = jokers.filter((j) => progress.jokers.includes(j.id)).length;
  const beaten = bosses.filter((b) => progress.bosses.includes(b.id)).length;
  return (
    <>
      <Text variant="subtitle" accessibilityRole="header">
        {t.jokers(foundJokers, jokers.length)}
      </Text>
      <Text variant="caption" tone="muted">
        {t.jokersHelp}
      </Text>
      <View style={styles.grid}>
        {jokers.map((joker) => (
          <JokerTile
            key={joker.id}
            joker={joker}
            found={progress.jokers.includes(joker.id)}
            won={progress.jokersWon.includes(joker.id)}
            onPress={() => setOpenId(joker.id)}
          />
        ))}
      </View>
      <DecoRule />
      <Text variant="subtitle" accessibilityRole="header">
        {t.bosses(beaten, bosses.length)}
      </Text>
      {bosses.map(({ id }) => {
        const known = progress.bosses.includes(id);
        return (
          <View key={id} style={styles.boss} accessible testID={`boss-${id}`}>
            <Text variant="bodyMedium" tone={known ? 'fg' : 'muted'}>
              {known ? (BOSS_TEXTS[id]?.name ?? id) : t.hiddenBoss}
            </Text>
            {known ? (
              <Text variant="caption" tone="muted">
                {BOSS_TEXTS[id]?.rule}
              </Text>
            ) : null}
          </View>
        );
      })}
      <JokerDetailSheet
        joker={openId ? { instanceId: openId, jokerId: openId, state: {} } : null}
        onClose={() => setOpenId(null)}
      />
    </>
  );
}

export default function ProgressScreen() {
  const progress = useProgress((s) => s.progress);
  const [tab, setTab] = useState<Tab>('stats');
  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="display" accessibilityRole="header">
          {t.title}
        </Text>
        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map((id) => (
            <Pressable
              key={id}
              testID={`tab-${id}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === id }}
              onPress={() => setTab(id)}
              style={[styles.tab, tab === id && styles.tabOn]}
            >
              <Text variant="bodyMedium" tone={tab === id ? 'primary' : 'muted'}>
                {t.tabs[id]}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <ScrollView key={tab} contentContainerStyle={styles.body}>
        {tab === 'stats' ? <Stats progress={progress} /> : <Collection progress={progress} />}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          testID="progress-back"
          variant="ghost"
          label={t.back}
          onPress={() => router.back()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: layout.gutter, paddingTop: spacing.lg, gap: spacing.sm },
  tabs: { flexDirection: 'row' },
  tab: {
    flex: 1,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
  },
  tabOn: { borderBottomColor: colors.primary },
  body: { padding: layout.gutter, gap: spacing.md },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stat: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  tile: {
    width: 56,
    height: 64,
    borderRadius: radii.md,
    borderWidth: 1,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  star: { position: 'absolute', top: 0, right: 4, fontSize: 12, lineHeight: 16 },
  boss: { gap: spacing.xxs },
  footer: { paddingHorizontal: layout.gutter, paddingVertical: spacing.sm },
});
