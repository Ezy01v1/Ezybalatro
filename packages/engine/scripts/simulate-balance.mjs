#!/usr/bin/env node
/**
 * Balance simulation for the roguelike.
 *
 * A greedy bot plays N runs with different seeds using the real engine (packages/engine/dist). It
 * uses everything a player can (phase 5f), with simple rules and no look-ahead:
 * - Blind: scores every legal play and makes the best one. When that pace cannot reach the target it
 *   discards what does not score. Card consumables go on the cards of its best play.
 * - Shop: values a joker by how much it raises the average score of its best plays on sample hands
 *   of its own deck (money jokers get a fixed value that fades with the antes). It buys the best one,
 *   replacing its weakest when full, then vouchers, studies of its main hand, packs and card
 *   consumables; with money to spare it rerolls. It keeps savings for interest.
 * - Blind selection: skips a blind only for the tags in SKIP_FOR, once it has some jokers.
 * It is a floor, not a player: it does not plan a build, count outs or read the next boss.
 *
 * Usage: node packages/engine/scripts/simulate-balance.mjs [--runs 300] [--seed-prefix sim] [--json]
 *   [--workers n]   threads (default: all cores but one)
 *   [--config '{"anteTargets":[...]}']   overrides of DEFAULT_RUN_CONFIG, to try numbers out
 *   [--no-skip]     never skips a blind
 *   [--deck id] [--difficulty id]   starting deck and difficulty (roguelike/modes.ts)
 *   [--catalog 60|65|75|85|90]     compare expansion batches using the same seeds
 * (run `pnpm build:packages` first, or use `pnpm sim:balance` from the root).
 */
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const require = createRequire(import.meta.url);
const engine = require('../dist/index.js');
const { createRun, runReducer, scoreHand, isCardDebuffed, DEFAULT_CONTENT } = engine;

const args = isMainThread ? process.argv.slice(2) : workerData.args;
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const RUNS = Number(arg('runs', 300));
const PREFIX = arg('seed-prefix', 'sim');
const JSON_OUT = args.includes('--json');
const SKIPS = !args.includes('--no-skip');
const CATALOG = Number(arg('--catalog', 90));
if (![60, 65, 75, 85, 90].includes(CATALOG)) throw new Error('Invalid --catalog size');
const pilot = ['playground', 'mixed_table', 'sealed_receipt', 'clearance', 'underground_press'];
const stages = { 60: [0, 0, 0], 65: [0, 0, 0], 75: [4, 4, 2], 85: [8, 9, 3], 90: [10, 11, 4] };
const remaining = DEFAULT_CONTENT.jokers.filter((j) => j.fairExpansion && !pilot.includes(j.id));
const batch = ['common', 'uncommon', 'rare'].flatMap((rarity, index) =>
  remaining
    .filter((j) => j.rarity === rarity)
    .slice(0, stages[CATALOG][index])
    .map((j) => j.id),
);
const included = new Set(CATALOG === 60 ? [] : [...pilot, ...batch]);
const CONTENT = {
  ...DEFAULT_CONTENT,
  jokers: DEFAULT_CONTENT.jokers.filter((j) => !j.fairExpansion || included.has(j.id)),
};
const CONFIG = {
  ...engine.buildRunConfig(arg('deck', 'classic'), arg('difficulty', 'normal')),
  ...(CATALOG > 60 ? { unlockedJokers: engine.LOCKED_JOKER_IDS } : {}),
  ...JSON.parse(arg('config', '{}')),
};

/** Every combination of 1..5 cards, as arrays of indices. */
function combinations(n, maxK) {
  const out = [];
  const pick = (start, acc) => {
    if (acc.length > 0) out.push(acc.slice());
    if (acc.length === maxK) return;
    for (let i = start; i < n; i++) {
      acc.push(i);
      pick(i + 1, acc);
      acc.pop();
    }
  };
  pick(0, []);
  return out;
}
const COMBOS = new Map();
const combosFor = (n, maxCards) => {
  const key = `${n}:${maxCards}`;
  if (!COMBOS.has(key)) COMBOS.set(key, combinations(n, Math.min(maxCards, n)));
  return COMBOS.get(key);
};

