import { describe, expect, it } from 'vitest';
import { parseCards } from '../cards';
import {
  createRun,
  runReducer,
  shopOfferPrice,
  upgradeRun,
  type RunAction,
  type RunState,
} from './run';

function act(state: RunState, action: RunAction) {
  const result = runReducer(state, action);
  if (!result.ok) throw new Error(result.error.code);
  return result;
}

function withJokers(...ids: string[]): RunState {
  return {
    ...createRun('expansion-jokers').state,
    target: 100_000,
    hand: parseCards('Ks Kd 9c 9d 5s 4h 3c Ad'),
    // Keep replacement cards distinct from the fixture hand.
    drawPile: parseCards('As Qs Js Ts 8s 7s 6s 5h 4d 3s 2h'),
    jokers: ids.map((jokerId, index) => ({ instanceId: `j${index + 1}`, jokerId, state: {} })),
  };
}

function play(state: RunState, ...cardIds: string[]) {
  return act(state, { type: 'play', cardIds });
}

function scored(result: ReturnType<typeof play>) {
  return result.events.find((event) => event.type === 'handScored')!;
}

describe('expansion jokers', () => {
  it('La Reserva counts only enhanced cards left in hand', () => {
    const base = withJokers();
    const hand = base.hand.map((card) => {
      if (card.id === 'Ks' || card.id === 'Kd') return { ...card, enhancement: 'reinforced' };
      return card.id === '9c' ? { ...card, seal: 'echo' } : card;
    });
    const plain = scored(play({ ...base, hand }, 'Ks'));
    const bonus = scored(play({ ...withJokers('the_reserve'), hand }, 'Ks'));
    expect(bonus.chips).toBe(plain.chips + 15);
  });

  it('Caja Chica pays once when the blind is won with a discard left', () => {
    const run = { ...withJokers('petty_cash'), target: 1 };
    const win = play({ ...run, discardsLeft: 1 }, 'Ks');
    expect(win.events).toContainEqual({
      type: 'jokerTriggered',
      instanceId: 'j1',
      hook: 'onRoundEnd',
      effect: { money: 2 },
    });
    expect(play({ ...run, discardsLeft: 0 }, 'Ks').events).not.toContainEqual(
      expect.objectContaining({ type: 'jokerTriggered', hook: 'onRoundEnd' }),
    );
  });

  it('Lacre Fresco adds mult on both passes of a scoring Eco seal', () => {
    const base = withJokers();
    const hand = base.hand.map((card) =>
      card.id === 'Ks' || card.id === '9c' ? { ...card, seal: 'echo' } : card,
    );
    const plain = scored(play({ ...base, hand }, 'Ks', 'Kd'));
    const bonus = scored(play({ ...withJokers('fresh_wax'), hand }, 'Ks', 'Kd'));
    expect(bonus.mult).toBe(plain.mult + 6);
  });

  it('Contrapunto pays for a change of hand type within a blind, including after saving', () => {
    const first = play(withJokers('counterpoint'), 'Ks');
    expect(scored(first).mult).toBe(1);
    const saved = upgradeRun(JSON.parse(JSON.stringify(first.state)) as RunState);
    const pair = play(saved, '9c', '9d');
    expect(scored(pair).mult).toBe(14);
    const anotherPair = play(pair.state, 'As', 'Ad');
    expect(scored(anotherPair).mult).toBe(2);
    const won = play({ ...anotherPair.state, target: 1 }, 'Kd').state;
    const choice = act(won, { type: 'leaveShop' }).state;
    const next = act(choice, { type: 'startBlind' }).state;
    expect(next.previousHand).toBeUndefined();
    expect(scored(play(next, next.hand[0]!.id)).mult).toBe(1);
  });

  it('Cambio Exacto charges on a two-card discard, never stacks and is spent on the next hand', () => {
    const state = withJokers('exact_change');
    const discard = (run: RunState, ...cardIds: string[]) =>
      act(run, { type: 'discard', cardIds }).state;
    const one = discard(state, 'Ad');
    expect(one.jokers[0]!.state).toEqual({});
    const two = discard(one, '9c', '9d');
    const twoAgain = discard(two, '4h', '3c');
    const charged = play(twoAgain, 'Ks');
    expect(scored(charged).chips).toBe(55);
    expect(scored(play(charged.state, 'Kd')).chips).toBe(15);
    const copy = { instanceId: 'j2', jokerId: 'understudy', state: {} };
    expect(scored(play({ ...two, jokers: [...two.jokers, copy] }, 'Ks')).chips).toBe(95);
  });

  it('Puerta Trasera pays on the first hand after one or more skips, even without a tag', () => {
    const choice: RunState = {
      ...withJokers('back_door'),
      phase: 'blindSelect',
      blindTags: { small: null, big: null },
    };
    const firstSkip = act(choice, { type: 'skipBlind' }).state;
    const secondSkip = act(firstSkip, { type: 'skipBlind' }).state;
    const started = act(secondSkip, { type: 'startBlind' }).state;
    const blind = { ...started, bossId: '', target: 100_000 };
    const first = play(blind, blind.hand[0]!.id);
    expect(scored(first).mult).toBe(2);
    expect(scored(play(first.state, first.state.hand[0]!.id)).mult).toBe(1);
    expect(scored(play(withJokers('back_door'), 'Ks')).mult).toBe(1);
  });

  it('Subasta Privada only discounts the first paid pack and shares its price with the shop', () => {
    const shop: RunState = {
      ...withJokers('private_auction', 'private_auction'),
      phase: 'shop',
      money: 12,
      shop: [
        { kind: 'pack', packId: 'pack_card', price: 0, sold: false },
        { kind: 'pack', packId: 'pack_card', price: 5, sold: false },
        { kind: 'pack', packId: 'pack_consumable', price: 4, sold: false },
      ],
    };
    const buy = (state: RunState, offerIndex: number) =>
      act(state, { type: 'buy', offerIndex }).state;
    const closePack = (state: RunState) => act(state, { type: 'skipPack' }).state;
    const free = closePack(buy(shop, 0));
    expect(free.money).toBe(12);
    expect(shopOfferPrice(free, free.shop[1]!)).toBe(3);
    const bought = closePack(buy(free, 1));
    expect(bought.money).toBe(9);
    expect(shopOfferPrice(bought, bought.shop[2]!)).toBe(4);
    expect(buy(bought, 2).money).toBe(5);
    const next = act(act(bought, { type: 'leaveShop' }).state, { type: 'startBlind' }).state;
    const nextShop = play({ ...next, target: 1 }, next.hand[0]!.id).state;
    const pack = nextShop.shop.find((offer) => offer.kind === 'pack')!;
    expect(shopOfferPrice(nextShop, pack)).toBe(pack.price - 2);
  });

  it('Tiempo Prestado extends a lost last hand only once per run and never spends on a win', () => {
    const base = { ...withJokers('borrowed_time'), handsLeft: 1 };
    const won = play({ ...base, target: 1 }, 'Ks');
    expect(won.state.lastChanceUsed).toBeUndefined();
    const first = play(base, 'Ks');
    expect(first.state).toMatchObject({ phase: 'blind', handsLeft: 1, lastChanceUsed: true });
    expect(first.events).toContainEqual({ type: 'lastChanceGranted', instanceId: 'j1' });
    const saved = upgradeRun(JSON.parse(JSON.stringify(first.state)) as RunState);
    const replaced = { ...saved, jokers: [{ ...base.jokers[0]!, instanceId: 'j2' }] };
    expect(play(replaced, 'Kd').state.status).toBe('lost');
    const noCards = play({ ...base, hand: [base.hand[0]!], drawPile: [] }, 'Ks');
    expect(noCards.state.status).toBe('lost');
    expect(noCards.state.lastChanceUsed).toBeUndefined();
  });
});
