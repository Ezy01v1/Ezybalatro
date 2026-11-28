import { DEFAULT_RUN_CONFIG, type RunConfig } from '@naipes/engine';
import { render, screen } from '@testing-library/react-native';
import { ActionBar } from '@/components/roguelike/GameHud';
import { useGame } from '@/game/store';
import { es } from '@/i18n/es';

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
  it('under La Mordaza you can still select 5 cards (to discard) but not play more than 3', () => {
    useGame.getState().startRun('BOSS-CAP', EASY);
    useGame.setState({ run: { ...useGame.getState().run!, blind: 'boss', bossId: 'gag' } });
    expect(tap(5)).toEqual(['ok', 'ok', 'ok', 'ok', 'ok']);
    const before = useGame.getState().run!.handsLeft;
    useGame.getState().play();
    expect(useGame.getState().playback).toBeNull();
    expect(useGame.getState().run!.handsLeft).toBe(before);
    // Down to 3 cards the same tap on Play goes through.
    const hand = useGame.getState().run!.hand;
    useGame.getState().toggleCard(hand[3]!.id);
    useGame.getState().toggleCard(hand[4]!.id);
    useGame.getState().play();
    expect(useGame.getState().playback).not.toBeNull();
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

describe('the action bar with a card cap', () => {
  const bar = (selectedCount: number, maxPlay: number) =>
    render(
      <ActionBar
        handsLeft={3}
        discardsLeft={2}
        selectedCount={selectedCount}
        maxPlay={maxPlay}
        busy={false}
        onPlay={() => {}}
        onDiscard={() => {}}
      />,
    );

  it('disables Jugar above the cap, says why, and keeps Descartar available', async () => {
    await bar(4, 3);
    expect(screen.getByTestId('play-button').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(screen.getByTestId('discard-button').props.accessibilityState).toMatchObject({
      disabled: false,
    });
    expect(screen.getByText(es.game.playLimit(3))).toBeTruthy();
  });

  it('plays normally at the cap and shows no hint', async () => {
    await bar(3, 3);
    expect(screen.getByTestId('play-button').props.accessibilityState).toMatchObject({
      disabled: false,
    });
    expect(screen.queryByText(es.game.playLimit(3))).toBeNull();
  });
});