function bestPlay(state) {
  let best = null;
  // A boss can cap the cards per play (phase 5d): the bot never tries more.
  for (const combo of combosFor(state.hand.length, engine.maxCardsPlayable(state))) {
    const played = combo.map((i) => state.hand[i]);
    const held = state.hand.filter((_, i) => !combo.includes(i));
    const result = scoreHand(
      {
        played,
        held,
        jokers: state.jokers,
        handLevels: state.handLevels,
        handsPlayed: state.handsPlayed + 1,
        roundHandsPlayed: (state.roundHandsPlayed ?? 0) + 1,
        handsLeft: state.handsLeft - 1,
        previousHand: state.previousHand,
        firstAfterSkip: state.firstAfterSkip,
        discardsLeft: state.discardsLeft,
        money: state.money,
        ante: state.ante,
        blind: state.blind,
        deckSize: state.deck.length,
        isDebuffed: (card) => isCardDebuffed(state, card),
      },
      CONTENT,
    );
    if (!best || result.score > best.score) best = { ...result, played };
  }
  return best;
}

function act(state, action) {
  const result = runReducer(state, action, CONTENT);
  if (!result.ok) throw new Error(`Bot made an illegal move ${action.type}: ${result.error.code}`);
  return result.state;
}

const cardValue = (card) => card.rank + (card.enhancement ? 20 : 0);

/** The cards a consumable should go on, given the best play. Null: not worth using now. */
function targetsFor(state, def, best) {
  const op = def.ops[0];
  const { max } = def.targets;
  const scoring = [...best.scoringCards].sort((a, b) => cardValue(b) - cardValue(a));
  const scoringIds = new Set(scoring.map((c) => c.id));
  const rest = state.hand
    .filter((c) => !scoringIds.has(c.id))
    .sort((a, b) => cardValue(a) - cardValue(b));
  let cards;
  switch (op.op) {
    case 'enhanceCards': {
      const held = op.enhancement === 'heavy' || op.enhancement === 'anchor';
      cards = (held ? [...rest].reverse() : scoring).filter((c) => !c.enhancement);
      break;
    }
    case 'sealCards': {
      const kept = op.seal === 'study' ? [...rest].reverse() : op.seal === 'swap' ? rest : scoring;
      cards = kept.filter((c) => !c.seal);
      break;
    }
    case 'changeSuit': {
      // Only when it completes a flush.
      const same = state.hand.filter((c) => c.suit === op.suit).length;
      if (same < 5 - max || same >= 5) return null;
      cards = state.hand
        .filter((c) => c.suit !== op.suit)
        .sort((a, b) => b.rank - a.rank)
        .slice(0, 5 - same);
      break;
    }
    case 'shiftRank':
      cards = rest.filter((c) => c.rank < 14 && state.hand.some((o) => o.rank === c.rank + 1));
      break;
    case 'destroyCards':
      if (state.deck.length - max < state.config.minDeckSize) return null;
      cards = rest;
      break;
    case 'duplicateCard':
      cards = scoring;
      break;
    default:
      return null;
  }
  cards = cards.slice(0, max);
  return cards.length >= def.targets.min ? cards.map((c) => c.id) : null;
}

/** Uses one consumable of the inventory if it helps now. Returns the new state, or null. */
function useConsumable(state, best, stats) {
  for (const { instanceId, consumableId } of state.consumables) {
    const def = engine.findConsumable(consumableId);
    const cardIds = def.targets === null ? [] : targetsFor(state, def, best);
    if (!cardIds) continue;
    const result = runReducer(state, { type: 'applyConsumable', instanceId, cardIds }, CONTENT);
    if (!result.ok) continue;
    stats.consumables++;
    return result.state;
  }
  return null;
}

