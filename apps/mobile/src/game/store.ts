import {
  createRun,
  DEFAULT_RUN_CONFIG,
  findConsumable,
  maxCardsPlayable,
  runReducer,
  type RunAction,
  type RunConfig,
  type RunErrorCode,
  type RunEvent,
  type RunState,
} from '@naipes/engine';
import { create } from 'zustand';
import { useDaily } from '@/daily/daily';
import { useProgress } from '@/progress/store';
import { clearRun, loadRun, saveRun } from './persistence';
import { buildPlayback, type Playback } from './playback';
import { randomSeed } from './seed';

export interface RoundSummary {
  readonly blindReward: number;
  readonly handsLeft: number;
  readonly handsLeftBonus: number;
  readonly interest: number;
  readonly jokerMoney: number;
  readonly total: number;
  /** Ids of the studies given by the seals of the cards kept in hand. */
  readonly studies: readonly string[];
  /** The blind that was just beaten (the run already points at the next one). */
  readonly ante: number;
  readonly blind: RunState['blind'];
  readonly roundScore: number;
  readonly target: number;
  readonly record?: Playback['record'];
  readonly handScore?: number;
}

export interface GameStore {
  run: RunState | null;
  selected: string[];
  /** Hand being scored. The engine already resolved it: `pendingRun` is applied when the playback ends. */
  playback: Playback | null;
  pendingRun: RunState | null;
  pendingEvents: readonly RunEvent[];
  roundSummary: RoundSummary | null;
  /** Result of reading the saved run at startup. */
  saveStatus: 'unknown' | 'none' | 'ok' | 'corrupt';
  /** Increments on every discard/deal so the hand can animate new cards. */
  dealCount: number;
  /** Sort chosen by the player; re-applied (through the engine) every time new cards are drawn. */
  sortMode: 'rank' | 'suit' | null;
  /** Consumable waiting for the player to pick its cards. Never saved to disk. */
  targeting: { instanceId: string } | null;

  hydrate(): void;
  startRun(seed?: string, config?: RunConfig): void;
  /** 'limit' when the selection already has the most cards allowed (the consumable's max while targeting). */
  toggleCard(cardId: string): 'ok' | 'limit';
  play(): void;
  finishPlayback(): void;
  discard(): void;
  sortHand(by: 'rank' | 'suit'): void;
  buy(offerIndex: number): RunErrorCode | null;
  sellJoker(instanceId: string): void;
  /** Enters card-picking mode; only in a blind, with no scoring running, for consumables that take cards. */
  beginTargeting(instanceId: string): void;
  cancelTargeting(): void;
  /** Uses the consumable (on the selected cards while targeting). Keeps the mode and selection on error. */
  applyConsumable(instanceId: string): RunErrorCode | null;
  sellConsumable(instanceId: string): void;
  /** Takes one option of the open pack. Returns the engine's error code (the pack stays open). */
  pickFromPack(itemIndex: number): RunErrorCode | null;
  skipPack(): void;
  reroll(): RunErrorCode | null;
  leaveShop(): void;
  startBlind(): void;
  /** Gives up the blind on offer. Returns the tag won, if any. */
  skipBlind(): string | null;
  moveJoker(from: number, to: number): void;
  openMidnightPass(): void;
  resolveBossCopy(cardId?: string): void;
  /** Goes on with a won run, into its next shop. */
  continueEndless(): void;
  abandon(): void;
  dismissRoundSummary(): void;
  exitRun(): void;
}

function summarize(
  events: readonly RunEvent[],
  handsLeft: number,
  beaten: Pick<RunState, 'ante' | 'blind' | 'target'>,
  playback: Playback | null,
): RoundSummary | null {
  const won = events.find((e) => e.type === 'roundWon');
  if (!won || won.type !== 'roundWon') return null;
  const jokerMoney = events.reduce(
    (sum, e) =>
      sum + (e.type === 'jokerTriggered' && e.hook === 'onRoundEnd' ? (e.effect.money ?? 0) : 0),
    0,
  );
  return {
    blindReward: won.blindReward,
    handsLeft,
    handsLeftBonus: won.handsLeftBonus,
    interest: won.interest,
    jokerMoney,
    total: won.blindReward + won.handsLeftBonus + won.interest + jokerMoney,
    studies: events.flatMap((e) =>
      e.type === 'sealTriggered' && e.consumableId ? [e.consumableId] : [],
    ),
    ante: beaten.ante,
    blind: beaten.blind,
    target: beaten.target,
    roundScore: events.reduce((score, e) => (e.type === 'handScored' ? e.roundScore : score), 0),
    ...(playback?.record ? { record: playback.record, handScore: playback.score } : {}),
  };
}

