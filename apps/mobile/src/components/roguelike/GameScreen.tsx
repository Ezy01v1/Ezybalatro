import {
  findConsumable,
  isCardDebuffed,
  jokerSlotsFor,
  maxCardsPlayable,
  previewPlay,
  type RunState,
} from '@naipes/engine';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { haptics, playSound } from '@/feedback/feedback';
import { formatNumber } from '@/game/format';
import { useGame } from '@/game/store';
import { es } from '@/i18n/es';
import { layout, outlineWidth, palette, shadows, spacing, touchTarget } from '@/theme/tokens';
import { Notice } from '@/ui/Notice';
import { Screen, Text } from '@/ui/primitives';
import { useArmed } from '@/ui/useArmed';
import { useTransientNotice } from '@/ui/useTransientNotice';
import { consumableErrorText } from './consumable-errors';
import { ConsumableSheet } from './ConsumableSheet';
import { ConsumableTray } from './ConsumableTray';
import { DeckSheet } from './DeckSheet';
import {
  ActionBar,
  BlindBar,
  HandPreview,
  ScoreHeader,
  TargetingBar,
  TargetingPanel,
} from './GameHud';
import { HandFan } from './HandFan';
import { JokerDetailSheet } from './JokerDetailSheet';
import { JokerRail } from './JokerRail';
import { DeckIcon } from '@/components/shared/DeckIcon';
import { HandLevelsSheet } from './HandLevelsSheet';
import { ScoringStage } from './ScoringStage';
import { MultiplierChain, RecordStamp } from './ScoringCelebration';
import { useScoringPlayback } from './useScoringPlayback';

/** How long "Solo puedes elegir 3" replaces the instruction. */
const LIMIT_HINT_MS = 1500;

