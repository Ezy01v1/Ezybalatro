import { maxCardsPlayable, previewPlay } from '@naipes/engine';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ActionBar, BlindBar, HandPreview, ScoreHeader } from '@/components/roguelike/GameHud';
import { HandFan } from '@/components/roguelike/HandFan';
import { ScoringStage } from '@/components/roguelike/ScoringStage';
import { useScoringPlayback } from '@/components/roguelike/useScoringPlayback';
import { ArtWindow } from '@/components/shared/ArtWindow';
import { JokerArt } from '@/components/shared/JokerArt';
import { ARROW_DOWN, PARROT } from '@/components/shared/menu-drawings';
import { PixelArt } from '@/components/shared/pixel-art';
import { haptics, playSound } from '@/feedback/feedback';
import { es, JOKER_TEXTS, TUTORIAL_TEXTS } from '@/i18n/es';
import { layout, palette, spacing } from '@/theme/tokens';
import { useTutorial } from '@/tutorial/useTutorial';
import { Panel } from '@/ui/Panel';
import { Button, Screen, Text } from '@/ui/primitives';

const t = es.tutorial;
const NO_CARDS: ReadonlySet<string> = new Set();

/** The first blind, step by step, with the same pieces as the real game. */
export function TutorialScreen({
  onLeave,
  onStartRun,
}: {
  onLeave: () => void;
  /** Absent while there is a run in progress: the tutorial must not replace it. */
  onStartRun?: () => void;
}) {
  const tutorial = useTutorial();
  const { step, run, selected, playback } = tutorial;
  const view = useScoringPlayback(playback, () => {
    if (step.id === 'playFlush') {
      haptics.win();
      playSound('win');
    }
    tutorial.finishPlayback();
  });

  const inShop = run.phase !== 'blind';
  const last = step.id === 'done';
  const reading = step.kind === 'read' && !last;
  const preview = previewPlay(run, selected);
  const played = playback ? run.hand.filter((c) => playback.playedIds.includes(c.id)) : [];
  const inHand = playback ? run.hand.filter((c) => !playback.playedIds.includes(c.id)) : run.hand;
  const wanted = step.kind === 'select' ? step.cards : null;
  const dimmed = wanted
    ? new Set(inHand.filter((c) => !wanted.includes(c.id)).map((c) => c.id))
    : NO_CARDS;
  const offer = run.shop[0];
  const joker = offer?.kind === 'joker' ? offer : null;

  return (
    <Screen>
      <View style={styles.top}>
        <Text variant="caption" style={styles.step}>
          {t.progress(tutorial.number, tutorial.total)}
        </Text>
        {last ? null : (
          <Button testID="tutorial-leave" variant="ghost" label={t.skip} onPress={onLeave} />
        )}
      </View>
      <BlindBar ante={1} blind="small" bossId={null} money={run.money} />
      {inShop ? null : (
        <ScoreHeader
          score={view?.finished ? playback!.roundScore : run.roundScore}
          target={run.target}
        />
      )}
      <ScrollView contentContainerStyle={styles.stage}>
        {inShop && joker ? (
          <Panel
            tone="cream"
            style={styles.offer}
            contentStyle={styles.offerBody}
            testID="tutorial-offer"
          >
            <ArtWindow>
              <JokerArt jokerId={joker.jokerId} size={96} />
            </ArtWindow>
            <Text variant="subtitle" center>
              {JOKER_TEXTS[joker.jokerId]?.name}
            </Text>
            <Text tone="muted" center>
              {JOKER_TEXTS[joker.jokerId]?.description}
            </Text>
            {joker.sold ? (
              <Text variant="bodyMedium" center>
                {es.shop.bought}
              </Text>
            ) : (
              <Button
                testID="tutorial-buy"
                variant="buy"
                label={es.shop.buy(joker.price)}
                inactive={step.kind !== 'buy'}
                onPress={() => {
                  if (step.kind !== 'buy') return;
                  playSound('coin');
                  tutorial.buy();
                }}
              />
            )}
          </Panel>
        ) : playback && view ? (
          <>
            <HandPreview
              handType={playback.handType}
              chips={view.chips}
              mult={view.mult}
              score={view.finished ? playback.score : null}
            />
            <ScoringStage
              cards={played}
              scoringIds={playback.scoringIds}
              pulses={view.cardPulses}
              labels={view.cardLabels}
            />
          </>
        ) : (
          <HandPreview
            handType={preview?.handType ?? null}
            level={preview?.level}
            chips={preview?.chips}
            mult={preview?.mult}
          />
        )}
      </ScrollView>

      {/* Out of the way while the hand is counted: low screens need the room. */}
      {playback ? null : (
        <Panel tone="cream" style={styles.coach} testID={`tutorial-${step.id}`}>
          <View style={styles.coachRow}>
            <ArtWindow>
              <PixelArt drawing={PARROT} width={48} />
            </ArtWindow>
            <Text accessibilityLiveRegion="polite" style={styles.coachText}>
              {TUTORIAL_TEXTS[step.id]}
            </Text>
          </View>
        </Panel>
      )}
      {/* Always takes its height: the hand must not jump between steps. */}
      <View style={styles.arrow}>
        {step.kind === 'select' ? <PixelArt drawing={ARROW_DOWN} width={20} /> : null}
      </View>

      {inShop ? null : (
        <>
          <View style={styles.hand}>
            <HandFan
              cards={inHand}
              selected={selected}
              debuffedIds={NO_CARDS}
              dimmedIds={dimmed}
              onToggle={(cardId) => {
                if (tutorial.toggle(cardId)) {
                  haptics.select();
                  playSound('select');
                } else haptics.limit();
              }}
            />
          </View>
          {reading ? null : (
            <ActionBar
              handsLeft={run.handsLeft}
              discardsLeft={run.discardsLeft}
              selectedCount={selected.length}
              maxPlay={maxCardsPlayable(run)}
              busy={!!playback || (step.kind !== 'play' && step.kind !== 'discard')}
              only={step.kind === 'play' || step.kind === 'discard' ? step.kind : undefined}
              onPlay={tutorial.play}
              onDiscard={() => {
                playSound('deal');
                tutorial.discard();
              }}
            />
          )}
        </>
      )}

      {/* Where the play buttons are, which do nothing in these steps. */}
      {reading ? (
        <View style={styles.footer}>
          <Button testID="tutorial-next" label={t.next} onPress={tutorial.read} />
        </View>
      ) : null}
      {last ? (
        <View style={styles.footer}>
          {onStartRun ? (
            <Button testID="tutorial-start-run" label={t.startRun} onPress={onStartRun} />
          ) : null}
          <Button testID="tutorial-leave" variant="ghost" label={t.finish} onPress={onLeave} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: layout.gutter,
    marginTop: spacing.xs,
  },
  step: {
    color: palette.cream,
    backgroundColor: palette.teal,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  stage: { flexGrow: 1, justifyContent: 'center', paddingVertical: spacing.sm },
  offer: { marginHorizontal: layout.gutter },
  offerBody: { padding: spacing.md, gap: spacing.sm },
  coach: { marginHorizontal: layout.gutter },
  coachRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  coachText: { flex: 1 },
  arrow: { height: 20, alignItems: 'center', justifyContent: 'flex-end' },
  hand: { paddingHorizontal: layout.gutter },
  footer: { paddingHorizontal: layout.gutter, paddingBottom: spacing.sm, gap: spacing.sm },
});
