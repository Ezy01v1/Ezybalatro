import { DIFFICULTIES, STARTING_DECKS, type RunState } from '@naipes/engine';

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
  if (!deckId || !difficultyId || standard) return run.seed;
  return `${run.seed}${SETUP_MARK}${deckId}.${difficultyId}`.toUpperCase();
}

/** Reads a code made by `shareCode`. Null for a plain seed, or if it names something unknown. */
export function parseShareCode(
  text: string,
): { seed: string; deckId: string; difficultyId: string } | null {
  const code = normalizeSeed(text);
  const mark = code.lastIndexOf(SETUP_MARK);
  if (mark < 1) return null;
  const [deckId, difficultyId] = code
    .slice(mark + 1)
    .toLowerCase()
    .split('.');
  const deck = STARTING_DECKS.find((d) => d.id === deckId);
  const difficulty = DIFFICULTIES.find((d) => d.id === difficultyId);
  if (!deck || !difficulty) return null;
  return { seed: code.slice(0, mark).trim(), deckId: deck.id, difficultyId: difficulty.id };
}