function playBlind(state, stats) {
  const best = bestPlay(state);
  const improved = useConsumable(state, best, stats);
  if (improved) return improved;
  const needed = state.target - state.roundScore;
  const canDiscard = state.discardsLeft > 0 && state.handsLeft > 1;
  if (best.score * state.handsLeft < needed && canDiscard) {
    const scoring = new Set(best.scoringCards.map((c) => c.id));
    const junk = state.hand
      .filter((c) => !scoring.has(c.id))
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 5);
    if (junk.length > 0) return act(state, { type: 'discard', cardIds: junk.map((c) => c.id) });
  }
  stats.plays++;
  stats.handTypes[best.handType] = (stats.handTypes[best.handType] ?? 0) + 1;
  stats.blindBest = Math.max(stats.blindBest, best.score);
  for (const joker of state.jokers) {
    const row = (stats.jokers[joker.jokerId] ??= { hands: 0, score: 0 });
    row.hands++;
    row.score += best.score;
  }
  const result = runReducer(
    state,
    { type: 'play', cardIds: best.played.map((c) => c.id) },
    CONTENT,
  );
  if (!result.ok) throw new Error(`Bot made an illegal move play: ${result.error.code}`);
  for (const event of result.events) {
    if (event.type !== 'handScored') continue;
    for (const step of event.steps) {
      const { source } = step;
      if (source.kind === 'card' && source.repeat !== undefined) stats.repeats++;
      if (source.kind === 'joker' && source.hook === 'edition') stats.editionSteps++;
      if (
        /^(spark|loaded_die|lucky_coin)$/.test(source.jokerId ?? '') ||
        source.enhancement === 'coin'
      )
        stats.luckSteps++;
    }
  }
  return result.state;
}

/** Money jokers do not raise a score: fixed value (share of the average hand), fading by ante. */
const ECONOMY = new Set(['piggy_bank', 'rough_diamond', 'tip_jar', 'lucky_coin', 'big_tip']);
/** Jokers that change the blind instead of the hand score. */
const BLIND_VALUE = {
  first_light: 0.08,
  extra_pocket: 0.3,
  boss_breather: 0.06,
  war_chest: 0.15,
  star_dealer: 0.8,
};

/** Best plays on sample hands of the deck: what the bot expects to play with its current jokers. */
function samplePlays(state, stats) {
  const rng = engine.createSeededRng(`${state.seed}:${state.ante}:${state.blind}`, 'bot');
  const plays = [];
  for (let i = 0; i < 5; i++) {
    const hand = engine.shuffle(rng, state.deck).slice(0, state.config.handSize);
    const sample = { ...state, hand, handsLeft: 3, phase: 'shop' };
    const best = bestPlay(sample);
    stats.sampled[best.handType] = (stats.sampled[best.handType] ?? 0) + 1;
    plays.push({ played: best.played, held: hand.filter((c) => !best.played.includes(c)) });
  }
  return plays;
}

/** Average score of the sample plays with these jokers (last hand and boss effects averaged in). */
function strength(state, plays, jokers) {
  let total = 0;
  for (const { played, held } of plays) {
    for (const handsLeft of [2, 0]) {
      const { score } = scoreHand(
        {
          played,
          held,
          jokers,
          handLevels: state.handLevels,
          handsPlayed: state.handsPlayed + 1,
          roundHandsPlayed: handsLeft === 0 ? 2 : 1,
          handsLeft,
          discardsLeft: 1,
          money: state.money,
          ante: state.ante,
          blind: handsLeft === 0 ? 'boss' : 'big',
          deckSize: state.deck.length,
        },
        CONTENT,
      );
      total += score * (handsLeft === 0 ? 1 : 2);
    }
  }
  const lasting = jokers.reduce((sum, j) => {
    const economy = ECONOMY.has(j.jokerId) ? 0.5 / state.ante : 0;
    // Growing jokers are worth more than what they show the day they are bought.
    const def = DEFAULT_CONTENT.jokers.find((x) => x.id === j.jokerId);
    const growth = def?.initialState ? 0.6 / state.ante : 0;
    return sum + economy + growth + (BLIND_VALUE[j.jokerId] ?? 0);
  }, 0);
  return (total / (plays.length * 3)) * (1 + lasting);
}

