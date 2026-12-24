import {
  blindTarget,
  DEFAULT_CONTENT,
  jokerSlotsFor,
  mostPlayedHand,
  type BlindKind,
  type RunState,
} from '@naipes/engine';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { haptics, playSound } from '@/feedback/feedback';
import { formatMoney, formatNumber } from '@/game/format';
import { useGame } from '@/game/store';
import { BOSS_TEXTS, es, HAND_NAMES, TAG_TEXTS } from '@/i18n/es';
import { colors, layout, radii, spacing } from '@/theme/tokens';
import { HelpButton } from '@/ui/HelpButton';
import { Notice } from '@/ui/Notice';
import { Button, DecoRule, Screen, Text } from '@/ui/primitives';
import { useArmed } from '@/ui/useArmed';
import { useTransientNotice } from '@/ui/useTransientNotice';
import { JokerDetailSheet } from './JokerDetailSheet';
import { JokerRail } from './JokerRail';
import { TagPills } from './TagPills';

const BLINDS: readonly BlindKind[] = ['small', 'big', 'boss'];
const t = es.blindSelect;

/** Name and effect of a tag. The one that levels up a hand says which hand it would be now. */
function tagPrize(run: RunState, tagId: string): string {
  const text = TAG_TEXTS[tagId] ?? { name: tagId, description: '' };
  const effect = DEFAULT_CONTENT.tags.find((tag) => tag.id === tagId)?.effect;
  const hand = effect?.op === 'levelUpMostPlayed' ? HAND_NAMES[mostPlayedHand(run)] : null;
  return t.skipFor(text.name, hand ? t.handNow(text.description, hand) : text.description);
}

/** One blind of the ante: what it asks, what it pays and what skipping it gives. */
function BlindRow({ run, blind }: { run: RunState; blind: BlindKind }) {
  const position = BLINDS.indexOf(blind) - BLINDS.indexOf(run.blind);
  const current = position === 0;
  const boss = blind === 'boss' ? BOSS_TEXTS[run.bossId] : undefined;
  const name = boss?.name ?? es.game.blind[blind];
  const target = formatNumber(blindTarget(run, blind));
  const reward = formatMoney(run.config.blindReward[blind]);
  const tagId = blind === 'boss' ? null : run.blindTags[blind];
  const prize = tagId ? tagPrize(run, tagId) : null;
  const status = position < 0 ? t.past : current ? t.current : t.upcoming;
  return (
    <View
      testID={`blind-${blind}`}
      style={[styles.row, current && styles.rowCurrent, position < 0 && styles.rowPast]}
      accessible
      accessibilityLabel={[
        name,
        status,
        t.targetA11y(target),
        t.rewardA11y(reward),
        boss?.rule,
        position >= 0 ? prize : null,
      ]
        .filter(Boolean)
        .join('. ')}
    >
      <View style={styles.rowHeader}>
        <Text variant="subtitle" style={styles.name}>
          {name}
        </Text>
        <Text variant="caption" tone={current ? 'primary' : 'muted'}>
          {status}
        </Text>
      </View>
      {position >= 0 ? (
        <>
          <View style={styles.numbers}>
            <Text variant="numeric">{target}</Text>
            <Text variant="bodyMedium" tone="money">
              {`+${reward}`}
            </Text>
          </View>
          {boss ? (
            <Text variant="caption" tone="mult">
              {boss.rule}
            </Text>
          ) : null}
          {prize ? (
            <Text variant="caption" tone="muted">
              {prize}
            </Text>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

/** Between the shop and the next blind: play it, or give it up (with its shop) for a tag. */
export function BlindSelectScreen({ run, onHelp }: { run: RunState; onHelp?: () => void }) {
  const startBlind = useGame((s) => s.startBlind);
  const skipBlind = useGame((s) => s.skipBlind);
  const moveJoker = useGame((s) => s.moveJoker);
  const [armedSkip, setArmedSkip] = useArmed<BlindKind>();
  const [notice, showNotice] = useTransientNotice();
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = run.jokers.find((j) => j.instanceId === detailId) ?? null;
  const canSkip = run.blind !== 'boss';
  const confirming = armedSkip === run.blind;

  const onSkip = () => {
    if (!confirming) return setArmedSkip(run.blind);
    setArmedSkip(null);
    const tagId = skipBlind();
    haptics.select();
    playSound('coin');
    const tag = tagId ? TAG_TEXTS[tagId] : undefined;
    if (tag) showNotice(t.tagWon(tag.name));
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="display" accessibilityRole="header">
          {es.game.level(run.ante)}
        </Text>
        <View style={styles.headerRight}>
          <Text
            variant="numeric"
            tone="money"
            accessibilityLabel={t.moneyA11y(formatMoney(run.money))}
          >
            {formatMoney(run.money)}
          </Text>
          {onHelp ? <HelpButton onPress={onHelp} /> : null}
        </View>
      </View>
      <DecoRule style={styles.rule} />
      <ScrollView contentContainerStyle={styles.content}>
        {BLINDS.map((blind) => (
          <BlindRow key={blind} run={run} blind={blind} />
        ))}
        <TagPills tagIds={run.tags} />
        <Text variant="caption" tone="muted">
          {es.shop.yourJokers}
        </Text>
        <JokerRail
          jokers={run.jokers}
          slots={jokerSlotsFor(run)}
          onPressJoker={setDetailId}
          onMove={moveJoker}
        />
      </ScrollView>
      <View style={styles.noticeSlot}>{notice ? <Notice message={notice} /> : null}</View>
      <View style={styles.footer}>
        {canSkip ? (
          <>
            <Text variant="caption" tone="muted" center>
              {t.skipCost}
            </Text>
            <Button
              testID="skip-blind-button"
              variant="secondary"
              label={confirming ? t.skipConfirm : t.skip}
              onPress={onSkip}
            />
          </>
        ) : null}
        <Button
          testID="start-blind-button"
          label={t.play}
          onPress={() => {
            playSound('deal');
            startBlind();
          }}
          style={styles.play}
        />
      </View>
      <JokerDetailSheet joker={detail} onClose={() => setDetailId(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: layout.gutter,
    paddingTop: spacing.md,
  },
  rule: { marginHorizontal: layout.gutter, marginVertical: spacing.sm },
  content: { paddingHorizontal: layout.gutter, gap: spacing.md, paddingBottom: spacing.md },
  row: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  rowCurrent: { borderColor: colors.primary, borderWidth: 2 },
  rowPast: { opacity: 0.55 },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: { flex: 1 },
  numbers: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.md },
  // Reserved so the notice never moves the buttons.
  noticeSlot: { minHeight: spacing.xl, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: layout.gutter, paddingBottom: spacing.sm, gap: spacing.sm },
  play: { minHeight: layout.actionBarHeight },
});
