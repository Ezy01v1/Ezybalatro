import { DEFAULT_RUN_CONFIG, type RunConfig } from '@naipes/engine';
import type { TutorialStepId } from '@/i18n/es';

/**
 * The guided first blind, as data. It plays the real engine on a fixed seed: a pair, a discard that
 * turns the hand into a flush, and a shop whose first offer is the simplest joker. A test replays
 * it, so a content or balance change that breaks the script fails there and not on a phone. If it
 * does: find another seed with a pair → discard 4 → flush → affordable joker.
 */
export const TUTORIAL_SEED = 'TUTORIAL-267';

/** Its own numbers, so tuning the game does not change the lesson. */
export const TUTORIAL_CONFIG: RunConfig = {
  ...DEFAULT_RUN_CONFIG,
  anteTargets: [250, 250, 250, 250, 250, 250, 250, 250],
  editionOneIn: 0,
};

export type TutorialStep = { readonly id: TutorialStepId } & (
  | { readonly kind: 'read' }
  /** Moves on once exactly these cards are selected; the others cannot be tapped. */
  | { readonly kind: 'select'; readonly cards: readonly string[] }
  | { readonly kind: 'play' }
  | { readonly kind: 'discard' }
  | { readonly kind: 'buy'; readonly offerIndex: number }
);

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  { id: 'goal', kind: 'read' },
  { id: 'pickPair', kind: 'select', cards: ['8c', '8h'] },
  { id: 'chipsMult', kind: 'read' },
  { id: 'playPair', kind: 'play' },
  { id: 'notEnough', kind: 'read' },
  { id: 'pickJunk', kind: 'select', cards: ['5c', '4h', 'Kc', 'Jc'] },
  { id: 'discard', kind: 'discard' },
  { id: 'pickFlush', kind: 'select', cards: ['7s', '9s', 'Js', 'Ts', '5s'] },
  { id: 'playFlush', kind: 'play' },
  { id: 'reward', kind: 'read' },
  { id: 'buyJoker', kind: 'buy', offerIndex: 0 },
  { id: 'done', kind: 'read' },
];