const asJoker = (jokerId, edition) => ({
  instanceId: 'candidate',
  jokerId,
  state: { ...DEFAULT_CONTENT.jokers.find((j) => j.id === jokerId)?.initialState },
  ...(edition ? { edition } : {}),
});

/** Gain of taking a joker (dropping the weakest when there is no room), as a share of the strength. */
function jokerPlan(state, plays, jokerId, edition) {
  const now = strength(state, plays, state.jokers);
  const candidate = asJoker(jokerId, edition);
  if (engine.jokerFits(state, edition))
    return { gain: strength(state, plays, [...state.jokers, candidate]) / now - 1, drop: null };
  let plan = { gain: 0, drop: null };
  for (const joker of state.jokers) {
    if (joker.edition === 'ample') continue;
    const others = state.jokers.filter((j) => j !== joker);
    const gain = strength(state, plays, [...others, candidate]) / now - 1;
    if (gain > plan.gain) plan = { gain, drop: joker };
  }
  return plan;
}

/** Savings the bot will not touch: they earn interest (more of it once the run is under way). */
const reserve = (state) =>
  state.ante <= 1 ? 0 : 5 * Math.min(state.ante, state.config.interestCap);

function buyJokers(state, plays, stats) {
  for (;;) {
    let best = null;
    state.shop.forEach((offer, index) => {
      if (offer.kind !== 'joker' || offer.sold) return;
      const plan = jokerPlan(state, plays, offer.jokerId, offer.edition);
      const refund = plan.drop ? engine.jokerSellValue(plan.drop) : 0;
      if (offer.price > state.money + refund) return;
      if (plan.gain < (plan.drop ? 0.12 : 0.04)) return;
      if (!best || plan.gain > best.gain) best = { ...plan, index };
    });
    if (!best) return state;
    if (best.drop) {
      state = act(state, { type: 'sellJoker', instanceId: best.drop.instanceId });
      stats.replaced++;
    }
    state = act(state, { type: 'buy', offerIndex: best.index });
  }
}

const VOUCHER_RANK = [
  'extra_hand',
  'joker_slot',
  'extra_discard',
  'interest_cap',
  'consumable_slot',
];
const GOOD_CARD_CONSUMABLES = new Set([
  'charge',
  'volatilize',
  'reinforce',
  'anchor_card',
  'gild',
  'weigh',
  'twin',
  'scrap',
  'stamp_gold',
  'stamp_echo',
]);

/** Takes the best option of the open pack, or skips it. */
function resolvePack(state, plays, favorite, stats) {
  while (state.openPack) {
    const options = state.openPack.items.flatMap((item, itemIndex) => {
      if (item.taken) return [];
      if (item.kind === 'joker')
        return [{ itemIndex, value: 1 + jokerPlan(state, plays, item.jokerId).gain }];
      if (item.kind === 'card') return [{ itemIndex, value: item.rank }];
      const value =
        item.consumableId === `study_${favorite}`
          ? 3
          : GOOD_CARD_CONSUMABLES.has(item.consumableId)
            ? 2
            : 0;
      return value > 0 ? [{ itemIndex, value }] : [];
    });
    options.sort((a, b) => b.value - a.value);
    const picked =
      options[0] &&
      runReducer(state, { type: 'pickFromPack', itemIndex: options[0].itemIndex }, CONTENT);
    state = picked?.ok ? picked.state : act(state, { type: 'skipPack' });
    stats.packs++;
  }
  return state;
}

/** Uses the studies at once: they need no cards and free their slot. */
function useStudies(state, stats) {
  for (const { instanceId, consumableId } of state.consumables) {
    if (engine.findConsumable(consumableId).targets !== null) continue;
    state = act(state, { type: 'applyConsumable', instanceId });
    stats.consumables++;
  }
  return state;
}

