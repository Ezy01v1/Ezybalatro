import { DEFAULT_CONTENT, DEFAULT_RUN_CONFIG, type JokerDefinition } from '@naipes/engine';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { JokerDetailSheet } from '@/components/roguelike/JokerDetailSheet';
import { RecordDetails, RunHistory } from '@/components/roguelike/RunHistory';
import { Sheet } from '@/components/shared/Sheet';
import { UNLOCK_TEXT } from '@/i18n/fair-jokers';
import { BossArt, JokerArt } from '@/components/shared/JokerArt';
import { CARDS, FLAG, FLAME, TROPHY } from '@/components/shared/menu-drawings';
import { PixelArt, type PixelDrawing } from '@/components/shared/pixel-art';
import { formatNumber } from '@/game/format';
import { BOSS_TEXTS, es, HAND_NAMES, JOKER_TEXTS, RARITY_TEXTS } from '@/i18n/es';
import { favoriteHand, runsPlayed, type Progress } from '@/progress/progress';
import { useProgress } from '@/progress/store';
import { layout, outlineWidth, palette, shadows, spacing, touchTarget } from '@/theme/tokens';
import { Chip, Panel } from '@/ui/Panel';
import { Button, Screen, Text } from '@/ui/primitives';
import { ScreenTitle } from '@/ui/ScreenTitle';
import { SurfaceContext } from '@/ui/surface';

const t = es.progress;
const TABS = ['stats', 'collection', 'history'] as const;
type Tab = (typeof TABS)[number];

const statLabel = (label: string, value: string, detail?: string) =>
  `${label}: ${value}${detail ? `, ${detail}` : ''}`;

/** A number with its picture, on a tin plate. */
function Stat({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail?: string;
  icon: PixelDrawing;
}) {
  return (
    <Panel
      tone="tin"
      style={styles.stat}
      contentStyle={styles.statBody}
      accessible
      accessibilityLabel={statLabel(label, value, detail)}
    >
      <View style={styles.line}>
        <Text variant="caption" style={styles.grow}>
          {label}
        </Text>
        <PixelArt drawing={icon} width={24} />
      </View>
      <View style={styles.line}>
        <Text variant="display" style={styles.grow}>
          {value}
        </Text>
        {detail ? <Text variant="caption">{detail}</Text> : null}
      </View>
    </Panel>
  );
}

/** A hand of the player, on paper. */
function HandStat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <Panel
      tone="paper"
      contentStyle={styles.handStat}
      accessible
      accessibilityLabel={statLabel(label, value, detail)}
    >
      <View style={styles.grow}>
        <Text variant="caption" tone="muted">
          {label}
        </Text>
        <Text variant="title">{value}</Text>
      </View>
      {detail ? (
        <Chip>
          <Text variant="bodyMedium">{detail}</Text>
        </Chip>
      ) : null}
    </Panel>
  );
}

function Stats({ progress: p }: { progress: Progress }) {
  const [recordOpen, setRecordOpen] = useState(false);
  const played = runsPlayed(p);
  const favorite = favoriteHand(p);
  if (played === 0 && !favorite)
    return (
      <Panel tone="cream" contentStyle={styles.empty}>
        <Text center>{t.empty}</Text>
      </Panel>
    );
  return (
    <>
      <View style={styles.stats}>
        <Stat label={t.played} value={formatNumber(played)} icon={CARDS} />
        <Stat
          label={t.won}
          value={formatNumber(p.won)}
          detail={played > 0 ? t.winRate(Math.round((100 * p.won) / played)) : undefined}
          icon={TROPHY}
        />
      </View>
      <View style={styles.stats}>
        <Stat
          label={t.streak}
          value={formatNumber(p.streak)}
          detail={t.bestStreak(p.bestStreak)}
          icon={FLAME}
        />
        <Stat
          label={t.bestAnte}
          value={formatNumber(p.bestAnte)}
          // Endless mode goes past the last level.
          detail={
            p.bestAnte <= DEFAULT_RUN_CONFIG.antes ? t.ofAntes(DEFAULT_RUN_CONFIG.antes) : undefined
          }
          icon={FLAG}
        />
      </View>
      <HandStat
        label={t.bestHand}
        value={p.bestHand ? formatNumber(p.bestHand.score) : '—'}
        detail={p.bestHand ? HAND_NAMES[p.bestHand.type] : undefined}
      />
      {p.recordDetail && p.bestHand ? (
        <>
          <Button
            label={recordOpen ? es.game.close : t.openRecord}
            variant="secondary"
            onPress={() => setRecordOpen(!recordOpen)}
          />
          {recordOpen ? (
            <RecordDetails
              record={p.recordDetail}
              score={p.bestHand.score}
              type={p.bestHand.type}
            />
          ) : null}
        </>
      ) : null}
      <HandStat
        label={t.favorite}
        value={favorite ? HAND_NAMES[favorite] : '—'}
        detail={favorite ? t.times(p.handPlays[favorite]) : undefined}
      />
    </>
  );
}