/**
 * Zustand wraps the engine reducer (ADR 0002): components dispatch intents and render state.
 * No game rule lives here or in the UI; invalid intents are rejected by the engine.
 */
export const useGame = create<GameStore>((set, get) => {
  /** Applies an action; on success saves the run and returns the events. */
  const dispatch = (
    action: RunAction,
  ): { ok: true; events: readonly RunEvent[] } | { ok: false; code: RunErrorCode } => {
    const run = get().run;
    if (!run) return { ok: false, code: 'RUN_OVER' };
    const result = runReducer(run, action);
    if (!result.ok) return { ok: false, code: result.error.code };
    useProgress.getState().record(run, result.state, result.events);
    useDaily.getState().record(result.state);
    saveRun(result.state);
    set({ run: result.state });
    return { ok: true, events: result.events };
  };
  /** Keeps the player's chosen order after new cards arrive. */
  const resort = () => {
    const { sortMode, run } = get();
    if (sortMode && run?.phase === 'blind') dispatch({ type: 'sortHand', by: sortMode });
  };

  return {
    run: null,
    selected: [],
    playback: null,
    pendingRun: null,
    pendingEvents: [],
    roundSummary: null,
    saveStatus: 'unknown',
    dealCount: 0,
    sortMode: null,
    targeting: null,

    hydrate() {
      const loaded = loadRun();
      if (loaded.status === 'ok') set({ run: loaded.run, saveStatus: 'ok' });
      else set({ saveStatus: loaded.status });
    },

    startRun(seed, config = DEFAULT_RUN_CONFIG) {
      // While a hand is being counted, the run already moved on to its result.
      const left = get().pendingRun ?? get().run;
      if (left?.status === 'in_progress') {
        useProgress.getState().recordReplaced(left);
        useDaily.getState().recordReplaced(left);
      }
      const { state } = createRun(seed ?? randomSeed(), {
        ...config,
        ...(seed === undefined
          ? {
              unlockedJokers: useProgress.getState().progress.unlocked,
              earnsUnlocks: true,
            }
          : {}),
        historyId: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
      });
      saveRun(state);
      set({
        run: state,
        selected: [],
        targeting: null,
        playback: null,
        pendingRun: null,
        pendingEvents: [],
        roundSummary: null,
        saveStatus: 'ok',
        dealCount: get().dealCount + 1,
      });
    },

    openMidnightPass() {
      dispatch({ type: 'openMidnightPass' });
    },

    resolveBossCopy(cardId) {
      dispatch({ type: 'resolveBossCopy', ...(cardId ? { cardId } : {}) });
    },

    toggleCard(cardId) {
      const { selected, run, playback, targeting } = get();
      if (!run || playback) return 'ok';
      if (selected.includes(cardId)) {
        set({ selected: selected.filter((id) => id !== cardId) });
        return 'ok';
      }
      const targeted = targeting
        ? run.consumables.find((c) => c.instanceId === targeting.instanceId)
        : undefined;
      const limit =
        (targeted && findConsumable(targeted.consumableId)?.targets?.max) ??
        run.config.maxCardsPerAction;
      if (selected.length >= limit) return 'limit';
      set({ selected: [...selected, cardId] });
      return 'ok';
    },

    play() {
      const { run, selected, playback, targeting } = get();
      if (!run || playback || targeting || selected.length === 0) return;
      // A boss can cap the cards per play (not per discard): the button is off, this is a safety net.
      if (selected.length > maxCardsPlayable(run)) return;
      // Left-to-right play order follows the hand order, not the tapping order.
      const ordered = run.hand.filter((c) => selected.includes(c.id)).map((c) => c.id);
      const result = runReducer(run, { type: 'play', cardIds: ordered });
      if (!result.ok) return;
      const scored = result.events.find((e) => e.type === 'handScored');
      if (!scored || scored.type !== 'handScored') return;
      const previousRecord = Math.max(
        run.bestHandScore,
        useProgress.getState().progress.bestHand?.score ?? 0,
      );
      useProgress.getState().record(run, result.state, result.events);
      useDaily.getState().record(result.state);
      saveRun(result.state);
      set({
        playback: buildPlayback(scored, previousRecord),
        pendingRun: result.state,
        pendingEvents: result.events,
        selected: [],
      });
    },

    finishPlayback() {
      const { pendingRun, pendingEvents, run, playback } = get();
      if (!pendingRun || !run) return;
      set({
        run: pendingRun,
        playback: null,
        pendingRun: null,
        pendingEvents: [],
        roundSummary: summarize(pendingEvents, pendingRun.handsLeft, run, playback),
        dealCount: get().dealCount + 1,
      });
      resort();
    },

    discard() {
      const { run, selected, playback, targeting } = get();
      if (!run || playback || targeting || selected.length === 0) return;
      const result = dispatch({ type: 'discard', cardIds: selected });
      if (result.ok) set({ selected: [], dealCount: get().dealCount + 1 });
      resort();
    },

    sortHand(by) {
      set({ sortMode: by });
      dispatch({ type: 'sortHand', by });
    },

    buy(offerIndex) {
      const result = dispatch({ type: 'buy', offerIndex });
      return result.ok ? null : result.code;
    },

    sellJoker(instanceId) {
      dispatch({ type: 'sellJoker', instanceId });
    },

    beginTargeting(instanceId) {
      const { run, playback } = get();
      if (!run || playback || run.phase !== 'blind') return;
      const instance = run.consumables.find((c) => c.instanceId === instanceId);
      if (!instance || !findConsumable(instance.consumableId)?.targets) return;
      set({ targeting: { instanceId }, selected: [] });
    },

    cancelTargeting() {
      set({ targeting: null, selected: [] });
    },

    applyConsumable(instanceId) {
      const { run, selected, targeting, playback } = get();
      if (!run) return 'RUN_OVER';
      // The hand on screen is still being counted: the run already holds its result.
      if (playback) return 'INVALID_PHASE';
      const cardIds =
        targeting?.instanceId === instanceId
          ? run.hand.filter((c) => selected.includes(c.id)).map((c) => c.id)
          : undefined;
      const result = dispatch({ type: 'applyConsumable', instanceId, cardIds });
      if (!result.ok) return result.code;
      set({ selected: [], targeting: null, dealCount: get().dealCount + 1 });
      resort();
      return null;
    },

    sellConsumable(instanceId) {
      if (get().playback) return;
      if (!dispatch({ type: 'sellConsumable', instanceId }).ok) return;
      if (get().targeting?.instanceId === instanceId) set({ targeting: null, selected: [] });
    },

    pickFromPack(itemIndex) {
      const result = dispatch({ type: 'pickFromPack', itemIndex });
      return result.ok ? null : result.code;
    },

    skipPack() {
      dispatch({ type: 'skipPack' });
    },

    reroll() {
      const result = dispatch({ type: 'reroll' });
      return result.ok ? null : result.code;
    },

    leaveShop() {
      dispatch({ type: 'leaveShop' });
    },

    startBlind() {
      if (dispatch({ type: 'startBlind' }).ok) set({ dealCount: get().dealCount + 1 });
      resort();
    },

    skipBlind() {
      const result = dispatch({ type: 'skipBlind' });
      const skipped = result.ok ? result.events.find((e) => e.type === 'blindSkipped') : undefined;
      return skipped?.type === 'blindSkipped' ? skipped.tagId : null;
    },

    moveJoker(from, to) {
      if (from !== to) dispatch({ type: 'moveJoker', from, to });
    },

    continueEndless() {
      // The summary of the last boss is gone with the "run won" screen.
      if (dispatch({ type: 'continueEndless' }).ok) set({ roundSummary: null, saveStatus: 'ok' });
    },

    abandon() {
      dispatch({ type: 'abandon' });
      set({ selected: [], targeting: null });
    },

    dismissRoundSummary() {
      set({ roundSummary: null });
    },

    exitRun() {
      clearRun();
      set({
        run: null,
        selected: [],
        targeting: null,
        playback: null,
        pendingRun: null,
        roundSummary: null,
        saveStatus: 'none',
      });
    },
  };
});
