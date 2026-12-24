import {
  blindTarget,
  DEFAULT_CONTENT,
  jokerSlotsFor,
  mostPlayedHand,
  type BlindKind,
  type RunState,
} from '@naipes/engine';
import { useState } from 'react';
import { ArtWindow } from '@/components/shared/ArtWindow';
import { BossArt } from '@/components/shared/JokerArt';
import { ScrollView, StyleSheet, View } from 'react-native';
import { haptics, playSound } from '@/feedback/feedback';
import { formatMoney, formatNumber } from '@/game/format';
import { useGame } from '@/game/store';
import { BOSS_TEXTS, es, HAND_NAMES, TAG_TEXTS } from '@/i18n/es';
import { layout, outlineWidth, palette, shadows, spacing, touchTarget } from '@/theme/tokens';
import { HelpButton } from '@/ui/HelpButton';
import { Notice } from '@/ui/Notice';
import { Chip, Panel } from '@/ui/Panel';
import { Button, Screen, Text } from '@/ui/primitives';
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
  const a11y = [
    name,
    status,
    t.targetA11y(target),
    t.rewardA11y(reward),
    boss?.rule,
    position >= 0 ? prize : null,
  ]
    .filter(Boolean)
    .join('. ');

  if (position < 0) {
    return (
      <View testID={`blind-${blind}`} style={styles.past} accessible accessibilityLabel={a11y}>
        <Text variant="subtitle" tone="muted" style={styles.name}>
          {name}
        </Text>
        <Chip>
          <Text variant="caption" tone="muted">
            {status}
          </Text>
        </Chip>
      </View>
    );
  }
  return (
    <Panel
      tone="tin"
      edge={current ? palette.gold : undefined}
      testID={`blind-${blind}`}
      contentStyle={styles.row}
      accessible
      accessibilityLabel={a11y}
    >
      <View style={styles.rowHeader}>
        {boss ? (
          <ArtWindow>
            <BossArt bossId={run.bossId} size={48} />
          </ArtWindow>
        ) : null}
        <Text variant={current ? 'title' : 'subtitle'} style={styles.name}>
          {name}
        </Text>
        <Chip style={current && styles.now}>
          <Text variant="caption" tone={current ? 'primaryFg' : 'fg'}>
            {status}
          </Text>
        </Chip>
      </View>
      <Chip style={styles.numbers}>
        <Text variant={current ? 'scoreXL' : 'subtitle'}>{target}</Text>
        <Text variant="subtitle" tone="money">
          {`+${reward}`}
        </Text>
      </Chip>
      {boss ? <Text>{boss.rule}</Text> : null}
      {prize ? (
        <Panel tone="paper" style={styles.prize}>
          <Text variant="caption">{prize}</Text>
        </Panel>
      ) : null}
    </Panel>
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
        <Panel tone="tin" style={styles.plate} contentStyle={styles.plateContent}>
          <Text variant="subtitle" accessibilityRole="header" style={styles.name}>
            {es.game.level(run.ante)}
          </Text>
          <Chip>
            <Text
              variant="subtitle"
              tone="money"
              accessibilityLabel={t.moneyA11y(formatMoney(run.money))}
            >
              {formatMoney(run.money)}
            </Text>
          </Chip>
        </Panel>
        {onHelp ? <HelpButton onPress={onHelp} /> : null}
      </View>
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
          <Text variant="caption" tone="muted" center>
            {t.skipCost}
          </Text>
        ) : null}
        <View style={styles.actions}>
          {canSkip ? (
            <Button
              testID="skip-blind-button"
              variant="secondary"
              label={confirming ? t.skipConfirm : t.skip}
              onPress={onSkip}
              style={styles.action}
            />
          ) : null}
          <Button
            testID="start-blind-button"
            label={t.play}
            onPress={() => {
              playSound('deal');
              startBlind();
            }}
            style={styles.action}
          />
        </View>
      </View>
      <JokerDetailSheet joker={detail} onClose={() => setDetailId(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.gutter,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  plate: { flex: 1 },
  plateContent: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touchTarget - 2 * outlineWidth,
    paddingVertical: spacing.xxs,
    paddingHorizontal: spacing.md,
  },
  content: { paddingHorizontal: layout.gutter, gap: spacing.md, paddingBottom: spacing.md },
  past: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: palette.tealDeep,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
  },
  row: { gap: spacing.sm, padding: spacing.md },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  now: { backgroundColor: palette.turquoise },
  name: { flex: 1 },
  numbers: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  prize: { boxShadow: shadows.small },
  // Reserved so the notice never moves the buttons.
  noticeSlot: { minHeight: spacing.xl, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: layout.gutter, paddingBottom: spacing.sm, gap: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.md },
  action: { flex: 1, minHeight: layout.actionBarHeight },
});
