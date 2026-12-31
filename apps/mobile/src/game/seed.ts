import { DIFFICULTIES, LOCKED_JOKER_IDS, STARTING_DECKS, type RunState } from '@naipes/engine';

const WORDS = [
  'LUNA',
  'SOL',
  'RIO',
  'MAR',
  'PUMA',
  'COLIBRI',
  'CEIBA',
  'ANDES',
  'CONDOR',
  'JAGUAR',
  'MANGO',
  'CACAO',
  'QUENA',
  'TANGO',
  'SALSA',
  'PAMPA',
  'SELVA',
  'LAGO',
  'VOLCAN',
  'BRISA',
];

/**
 * A short, readable random seed ("CONDOR-417"). Randomness here is fine: the seed is the input to
 * the deterministic engine, which never generates randomness itself.
 */
export function randomSeed(random: () => number = Math.random): string {
  const word = WORDS[Math.floor(random() * WORDS.length)]!;
  const number = 100 + Math.floor(random() * 900);
  return `${word}-${number}`;
}

/** Seeds are compared as typed, but surrounding spaces are ignored and letters are uppercased. */
export function normalizeSeed(text: string): string {
  return text.trim().toUpperCase();
}

/** Between a seed and the deck and difficulty it was played with: "CONDOR-115@SHORT.HARD". */
const SETUP_MARK = '@';

/** What to send someone so that they get this same run. The standard setup adds nothing. */
export function shareCode(run: Pick<RunState, 'seed' | 'config'>): string {
  const { deckId, difficultyId } = run.config.setup ?? {};
  const standard = deckId === STARTING_DECKS[0]!.id && difficultyId === DIFFICULTIES[0]!.id;
  const seed =
    !deckId || !difficultyId || standard
      ? run.seed
      : `${run.seed}${SETUP_MARK}${deckId}.${difficultyId}`.toUpperCase();
  if (!run.config.unlockedJokers || run.config.challenge) return seed;
  const mask = LOCKED_JOKER_IDS.reduce(
    (bits, id, index) => (run.config.unlockedJokers?.includes(id) ? bits + 2 ** index : bits),
    0,
  );
  return `${seed}#F${mask.toString(16).toUpperCase()}`;
}

/** Reads a code made by `shareCode`. Null for a plain seed, or if it names something unknown. */
export function parseShareCode(
  text: string,
): {
  seed: string;
  deckId: string;
  difficultyId: string;
  unlockedJokers?: readonly string[];
} | null {
  const normalized = normalizeSeed(text);
  const pool = /#F([0-9A-F]{1,3})$/.exec(normalized);
  const mask = pool ? Number.parseInt(pool[1]!, 16) : 0;
  if (pool && mask >= 2 ** LOCKED_JOKER_IDS.length) return null;
  const unlockedJokers = pool
    ? LOCKED_JOKER_IDS.filter((_, index) => (mask & (1 << index)) !== 0)
    : undefined;
  const code = pool ? normalized.slice(0, pool.index) : normalized;
  const mark = code.lastIndexOf(SETUP_MARK);
  if (mark < 1)
    return code && unlockedJokers
      ? {
          seed: code,
          deckId: STARTING_DECKS[0]!.id,
          difficultyId: DIFFICULTIES[0]!.id,
          unlockedJokers,
        }
      : null;
  const [deckId, difficultyId] = code
    .slice(mark + 1)
    .toLowerCase()
    .split('.');
  const deck = STARTING_DECKS.find((d) => d.id === deckId);
  const difficulty = DIFFICULTIES.find((d) => d.id === difficultyId);
  if (!deck || !difficulty) return null;
  return {
    seed: code.slice(0, mark).trim(),
    deckId: deck.id,
    difficultyId: difficulty.id,
    ...(unlockedJokers ? { unlockedJokers } : {}),
  };
}
