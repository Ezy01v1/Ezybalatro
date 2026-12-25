import { describe, expect, it } from 'vitest';
import { CONSUMABLES, DEFAULT_CONTENT, SEALS } from './content';
import { createRun, DEFAULT_RUN_CONFIG, runReducer, type RunAction, type RunState } from './run';
import type { RunCard, RunContent } from './types';

const EASY = { ...DEFAULT_RUN_CONFIG, anteTargets: Array(8).fill(1) };

function act(state: RunState, action: RunAction, content?: RunContent) {
  const result = runReducer(state, action, content);
  if (!result.ok) throw new Error(result.error.code);
  return result;
}
/** A blind just dealt, with a seal on the hand card at `index`. */
function sealed(seal: string, index = 0, config = DEFAULT_RUN_CONFIG): RunState {
  const { state } = createRun('SEALS', config);
  return {
    ...state,
    hand: state.hand.map((c, i): RunCard => (i === index ? { ...c, seal } : c)),
  };
}
const play = (state: RunState, ...at: number[]) =>
  act(state, { type: 'play', cardIds: at.map((i) => state.hand[i]!.id) });

describe('putting a seal', () => {
  it('there is one consumable per seal, for exactly one card', () => {
    const stamps = CONSUMABLES.filter((c) => c.ops.some((op) => op.op === 'sealCards'));
    expect(stamps.map((c) => c.ops)).toEqual(
      SEALS.map(({ id }) => [{ op: 'sealCards', seal: id }]),
    );
    for (const stamp of stamps) expect(stamp.targets).toEqual({ min: 1, max: 1 });
  });

  it('stays on the card in the deck, next to its enhancement, and a new one replaces it', () => {
    let { state } = createRun('SEALS');
    const target = state.hand[0]!;
    const use = (consumableId: string) => {
      state = act(
        { ...state, consumables: [{ instanceId: 'c9', consumableId }] },
        { type: 'applyConsumable', instanceId: 'c9', cardIds: [target.id] },
      ).state;
      return state.deck.find((c) => c.id === target.id);
    };
    use('reinforce');
    expect(use('stamp_gold')).toMatchObject({ enhancement: 'reinforced', seal: 'gold' });
    expect(use('stamp_echo')).toMatchObject({ enhancement: 'reinforced', seal: 'echo' });
    use('twin');
    expect(state.deck.filter((c) => c.seal === 'echo')).toHaveLength(2);
  });

  it('refuses a seal the content does not have', () => {
    const content = { ...DEFAULT_CONTENT, seals: [] };
    const { state } = createRun('SEALS', DEFAULT_RUN_CONFIG, content);
    const result = runReducer(
      { ...state, consumables: [{ instanceId: 'c9', consumableId: 'stamp_gold' }] },
      { type: 'applyConsumable', instanceId: 'c9', cardIds: [state.hand[0]!.id] },
      content,
    );
    expect(result).toMatchObject({ ok: false, error: { code: 'INVALID_CONSUMABLE' } });
  });
});

describe('what each seal does', () => {
  const plain = createRun('SEALS').state;

  it('gold: $3 when it scores, nothing when it stays in hand', () => {
    expect(play(sealed('gold'), 0).state.money).toBe(plain.money + 3);
    expect(play(sealed('gold', 1), 0).state.money).toBe(plain.money);
  });

  it('echo: the card is played once more', () => {
    const { events } = play(sealed('echo'), 0);
    const scored = events.find((e) => e.type === 'handScored')!;
    if (scored.type !== 'handScored') throw new Error();
    const passes = scored.steps.filter((s) => s.source.kind === 'card');
    expect(passes.map((s) => 'repeat' in s.source && s.source.repeat)).toEqual([false, 1]);
  });

  it('swap: $2 when it is discarded', () => {
    const state = sealed('swap');
    const { id } = state.hand[0]!;
    const { state: after, events } = act(state, { type: 'discard', cardIds: [id] });
    expect(after.money).toBe(plain.money + 2);
    expect(events).toContainEqual({ type: 'sealTriggered', cardId: id, seal: 'swap', money: 2 });
    expect(play(state, 0).state.money).toBe(plain.money);
  });

  it('study: in hand when the blind is won, gives the study of the winning hand', () => {
    const { state, events } = play(sealed('study', 1, EASY), 0);
    expect(state.phase).toBe('shop');
    expect(state.consumables).toEqual([{ instanceId: 'c1', consumableId: 'study_high_card' }]);
    expect(events.filter((e) => e.type === 'sealTriggered')).toHaveLength(1);
  });

  it('study: nothing if the card was played, the blind goes on or there is no room', () => {
    expect(play(sealed('study', 0, EASY), 0).state.consumables).toEqual([]);
    expect(play(sealed('study', 1), 0).state.consumables).toEqual([]);
    const full = Array.from({ length: EASY.consumableSlots }, (_, i) => ({
      instanceId: `f${i}`,
      consumableId: 'twin',
    }));
    const state = { ...sealed('study', 1, EASY), consumables: full };
    expect(play(state, 0).state.consumables).toEqual(full);
  });

  it('a boss that debuffs the card turns its seal off', () => {
    const boss = DEFAULT_CONTENT.bosses.find((b) => b.debuffSuit)!;
    const suit = boss.debuffSuit!;
    const onBoss = (seal: string): RunState => {
      const state = sealed(seal);
      return {
        ...state,
        blind: 'boss',
        bossId: boss.id,
        hand: state.hand.map((c, i) => (i === 0 ? { ...c, suit } : c)),
      };
    };
    expect(play(onBoss('gold'), 0).state.money).toBe(plain.money);
    const swap = onBoss('swap');
    expect(act(swap, { type: 'discard', cardIds: [swap.hand[0]!.id] }).state.money).toBe(
      plain.money,
    );
  });
});
