import { DEFAULT_RUN_CONFIG, type RunConfig } from '@naipes/engine';
import { useGame } from '@/game/store';

const EASY: RunConfig = {
  ...DEFAULT_RUN_CONFIG,
  anteTargets: [1, 1, 1, 1, 1, 1, 1, 1],
  editionOneIn: 0,
};

beforeEach(() => useGame.getState().exitRun());

/** Taps cards of the hand in order; returns what each tap answered. */
function tap(count: number): string[] {
  const hand = useGame.getState().run!.hand;
  return hand.slice(0, count).map((c) => useGame.getState().toggleCard(c.id));
}

describe('the boss card cap in the hand', () => {
  it('stops a 4th card under La Mordaza and keeps 3 selected', () => {
    useGame.getState().startRun('BOSS-CAP', EASY);
    useGame.setState({ run: { ...useGame.getState().run!, blind: 'boss', bossId: 'gag' } });
    expect(tap(4)).toEqual(['ok', 'ok', 'ok', 'limit']);
    expect(useGame.getState().selected).toHaveLength(3);
  });

  it('lets you select 5 cards on a normal blind', () => {
    useGame.getState().startRun('BOSS-CAP', EASY);
    expect(tap(6)).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'limit']);
    expect(useGame.getState().selected).toHaveLength(5);
  });

  it('keeps using the consumable limit while a consumable is being aimed', () => {
    useGame.getState().startRun('BOSS-CAP', EASY);
    useGame.setState({
      run: {
        ...useGame.getState().run!,
        blind: 'boss',
        bossId: 'gag',
        consumables: [{ instanceId: 'c1', consumableId: 'reinforce' }],
      },
    });
    useGame.getState().beginTargeting('c1');
    // reinforce asks for 1 to 2 cards: the consumable's own limit applies, not the boss cap (3).
    expect(tap(3)).toEqual(['ok', 'ok', 'limit']);
  });
});
