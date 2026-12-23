import { DEFAULT_CONTENT, DEFAULT_RUN_CONFIG, type RunConfig } from '@naipes/engine';
import { fireEvent, render, screen } from '@testing-library/react-native';
import RunRoute from '@/app/run';
import { useGame } from '@/game/store';
import { BOSS_TEXTS, es, HAND_NAMES, TAG_TEXTS } from '@/i18n/es';

jest.mock('expo-router', () => ({ Redirect: () => null, router: { replace: jest.fn() } }));

/** Any single card beats every blind. */
const EASY: RunConfig = {
  ...DEFAULT_RUN_CONFIG,
  anteTargets: [1, 1, 1, 1, 1, 1, 1, 1],
  startingMoney: 50,
};
const store = () => useGame.getState();

/** Beats the current blind and stops in its shop. */
function winBlind() {
  store().toggleCard(store().run!.hand[0]!.id);
  store().play();
  store().finishPlayback();
  store().dismissRoundSummary();
}
/** Choosing the big blind of ante 1, with `tag` as the prize for skipping it. */
function reachChoice(tag: string) {
  store().startRun('BLIND-SELECT', EASY);
  winBlind();
  store().leaveShop();
  const run = store().run!;
  useGame.setState({ run: { ...run, blindTags: { ...run.blindTags, big: tag } } });
}
const press = (testID: string) => fireEvent.press(screen.getByTestId(testID));

beforeEach(() => {
  jest.useFakeTimers();
  store().exitRun();
});
afterEach(() => jest.useRealTimers());

describe('blind selection', () => {
  it('every tag of the engine has its text', () => {
    for (const { id } of DEFAULT_CONTENT.tags) {
      expect(TAG_TEXTS[id]?.name).toBeTruthy();
      expect(TAG_TEXTS[id]?.description).toBeTruthy();
    }
  });

  it('shows after the shop and plays the blind on offer', async () => {
    reachChoice('advance');
    await render(<RunRoute />);
    expect(screen.getByText(es.game.blind.big)).toBeTruthy();
    expect(screen.getByText(BOSS_TEXTS[store().run!.bossId]!.name)).toBeTruthy();
    await press('start-blind-button');
    expect(store().run).toMatchObject({ phase: 'blind', blind: 'big' });
    expect(screen.getByTestId('play-button')).toBeTruthy();
  });

  it('skipping takes two taps, pays the tag and never offers to skip the boss', async () => {
    reachChoice('advance');
    const money = store().run!.money;
    await render(<RunRoute />);
    await press('skip-blind-button');
    expect(store().run!.blind).toBe('big');
    expect(screen.getByText(es.blindSelect.skipConfirm)).toBeTruthy();
    await press('skip-blind-button');
    expect(store().run).toMatchObject({ phase: 'blindSelect', blind: 'boss', money: money + 10 });
    expect(screen.getByText(es.blindSelect.tagWon(TAG_TEXTS.advance!.name))).toBeTruthy();
    expect(screen.queryByTestId('skip-blind-button')).toBeNull();
  });

  it('says which hand would level up', async () => {
    reachChoice('masterclass');
    const run = store().run!;
    useGame.setState({ run: { ...run, handPlays: { ...run.handPlays, flush: 9 } } });
    await render(<RunRoute />);
    expect(screen.getByText(new RegExp(`Ahora es: ${HAND_NAMES.flush}`))).toBeTruthy();
  });

  it('a pending tag is listed until its shop, where the rerolls are free', async () => {
    reachChoice('open_display');
    store().skipBlind();
    const view = await render(<RunRoute />);
    expect(screen.getByTestId('tag-open_display')).toBeTruthy();
    await view.unmount();
    store().startBlind();
    winBlind();
    await render(<RunRoute />);
    expect(screen.queryByTestId('tags-pending')).toBeNull();
    const money = store().run!.money;
    expect(screen.getByText(es.shop.freeRerolls(3))).toBeTruthy();
    await press('reroll-button');
    expect(store().run!.money).toBe(money);
    expect(screen.getByText(es.shop.freeRerolls(2))).toBeTruthy();
  });

  it('a free pack is offered as free', async () => {
    reachChoice('cast_envelope');
    store().skipBlind();
    store().startBlind();
    winBlind();
    await render(<RunRoute />);
    expect(screen.getByText(es.shop.free)).toBeTruthy();
  });

  it('survives closing the app', () => {
    reachChoice('second_wind');
    store().skipBlind();
    useGame.setState({ run: null });
    store().hydrate();
    expect(store().run).toMatchObject({ phase: 'blindSelect', tags: ['second_wind'] });
  });
});
