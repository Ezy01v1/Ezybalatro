import { maxCardsPlayable, previewPlay } from '@naipes/engine';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ActionBar, BlindBar, HandPreview, ScoreHeader } from '@/components/roguelike/GameHud';
import { HandFan } from '@/components/roguelike/HandFan';
import { ScoringStage } from '@/components/roguelike/ScoringStage';
import { useScoringPlayback } from '@/components/roguelike/useScoringPlayback';
import { JokerArt } from '@/components/shared/JokerArt';
import { haptics, playSound } from '@/feedback/feedback';
import { es, JOKER_TEXTS, TUTORIAL_TEXTS } from '@/i18n/es';
import { colors, layout, radii, spacing } from '@/theme/tokens';
import { useTutorial } from '@/tutorial/useTutorial';
import { Button, DecoRule, Screen, Text } from '@/ui/primitives';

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
      <BlindBar ante={1} blind="small" bossId={null} money={run.money} />
      {inShop ? null : (
        <ScoreHeader
          score={view?.finished ? playback!.roundScore : run.roundScore}
          target={run.target}
        />
      )}
      <DecoRule style={styles.rule} />

      <View style={styles.coach} testID={`tutorial-${step.id}`}>
        <Text variant="caption" tone="muted">
          {t.progress(tutorial.number, tutorial.total)}
        </Text>
        <Text accessibilityLiveRegion="polite">{TUTORIAL_TEXTS[step.id]}</Text>
        {step.kind === 'read' && !last ? (
          <Button testID="tutorial-next" label={t.next} onPress={tutorial.read} />
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.stage}>
        {inShop && joker ? (
          <View style={styles.offer} testID="tutorial-offer">
            <JokerArt jokerId={joker.jokerId} size={72} />
            <Text variant="subtitle" center>
              {JOKER_TEXTS[joker.jokerId]?.name}
            </Text>
            <Text tone="muted" center>
              {JOKER_TEXTS[joker.jokerId]?.description}
            </Text>
            {joker.sold ? (
              <Text variant="bodyMedium" tone="success">
                {es.shop.bought}
              </Text>
            ) : (
              <Button
                testID="tutorial-buy"
                label={es.shop.buy(joker.price)}
                inactive={step.kind !== 'buy'}
                onPress={() => {
                  if (step.kind !== 'buy') return;
                  playSound('coin');
                  tutorial.buy();
                }}
              />
            )}
          </View>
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
        </>
      )}

      <View style={styles.footer}>
        {last && onStartRun ? (
          <Button testID="tutorial-start-run" label={t.startRun} onPress={onStartRun} />
        ) : null}
        <Button
          testID="tutorial-leave"
          variant="ghost"
          label={last ? t.finish : t.skip}
          onPress={onLeave}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rule: { marginHorizontal: layout.gutter, marginBottom: spacing.sm },
  coach: {
    marginHorizontal: layout.gutter,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  stage: { flexGrow: 1, justifyContent: 'center', paddingVertical: spacing.sm },
  offer: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: layout.gutter },
  hand: { paddingHorizontal: layout.gutter },
  footer: { paddingHorizontal: layout.gutter, paddingBottom: spacing.sm, gap: spacing.sm },
});