function JokerTile({
  joker,
  found,
  won,
  locked,
  onPress,
}: {
  joker: JokerDefinition;
  found: boolean;
  won: boolean;
  locked: boolean;
  onPress: () => void;
}) {
  const name = JOKER_TEXTS[joker.id]?.name ?? joker.id;
  const rarity = RARITY_TEXTS[joker.rarity]?.name ?? joker.rarity;
  return (
    <Pressable
      testID={`collection-${joker.id}`}
      accessibilityRole={found || locked ? 'button' : undefined}
      accessibilityLabel={
        locked
          ? `${name}, ${t.locked}`
          : found
            ? `${name}, ${rarity}${won ? `, ${t.wonWith}` : ''}`
            : t.hiddenA11y(rarity)
      }
      disabled={!found && !locked}
      onPress={onPress}
      style={[styles.tile, found && styles.tileFound]}
    >
      {found && !locked ? (
        <JokerArt jokerId={joker.id} size={40} />
      ) : (
        <Text variant="title" tone="muted" maxFontSizeMultiplier={layout.fixedBoxFontScale}>
          {locked ? '×' : '?'}
        </Text>
      )}
      {won ? (
        <Text style={styles.star} maxFontSizeMultiplier={1}>
          ★
        </Text>
      ) : null}
    </Pressable>
  );
}

function Collection({ progress }: { progress: Progress }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { jokers, bosses } = DEFAULT_CONTENT;
  const selected = jokers.find((joker) => joker.id === openId);
  const locked =
    selected?.unlock && !progress.unlocked.includes(selected.id) ? selected.unlock : null;
  const foundJokers = jokers.filter((j) => progress.jokers.includes(j.id)).length;
  const beaten = bosses.filter((b) => progress.bosses.includes(b.id));
  const hidden = bosses.length - beaten.length;
  return (
    <>
      <Panel tone="night" contentStyle={styles.shelf}>
        <Text variant="title" accessibilityRole="header">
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
              locked={!!joker.unlock && !progress.unlocked.includes(joker.id)}
              onPress={() => setOpenId(joker.id)}
            />
          ))}
        </View>
      </Panel>
      <Panel tone="night" contentStyle={styles.shelf}>
        <Text variant="title" accessibilityRole="header">
          {t.bosses(beaten.length, bosses.length)}
        </Text>
        {beaten.map(({ id }) => (
          <View key={id} style={styles.boss} accessible testID={`boss-${id}`}>
            <BossArt bossId={id} size={48} />
            <SurfaceContext value="paper">
              <View style={styles.grow}>
                <Text variant="bodyMedium">{BOSS_TEXTS[id]?.name ?? id}</Text>
                <Text variant="caption" tone="muted">
                  {BOSS_TEXTS[id]?.rule}
                </Text>
              </View>
            </SurfaceContext>
          </View>
        ))}
        {hidden > 0 ? (
          <View style={styles.grid} accessible accessibilityLabel={t.hiddenBosses(hidden)}>
            {Array.from({ length: hidden }, (_, i) => (
              <View key={i} style={[styles.tile, styles.bossHidden]}>
                <Text variant="subtitle" tone="muted" maxFontSizeMultiplier={1}>
                  ?
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </Panel>
      <JokerDetailSheet
        joker={openId && !locked ? { instanceId: openId, jokerId: openId, state: {} } : null}
        onClose={() => setOpenId(null)}
      />
      <Sheet
        visible={!!locked}
        title={selected ? (JOKER_TEXTS[selected.id]?.name ?? selected.id) : ''}
        onClose={() => setOpenId(null)}
        testID="joker-unlock-detail"
      >
        {locked ? <Text center>{UNLOCK_TEXT[locked]}</Text> : null}
        <Button label={es.game.close} onPress={() => setOpenId(null)} />
      </Sheet>
    </>
  );
}

export default function ProgressScreen() {
  const progress = useProgress((s) => s.progress);
  const [tab, setTab] = useState<Tab>('stats');
  return (
    <Screen>
      <View style={styles.header}>
        <ScreenTitle>{t.title}</ScreenTitle>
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
              <SurfaceContext value={tab === id ? 'paper' : 'dark'}>
                <Text variant="button" numberOfLines={1} adjustsFontSizeToFit>
                  {t.tabs[id]}
                </Text>
              </SurfaceContext>
            </Pressable>
          ))}
        </View>
      </View>
      <ScrollView key={tab} contentContainerStyle={styles.body}>
        {tab === 'stats' ? <Stats progress={progress} /> : null}
        {tab === 'collection' ? <Collection progress={progress} /> : null}
        {tab === 'history' ? <RunHistory entries={progress.history} /> : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button testID="progress-back" label={t.back} onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: layout.gutter, paddingTop: layout.gutter, gap: spacing.md },
  tabs: { flexDirection: 'row', gap: spacing.sm },
  tab: {
    flex: 1,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.plum,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    boxShadow: shadows.hard,
  },
  tabOn: { backgroundColor: palette.cream },
  body: { padding: layout.gutter, gap: spacing.lg },
  empty: { padding: spacing.lg },
  stats: { flexDirection: 'row', gap: spacing.md },
  stat: { flex: 1 },
  statBody: { padding: spacing.md, gap: spacing.md, justifyContent: 'space-between' },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  grow: { flex: 1 },
  handStat: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  shelf: { gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  tile: {
    width: 52,
    height: 52,
    backgroundColor: palette.plum,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileFound: { backgroundColor: palette.cream },
  star: {
    position: 'absolute',
    top: 0,
    right: 0,
    fontSize: 14,
    lineHeight: 16,
    color: palette.gold,
    backgroundColor: palette.outline,
    paddingHorizontal: spacing.xxs,
  },
  boss: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xs,
    backgroundColor: palette.paper,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
  },
  bossHidden: { width: 32, height: 32 },
  footer: { paddingHorizontal: layout.gutter, paddingVertical: spacing.sm },
});
