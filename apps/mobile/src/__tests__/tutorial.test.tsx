import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRun, replayRun, type RunAction } from '@naipes/engine';
import { TutorialScreen } from '@/components/tutorial/TutorialScreen';
import { useGame } from '@/game/store';
import { es, TUTORIAL_TEXTS } from '@/i18n/es';
import { TUTORIAL_CONFIG, TUTORIAL_SEED, TUTORIAL_STEPS } from '@/tutorial/script';

const press = (testID: string) => fireEvent.press(screen.getByTestId(testID));
const at = (id: string) => expect(screen.getByTestId(`tutorial-${id}`)).toBeTruthy();
/** Lets the count play: each step schedules the next one after its render. */
const settle = async () => {
  for (let i = 0; i < 15; i++) await act(async () => void jest.advanceTimersByTime(750));
};

beforeEach(() => {
  jest.useFakeTimers();
  useGame.getState().exitRun();
});
afterEach(() => jest.useRealTimers());

describe('tutorial script', () => {
  it('still matches the engine: pair, discard, flush, joker', () => {
    let selected: readonly string[] = [];
    const actions: RunAction[] = [];
    for (const step of TUTORIAL_STEPS) {
      if (step.kind === 'select') selected = step.cards;
      if (step.kind === 'play' || step.kind === 'discard')
        actions.push({ type: step.kind, cardIds: selected });
      if (step.kind === 'buy') actions.push({ type: 'buy', offerIndex: step.offerIndex });
    }
    const { state, events } = replayRun({ seed: TUTORIAL_SEED, config: TUTORIAL_CONFIG, actions });
    const hands = events.flatMap((e) => (e.type === 'handScored' ? [e] : []));
    expect(hands.map((h) => h.handType)).toEqual(['pair', 'flush']);
    // The numbers the texts mention.
    expect(TUTORIAL_TEXTS.goal).toContain(
      String(createRun(TUTORIAL_SEED, TUTORIAL_CONFIG).state.target),
    );
    expect(TUTORIAL_TEXTS.notEnough).toContain(String(hands[0]!.score));
    expect(state.phase).toBe('shop');
    expect(state.jokers.map((j) => j.jokerId)).toEqual(['ember']);
  });

  it('every step has its text', () => {
    for (const { id } of TUTORIAL_STEPS) expect(TUTORIAL_TEXTS[id]).toBeTruthy();
  });
});

describe('TutorialScreen', () => {
  it('walks through the whole lesson without touching the saved run', async () => {
    useGame.getState().startRun('MINE');
    const mine = useGame.getState().run;
    const onLeave = jest.fn();
    await render(<TutorialScreen onLeave={onLeave} />);

    at('goal');
    await press('tutorial-next');
    at('pickPair');
    // Only the cards of the step respond.
    await press('card-Kc');
    expect(screen.getByTestId('card-Kc').props.accessibilityState.selected).toBe(false);
    await press('card-8c');
    await press('card-8h');
    at('chipsMult');
    // A reading step: "Siguiente" takes the place of the play buttons.
    expect(screen.queryByTestId('play-button')).toBeNull();
    await press('tutorial-next');
    at('playPair');
    expect(screen.getByTestId('discard-button').props.accessibilityState.disabled).toBe(true);
    await press('play-button');
    await settle();
    at('notEnough');
    await press('tutorial-next');
    for (const id of ['5c', '4h', 'Kc', 'Jc']) await press(`card-${id}`);
    at('discard');
    expect(screen.getByTestId('play-button').props.accessibilityState.disabled).toBe(true);
    await press('discard-button');
    for (const id of ['7s', '9s', 'Js', 'Ts', '5s']) await press(`card-${id}`);
    at('playFlush');
    await press('play-button');
    await settle();
    at('reward');
    await press('tutorial-next');
    at('buyJoker');
    await press('tutorial-buy');
    at('done');

    // With a run in progress it only offers to go back.
    expect(screen.queryByTestId('tutorial-start-run')).toBeNull();
    expect(screen.getByText(es.tutorial.finish)).toBeTruthy();
    await press('tutorial-leave');
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(useGame.getState().run).toBe(mine);
  }, 20_000); // The longest test: close to the default 5 s on a busy machine.

  it('can be skipped from the first step', async () => {
    const onLeave = jest.fn();
    await render(<TutorialScreen onLeave={onLeave} onStartRun={jest.fn()} />);
    expect(screen.getByText(es.tutorial.skip)).toBeTruthy();
    await press('tutorial-leave');
    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});