export function GameScreen({ run, onHelp }: { run: RunState; onHelp?: () => void }) {
  const selected = useGame((s) => s.selected);
  const playback = useGame((s) => s.playback);
  const pendingRun = useGame((s) => s.pendingRun);
  const lastChanceGranted = useGame((s) =>
    s.pendingEvents.some((event) => event.type === 'lastChanceGranted'),
  );
  // While the "blind beaten" sheet is up, the header keeps showing the blind that was just won.
  const beaten = useGame((s) => s.roundSummary);
  const targeting = useGame((s) => s.targeting);
  const toggleCard = useGame((s) => s.toggleCard);
  const play = useGame((s) => s.play);
  const discard = useGame((s) => s.discard);
  const sortHand = useGame((s) => s.sortHand);
  const moveJoker = useGame((s) => s.moveJoker);
  const finishPlayback = useGame((s) => s.finishPlayback);
  const cancelTargeting = useGame((s) => s.cancelTargeting);
  const applyConsumable = useGame((s) => s.applyConsumable);
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = run.jokers.find((j) => j.instanceId === detailId) ?? null;
  const [levelsOpen, setLevelsOpen] = useState(false);
  const [deckOpen, setDeckOpen] = useState(false);
  const [consumableId, setConsumableId] = useState<string | null>(null);
  const [notice, showNotice] = useTransientNotice();
  const [limitHint, showLimitHint] = useTransientNotice(LIMIT_HINT_MS);
  // Both are tied to the exact selection they were made for: any change to the selection
  // (the store builds a new array each time) or leaving the mode invalidates them.
  const [failure, setFailure] = useState<{ text: string; selection: string[] } | null>(null);
  const [armedSelection, setArmedSelection] = useArmed<string[]>();
  const applyError = failure?.selection === selected ? failure.text : null;
  const armedApply = armedSelection === selected;

  // Card-picking mode. Never while a hand is being counted.
  const picking = targeting && !playback ? targeting : null;
  const pickedInstance = picking
    ? run.consumables.find((c) => c.instanceId === picking.instanceId)
    : undefined;
  const pickedDef = pickedInstance ? findConsumable(pickedInstance.consumableId) : undefined;
  // Destroying cards cannot be undone: the consumable's data says which ones do it.
  const destroys = !!pickedDef?.ops.some((op) => op.op === 'destroyCards');

  const view = useScoringPlayback(playback, () => {
    if (pendingRun?.status === 'lost') playSound('lose');
    else if (pendingRun && pendingRun.phase !== 'blind') {
      haptics.win();
      playSound('win');
    }
    finishPlayback();
    if (lastChanceGranted) showNotice(es.game.lastChanceGranted);
    else if (playback?.record && pendingRun?.phase === 'blind')
      showNotice(`${es.game.newRecord} · ${formatNumber(playback.score)}`);
  });

  // The Android Back button leaves the mode instead of leaving the screen.
  useEffect(() => {
    if (!targeting) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      cancelTargeting();
      return true;
    });
    return () => subscription.remove();
  }, [targeting, cancelTargeting]);

  const preview = useMemo(
    () =>
      previewPlay(
        run,
        run.hand.filter((c) => selected.includes(c.id)).map((c) => c.id),
      ),
    [run, selected],
  );
  const debuffedIds = useMemo(
    () => new Set(run.hand.filter((c) => isCardDebuffed(run, c)).map((c) => c.id)),
    [run],
  );

  const onToggle = (cardId: string) => {
    const result = toggleCard(cardId);
    if (result === 'limit') {
      haptics.limit();
      if (pickedDef?.targets) showLimitHint(es.consumables.targeting.limit(pickedDef.targets.max));
    } else {
      haptics.select();
      playSound('select');
    }
  };

  const onApply = () => {
    if (!picking || !pickedInstance) return;
    if (destroys && !armedApply) return setArmedSelection(selected);
    const code = applyConsumable(picking.instanceId);
    if (code) {
      haptics.limit();
      setFailure({
        text: consumableErrorText(code, run, pickedInstance.consumableId, selected.length),
        selection: selected,
      });
      setArmedSelection(null);
      return;
    }
    haptics.select();
    playSound('deal');
  };

  const playedCards = playback ? run.hand.filter((c) => playback.playedIds.includes(c.id)) : [];
  const handCards = playback
    ? run.hand.filter((c) => !playback.playedIds.includes(c.id))
    : run.hand;
  const displayScore = view?.finished ? playback!.roundScore : run.roundScore;

  return (
    <Screen>
      <BlindBar
        ante={beaten?.ante ?? run.ante}
        blind={beaten?.blind ?? run.blind}
        bossId={(beaten?.blind ?? run.blind) === 'boss' ? run.bossId : null}
        money={run.money}
        onOpenLevels={() => setLevelsOpen(true)}
        onHelp={onHelp}
      />
      <ScoreHeader
        score={beaten?.roundScore ?? displayScore}
        target={beaten?.target ?? run.target}
      />
      <View
        style={[styles.jokers, picking && styles.dimmed]}
        pointerEvents={picking ? 'none' : 'auto'}
      >
        <JokerRail
          jokers={run.jokers}
          slots={jokerSlotsFor(run)}
          pulses={view?.jokerPulses}
          labels={view?.jokerLabels}
          onPressJoker={setDetailId}
          onMove={moveJoker}
        />
      </View>

      <View style={styles.playArea}>
        <Pressable
          style={styles.playZone}
          onPress={view ? view.skip : undefined}
          accessibilityHint={view ? es.game.skip : undefined}
          disabled={!view}
          // Only a stop for the screen reader while skipping is possible: otherwise it would
          // merge its children (hand preview, targeting hint) into one silent node.
          accessible={!!view}
        >
          {playback && view ? (
            <>
              <HandPreview
                handType={playback.handType}
                chips={view.chips}
                mult={view.mult}
                score={view.finished ? playback.score : null}
              />
              <ScoringStage
                cards={playedCards}
                scoringIds={playback.scoringIds}
                pulses={view.cardPulses}
                labels={view.cardLabels}
              />
              <View style={styles.celebration} pointerEvents="none">
                {view.finished && playback.record ? (
                  <RecordStamp record={playback.record} score={playback.score} />
                ) : (
                  <MultiplierChain values={view.multiplierChain} />
                )}
              </View>
            </>
          ) : picking && pickedInstance ? (
            <TargetingPanel
              consumableId={pickedInstance.consumableId}
              count={selected.length}
              error={applyError}
              limitHit={limitHint !== null}
            />
          ) : (
            <HandPreview
              handType={preview?.handType ?? null}
              level={preview?.level}
              chips={preview?.chips}
              mult={preview?.mult}
            />
          )}
        </Pressable>
        {notice ? (
          <View style={styles.noticeAnchor} pointerEvents="none">
            <Notice message={notice} />
          </View>
        ) : null}
      </View>

      {/* Nothing here responds while a hand is counted, and the played cards need the room. */}
      {playback ? null : (
        <View style={styles.tools}>
          <View style={styles.sort} accessibilityLabel={es.game.sortLabel}>
            {(['rank', 'suit'] as const).map((by, i) => (
              <Pressable
                key={by}
                testID={`sort-${by}`}
                accessibilityRole="button"
                onPress={() => sortHand(by)}
                style={[styles.sortItem, i > 0 && styles.sortRight]}
              >
                <Text variant="caption">{by === 'rank' ? es.game.sortRank : es.game.sortSuit}</Text>
              </Pressable>
            ))}
          </View>
          <ConsumableTray
            run={run}
            onPress={setConsumableId}
            disabled={!!beaten || !!targeting}
            activeId={targeting?.instanceId ?? null}
          />
          <Pressable
            testID="deck-open"
            accessibilityRole="button"
            accessibilityLabel={es.consumables.deck.openA11y(run.deck.length)}
            onPress={() => setDeckOpen(true)}
            style={styles.deckButton}
          >
            <DeckIcon />
            <Text
              variant="caption"
              tone="primaryFg"
              maxFontSizeMultiplier={layout.fixedBoxFontScale}
            >
              {es.game.deck(run.drawPile.length)}
            </Text>
          </Pressable>
        </View>
      )}
      <View style={styles.hand}>
        <HandFan
          cards={handCards}
          selected={selected}
          debuffedIds={debuffedIds}
          onToggle={onToggle}
        />
      </View>
      {picking && pickedDef?.targets ? (
        <TargetingBar
          count={selected.length}
          min={pickedDef.targets.min}
          max={pickedDef.targets.max}
          confirming={destroys && armedApply}
          onApply={onApply}
          onCancel={cancelTargeting}
        />
      ) : (
        <ActionBar
          handsLeft={run.handsLeft}
          discardsLeft={run.discardsLeft}
          selectedCount={selected.length}
          maxPlay={maxCardsPlayable(run)}
          busy={!!playback}
          onPlay={play}
          onDiscard={() => {
            playSound('deal');
            discard();
          }}
        />
      )}
      <JokerDetailSheet joker={detail} onClose={() => setDetailId(null)} />
      <HandLevelsSheet visible={levelsOpen} run={run} onClose={() => setLevelsOpen(false)} />
      <DeckSheet visible={deckOpen} run={run} onClose={() => setDeckOpen(false)} />
      <ConsumableSheet
        run={run}
        instanceId={consumableId}
        onClose={() => setConsumableId(null)}
        onUsed={showNotice}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  jokers: { paddingHorizontal: layout.gutter, paddingTop: spacing.md },
  dimmed: { opacity: 0.5 },
  playArea: { flex: 1, minHeight: 104 },
  playZone: { flex: 1, justifyContent: 'center', gap: spacing.md },
  celebration: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: spacing.sm },
  noticeAnchor: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: touchTarget,
    paddingHorizontal: layout.gutter,
  },
  sort: {
    flexDirection: 'row',
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    boxShadow: shadows.small,
  },
  sortItem: {
    minHeight: touchTarget - 2 * outlineWidth,
    minWidth: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.plumHigh,
    paddingHorizontal: spacing.xxs,
  },
  sortRight: { borderLeftWidth: outlineWidth, borderColor: palette.outline },
  // The "Mazo 36" counter is a button: the full touch height.
  deckButton: {
    flexDirection: 'row',
    gap: spacing.xs,
    minHeight: touchTarget,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.paper,
    borderWidth: outlineWidth,
    borderColor: palette.outline,
    boxShadow: shadows.small,
  },
  hand: { paddingHorizontal: layout.gutter, paddingTop: spacing.xs },
});
