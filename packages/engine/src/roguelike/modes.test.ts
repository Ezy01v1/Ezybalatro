import { describe, expect, it } from 'vitest';
import { buildRunConfig, DIFFICULTIES, STARTING_DECKS } from './modes';
import {
  blindTarget,
  createRun,
  DEFAULT_RUN_CONFIG,
  replayRun,
  runReducer,
  type RunAction,
  type RunConfig,
  type RunState,
} from './run';

const EASY: RunConfig = { ...DEFAULT_RUN_CONFIG, anteTargets: Array(8).fill(1) };

function act(state: RunState, action: RunAction): RunState {
  const result = runReducer(state, action);
  if (!result.ok) throw new Error(result.error.code);
  return result.state;
}

/** Plays one card per hand; leaves every shop and plays every blind. */
function step(state: RunState): RunAction {
  if (state.phase === 'shop') return { type: 'leaveShop' };
  if (state.phase === 'blindSelect') return { type: 'startBlind' };
  return { type: 'play', cardIds: [state.hand[0]!.id] };
}

function playUntil(state: RunState, done: (s: RunState) => boolean, log: RunAction[] = []) {
  for (let i = 0; i < 2000 && !done(state); i++) {
    const action = step(state);
    log.push(action);
    state = act(state, action);
  }
  expect(done(state)).toBe(true);
  return state;
}

describe('decks and difficulties', () => {
  it('the defaults are the standard run', () => {
    const { setup, ...config } = buildRunConfig();
    expect(config).toEqual(DEFAULT_RUN_CONFIG);
    expect(setup).toEqual({ deckId: 'classic', difficultyId: 'normal' });
  });

  it('every combination makes a playable run and survives being saved', () => {
    for (const deck of STARTING_DECKS)
      for (const difficulty of DIFFICULTIES) {
        const config = buildRunConfig(deck.id, difficulty.id);
        expect(config.hands).toBeGreaterThan(0);
        expect(config.discards).toBeGreaterThanOrEqual(0);
        const { state } = createRun('COMBO', config);
        expect(state.hand).toHaveLength(config.handSize);
        expect(state.deck.length).toBeGreaterThanOrEqual(config.minDeckSize);
        expect(new Set(state.deck.map((c) => c.id)).size).toBe(state.deck.length);
        expect(JSON.parse(JSON.stringify(state))).toEqual(state);
      }
  });

  it('the short deck has 40 cards, without 2, 3 and 4', () => {
    const { state } = createRun('SHORT', buildRunConfig('short'));
    expect(state.deck).toHaveLength(40);
    expect(state.deck.every((c) => c.rank >= 5)).toBe(true);
  });

  it('each difficulty asks for at least as much as the one before', () => {
    const firsts = DIFFICULTIES.map((d) => buildRunConfig('classic', d.id).anteTargets);
    for (let i = 1; i < firsts.length; i++)
      firsts[i]!.forEach((t, ante) => expect(t).toBeGreaterThanOrEqual(firsts[i - 1]![ante]!));
    expect(buildRunConfig('classic', 'extreme').blindReward.small).toBe(0);
  });

  it('unknown ids fall back to the defaults', () => {
    expect(buildRunConfig('gone', 'gone')).toEqual(buildRunConfig());
  });
});

describe('endless mode', () => {
  const won = playUntil(createRun('ENDLESS', EASY).state, (s) => s.status !== 'in_progress');

  it('goes on from a won run: next ante, in its shop, with everything it had', () => {
    expect(won.status).toBe('won');
    const on = act(won, { type: 'continueEndless' });
    expect(on).toMatchObject({
      status: 'in_progress',
      endless: true,
      phase: 'shop',
      ante: 9,
      blind: 'small',
      money: won.money,
    });
  });

  it('is refused in any other moment', () => {
    const { state } = createRun('ENDLESS', EASY);
    const code = (s: RunState) => {
      const result = runReducer(s, { type: 'continueEndless' });
      return result.ok ? null : result.error.code;
    };
    expect(code(state)).toBe('INVALID_PHASE');
    expect(code(act(state, { type: 'abandon' }))).toBe('RUN_OVER');
    expect(code(act(won, { type: 'continueEndless' }))).toBe('INVALID_PHASE');
  });

  it('is not won again, and every 8th ante has a final boss', () => {
    const log: RunAction[] = [];
    const start = act(won, { type: 'continueEndless' });
    // Targets of 1 grow slowly enough for single cards to get past ante 9.
    const tenth = playUntil(start, (s) => s.ante === 10, log);
    expect(tenth.status).toBe('in_progress');
    const sixteenth = act(
      { ...won, endless: undefined, ante: 15, config: { ...won.config, antes: 8 } },
      { type: 'continueEndless' },
    );
    expect(sixteenth.ante).toBe(16);
    expect(['sovereign', 'miser']).toContain(sixteenth.bossId);
  });

  it('targets grow, and faster every ante', () => {
    const target = (ante: number) =>
      blindTarget({ config: DEFAULT_RUN_CONFIG, ante, bossId: '' }, 'small');
    expect(target(8)).toBe(92000);
    for (let ante = 9; ante < 40; ante++) {
      expect(target(ante) / target(ante - 1)).toBeGreaterThan(1.6);
      expect(Number.isFinite(target(ante))).toBe(true);
    }
    expect(target(20) / target(19)).toBeGreaterThan(target(10) / target(9));
  });

  it('replays from its log like any run', () => {
    const actions: RunAction[] = [];
    let state = playUntil(createRun('LOG', EASY).state, (s) => s.status === 'won', actions);
    actions.push({ type: 'continueEndless' });
    state = act(state, { type: 'continueEndless' });
    state = playUntil(state, (s) => s.ante === 10, actions);
    expect(replayRun({ seed: 'LOG', config: EASY, actions }).state).toEqual(state);
  });
});
