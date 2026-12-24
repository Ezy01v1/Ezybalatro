import { createRun, runReducer, type RunAction, type RunState } from '@naipes/engine';
import { useState } from 'react';
import { buildPlayback, type Playback } from '@/game/playback';
import { TUTORIAL_CONFIG, TUTORIAL_SEED, TUTORIAL_STEPS } from './script';

interface State {
  readonly index: number;
  readonly run: RunState;
  readonly selected: readonly string[];
  readonly playback: Playback | null;
  /** Result of the hand being counted; adopted when the count ends. */
  readonly pending: RunState | null;
}

const start = (): State => ({
  index: 0,
  run: createRun(TUTORIAL_SEED, TUTORIAL_CONFIG).state,
  selected: [],
  playback: null,
  pending: null,
});

/**
 * The tutorial's own run, in memory only: it never touches the game store nor the saved run. Each
 * handler does something only when the current step asks for it.
 */
export function useTutorial() {
  const [state, setState] = useState(start);
  const step = TUTORIAL_STEPS[state.index]!;
  const next = (change: Partial<State> = {}) =>
    setState((s) => ({ ...s, ...change, index: Math.min(s.index + 1, TUTORIAL_STEPS.length - 1) }));
  const apply = (action: RunAction) => {
    const result = runReducer(state.run, action);
    if (!result.ok) throw new Error(`Tutorial step ${step.id} rejected: ${result.error.code}`);
    return result;
  };

  return {
    step,
    number: state.index + 1,
    total: TUTORIAL_STEPS.length,
    run: state.run,
    selected: state.selected,
    playback: state.playback,

    read() {
      if (step.kind === 'read') next();
    },
    /** Returns whether the tap did something. */
    toggle(cardId: string): boolean {
      if (step.kind !== 'select' || !step.cards.includes(cardId)) return false;
      const selected = state.selected.includes(cardId)
        ? state.selected.filter((id) => id !== cardId)
        : [...state.selected, cardId];
      if (selected.length === step.cards.length) next({ selected });
      else setState({ ...state, selected });
      return true;
    },
    play() {
      if (step.kind !== 'play' || state.playback) return;
      const cardIds = state.run.hand.map((c) => c.id).filter((id) => state.selected.includes(id));
      const { state: pending, events } = apply({ type: 'play', cardIds });
      const scored = events.find((e) => e.type === 'handScored');
      if (scored?.type !== 'handScored') return;
      setState({ ...state, playback: buildPlayback(scored), pending, selected: [] });
    },
    finishPlayback() {
      if (state.pending) next({ run: state.pending, pending: null, playback: null });
    },
    discard() {
      if (step.kind !== 'discard') return;
      next({ run: apply({ type: 'discard', cardIds: state.selected }).state, selected: [] });
    },
    buy() {
      if (step.kind !== 'buy') return;
      next({ run: apply({ type: 'buy', offerIndex: step.offerIndex }).state });
    },
  };
}