function shop(state, stats) {
  stats.shops++;
  const plays = samplePlays(state, stats);
  const favorite = Object.entries(stats.sampled).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (engine.jokerFits(state) && engine.midnightPassChoices(state, CONTENT).length > 0) {
    state = resolvePack(act(state, { type: 'openMidnightPass' }), plays, favorite, stats);
  }
  const canBuy = (offer, keep) =>
    !offer.sold && engine.shopOfferPrice(state, offer) <= Math.max(0, state.money - keep);
  const buyIndex = (index) => {
    state = act(state, { type: 'buy', offerIndex: index });
  };

  for (let round = 0; round < 6; round++) {
    state = buyJokers(state, plays, stats);
    // Vouchers last the whole run: worth part of the savings.
    const vouchers = state.shop
      .map((offer, index) => ({ offer, index }))
      .filter(({ offer }) => offer.kind === 'voucher' && canBuy(offer, reserve(state) / 2))
      .filter(({ offer }) => VOUCHER_RANK.includes(offer.voucherId));
    if (vouchers.length > 0 && state.jokers.length >= 2) {
      buyIndex(vouchers[0].index);
      stats.vouchers++;
    }
    for (let i = 0; i < state.shop.length; i++) {
      const offer = state.shop[i];
      const keep = reserve(state);
      if (offer.kind === 'pack' && canBuy(offer, keep)) {
        const { kind } = DEFAULT_CONTENT.packs.find((p) => p.id === offer.packId);
        if (kind === 'joker' && state.jokers.length >= engine.jokerSlotsFor(state)) continue;
        if (kind === 'consumable' && state.consumables.length >= state.config.consumableSlots)
          continue;
        buyIndex(i);
        state = useStudies(resolvePack(state, plays, favorite, stats), stats);
      }
      if (offer.kind !== 'consumable' || !canBuy(offer, keep)) continue;
      if (state.consumables.length >= state.config.consumableSlots) continue;
      const study = offer.consumableId === `study_${favorite}`;
      if (!study && !GOOD_CARD_CONSUMABLES.has(offer.consumableId)) continue;
      buyIndex(i);
      state = useStudies(state, stats);
    }
    const cost = engine.nextRerollCost(state);
    if (cost > 0 && state.money - cost < reserve(state) + 6) break;
    state = act(state, { type: 'reroll' });
    stats.rerolls++;
  }
  return act(state, { type: 'leaveShop' });
}

/** Tags the bot gives up a shop for, once it has a few jokers. */
const SKIP_FOR = new Set(['masterclass']);

function chooseBlind(state, stats) {
  const tag = state.blind === 'boss' ? null : state.blindTags[state.blind];
  if (SKIPS && tag && SKIP_FOR.has(tag) && state.jokers.length >= 4) {
    stats.skips++;
    return act(state, { type: 'skipBlind' });
  }
  return act(state, { type: 'startBlind' });
}

function simulate(seed) {
  let state = createRun(seed, CONFIG, CONTENT).state;
  const stats = {
    handTypes: {},
    sampled: {},
    shops: 0,
    rerolls: 0,
    replaced: 0,
    consumables: 0,
    skips: 0,
    plays: 0,
    blinds: [],
    blindBest: 0,
    vouchers: 0,
    packs: 0,
    repeats: 0,
    editionSteps: 0,
    luckSteps: 0,
    jokers: {},
  };
  let guard = 0;
  while (state.status === 'in_progress') {
    if (++guard > 2000) throw new Error(`Run ${seed} did not finish`);
    if (state.phase === 'shop') {
      state = shop(state, stats);
      continue;
    }
    if (state.phase === 'blindSelect') {
      state = chooseBlind(state, stats);
      continue;
    }
    const blind = {
      ante: state.ante,
      blind: state.blind,
      bossId: state.bossId,
      target: state.target,
    };
    state = playBlind(state, stats);
    if (state.bossCopyCards) {
      const [card] = [...state.bossCopyCards].sort((a, b) => cardValue(b) - cardValue(a));
      state = act(state, { type: 'resolveBossCopy', cardId: card.id });
    }
    const blindOver =
      state.phase !== 'blind' || state.status !== 'in_progress' || state.blind !== blind.blind;
    if (blindOver) {
      stats.blinds.push({ ...blind, bestHand: stats.blindBest, won: state.status !== 'lost' });
      stats.blindBest = 0;
    }
  }
  return {
    seed,
    status: state.status,
    ante: state.ante,
    blind: state.blind,
    bossId: state.bossId,
    jokers: state.jokers.length,
    stats,
  };
}

