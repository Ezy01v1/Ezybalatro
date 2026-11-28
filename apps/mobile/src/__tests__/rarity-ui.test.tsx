import {
  DEFAULT_RUN_CONFIG,
  type JokerInstance,
  type RunConfig,
  type RunState,
} from '@naipes/engine';
import { render, screen, within } from '@testing-library/react-native';
import { JokerDetailSheet } from '@/components/roguelike/JokerDetailSheet';
import { ShopScreen } from '@/components/roguelike/ShopScreen';
import { useGame } from '@/game/store';
import { es, RARITY_TEXTS } from '@/i18n/es';

const EASY: RunConfig = {
  ...DEFAULT_RUN_CONFIG,
  anteTargets: [1, 1, 1, 1, 1, 1, 1, 1],
  startingMoney: 50,
  editionOneIn: 0,
};

const instance = (jokerId: string): JokerInstance => ({ instanceId: 'j1', jokerId, state: {} });

function ConnectedShop() {
  const run = useGame((s) => s.run);
  return run ? <ShopScreen run={run} /> : null;
}

function reachShop(shop: RunState['shop']) {
  useGame.getState().startRun('RARITY', EASY);
  useGame.getState().toggleCard(useGame.getState().run!.hand[0]!.id);
  useGame.getState().play();
  useGame.getState().finishPlayback();
  useGame.getState().dismissRoundSummary();
  const run = useGame.getState().run!;
  useGame.setState({ run: { ...run, shop: [...shop, ...run.shop.slice(shop.length)] } });
}

beforeEach(() => {
  jest.useFakeTimers();
  useGame.getState().exitRun();
});
afterEach(() => jest.useRealTimers());

describe('rarity labels in the shop', () => {
  it('marks a legendary and an uncommon offer, but not a common one', async () => {
    reachShop([
      { kind: 'joker', jokerId: 'star_dealer', price: 14, sold: false },
      { kind: 'joker', jokerId: 'ember', price: 4, sold: false },
    ]);
    await render(<ConnectedShop />);
    expect(within(screen.getByTestId('offer-0')).getByTestId('offer-rarity-0')).toHaveTextContent(
      RARITY_TEXTS.legendary!.short,
    );
    expect(screen.queryByTestId('offer-rarity-1')).toBeNull();
  });
});

describe('rarity in the joker detail', () => {
  it('says the rarity of a legendary joker', async () => {
    await render(<JokerDetailSheet joker={instance('star_dealer')} onClose={() => {}} />);
    expect(screen.getByTestId('joker-detail-rarity')).toHaveTextContent(
      es.rarity.detail(RARITY_TEXTS.legendary!.name),
    );
  });

  it('also says it for a common joker', async () => {
    await render(<JokerDetailSheet joker={instance('ember')} onClose={() => {}} />);
    expect(screen.getByTestId('joker-detail-rarity')).toHaveTextContent(
      es.rarity.detail(RARITY_TEXTS.common!.name),
    );
  });
});