/** Runs are independent: thread `w` of `n` plays every n-th seed. The report does not depend on n. */
async function simulateAll() {
  const n = Math.max(
    1,
    Math.min(RUNS, Number(arg('workers', Math.max(1, availableParallelism() - 1)))),
  );
  const parts = await Promise.all(
    Array.from(
      { length: n },
      (_, w) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), { workerData: { args, w, n } });
          worker.once('message', resolve);
          worker.once('error', reject);
        }),
    ),
  );
  return parts.flat().sort((a, b) => a.index - b.index);
}

if (!isMainThread) {
  const mine = [];
  for (let index = workerData.w; index < RUNS; index += workerData.n)
    mine.push({ index, ...simulate(`${PREFIX}-${index}`) });
  parentPort.postMessage(mine);
}
const results = isMainThread ? await simulateAll() : [];
if (isMainThread) report();

function report() {
  const total = (key) => results.reduce((sum, r) => sum + r.stats[key], 0);
  const perRun = (key) => (total(key) / results.length).toFixed(1);
  const deaths = {};
  for (const r of results) {
    const key = r.status === 'won' ? 'won' : `${r.ante}-${r.blind}`;
    deaths[key] = (deaths[key] ?? 0) + 1;
  }
  const wins = results.filter((r) => r.status === 'won').length;
  const vouchersBought = results.reduce((n, r) => n + r.stats.vouchers, 0);
  const packsOpened = results.reduce((n, r) => n + r.stats.packs, 0);
  const repeats = results.reduce((n, r) => n + r.stats.repeats, 0);
  const editionSteps = results.reduce((n, r) => n + r.stats.editionSteps, 0);
  const luckSteps = results.reduce((n, r) => n + r.stats.luckSteps, 0);
  const bossFaced = {};
  const bossDeaths = {};
  for (const b of results.flatMap((r) => r.stats.blinds.filter((x) => x.blind === 'boss'))) {
    bossFaced[b.bossId] = (bossFaced[b.bossId] ?? 0) + 1;
    if (!b.won) bossDeaths[b.bossId] = (bossDeaths[b.bossId] ?? 0) + 1;
  }
  /** Per joker: runs that owned it, win rate in those runs, and the average score of its hands. */
  const jokerTable = {};
  for (const r of results) {
    for (const [id, row] of Object.entries(r.stats.jokers)) {
      const t = (jokerTable[id] ??= { runs: 0, wins: 0, hands: 0, score: 0 });
      t.runs++;
      if (r.status === 'won') t.wins++;
      t.hands += row.hands;
      t.score += row.score;
    }
  }
  const overallWinRate = wins / results.length;
  const jokerRows = Object.entries(jokerTable)
    .map(([id, t]) => ({
      id,
      rarity: engine.DEFAULT_CONTENT.jokers.find((j) => j.id === id)?.rarity,
      runs: t.runs,
      winRate: t.wins / t.runs,
      lift: t.wins / t.runs - overallWinRate,
      avgHandScore: Math.round(t.score / t.hands),
    }))
    .sort((a, b) => b.lift - a.lift);
  const anteReached = results.map((r) => (r.status === 'won' ? 9 : r.ante)).sort((a, b) => a - b);
  const median = anteReached[Math.floor(anteReached.length / 2)];

  const curve = [];
  for (let ante = 1; ante <= CONFIG.antes; ante++) {
    for (const blind of ['small', 'big', 'boss']) {
      const rows = results.flatMap((r) =>
        r.stats.blinds.filter((b) => b.ante === ante && b.blind === blind),
      );
      if (rows.length === 0) continue;
      const target = rows[0].target;
      const winRate = rows.filter((b) => b.won).length / rows.length;
      const avgBest = rows.reduce((s, b) => s + b.bestHand, 0) / rows.length;
      curve.push({
        ante,
        blind,
        target,
        attempts: rows.length,
        winRate,
        avgBestHand: Math.round(avgBest),
      });
    }
  }

  if (JSON_OUT) {
    console.log(
      JSON.stringify(
        {
          runs: RUNS,
          wins,
          medianAnte: median,
          playsPerRun: total('plays') / results.length,
          skips: total('skips'),
          vouchersBought,
          packsOpened,
          repeats,
          editionSteps,
          luckSteps,
          deaths,
          bossFaced,
          bossDeaths,
          jokers: jokerRows,
          curve,
        },
        null,
        2,
      ),
    );
  } else {
    const pct = (n) => `${((100 * n) / RUNS).toFixed(1)} %`;
    console.log(
      `Runs: ${RUNS} · ganadas: ${wins} (${pct(wins)}) · nivel mediano alcanzado: ${median === 9 ? 'ganó' : median}`,
    );
    console.log(
      `Por run: ${perRun('plays')} manos · ${perRun('shops')} tiendas · ${perRun('rerolls')} renovaciones · ${perRun('consumables')} consumibles usados · ${perRun('replaced')} comodines cambiados · ${perRun('skips')} ciegas saltadas`,
    );
    console.log(`Vales comprados: ${vouchersBought} · sobres abiertos: ${packsOpened}`);
    console.log(
      `Pasadas repetidas: ${repeats} · pasos de edición: ${editionSteps} · pasos de suerte: ${luckSteps}`,
    );
    console.log('\nDónde muere el bot:');
    const order = (k) =>
      k === 'won'
        ? 99
        : Number(k.split('-')[0]) * 3 + ['small', 'big', 'boss'].indexOf(k.split('-')[1]);
    for (const [k, n] of Object.entries(deaths).sort((a, b) => order(a[0]) - order(b[0]))) {
      console.log(`  ${k.padEnd(10)} ${String(n).padStart(4)}  ${pct(n)}`);
    }
    console.log('\nJefes (derrotas / veces enfrentado):');
    for (const [id, n] of Object.entries(bossFaced)) {
      const lost = bossDeaths[id] ?? 0;
      console.log(
        `  ${id.padEnd(10)} ${String(lost).padStart(4)} / ${String(n).padStart(4)}  ${((100 * lost) / n).toFixed(0)} %`,
      );
    }
    console.log(
      '\nComodines (runs que lo tuvieron >= 15; ventaja = % de victorias menos el promedio):',
    );
    for (const j of jokerRows.filter((row) => row.runs >= 15).slice(0, 12)) {
      console.log(
        `  ${j.id.padEnd(16)} ${String(j.rarity).padEnd(9)} runs ${String(j.runs).padStart(4)}  victorias ${`${(j.winRate * 100).toFixed(0)}%`.padStart(4)}  ventaja ${`${(j.lift * 100).toFixed(1)}`.padStart(6)}  mano prom. ${String(j.avgHandScore).padStart(6)}`,
      );
    }
    console.log('\nCurva por ciega (objetivo vs mejor mano promedio del bot):');
    console.log('  nivel ciega   objetivo  intentos  supera  mejor mano prom.');
    for (const c of curve) {
      console.log(
        `  ${String(c.ante).padStart(5)} ${c.blind.padEnd(6)} ${String(c.target).padStart(9)} ${String(c.attempts).padStart(9)} ${`${(c.winRate * 100).toFixed(0)}%`.padStart(7)} ${String(c.avgBestHand).padStart(17)}`,
      );
    }
  }
}
