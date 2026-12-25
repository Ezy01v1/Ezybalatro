import { DEFAULT_CONTENT, DEFAULT_RUN_CONFIG, makeCard, type RunCard } from '@naipes/engine';
import { render, screen } from '@testing-library/react-native';
import { DeckSheet } from '@/components/roguelike/DeckSheet';
import { RoundWonSheet } from '@/components/roguelike/RoundWonSheet';
import { sealDrawing } from '@/components/shared/item-drawings';
import { cardA11yLabel, PlayingCard } from '@/components/shared/PlayingCard';
import { useGame } from '@/game/store';
import { CONSUMABLE_TEXTS, SEAL_TEXTS } from '@/i18n/es';

const KING: RunCard = { ...makeCard(13, 's'), enhancement: 'gilded', seal: 'echo' };
const game = () => useGame.getState();

afterEach(() => game().exitRun());

it('every seal has its texts, its stamp and its own drawing', () => {
  const ids = DEFAULT_CONTENT.seals.map((s) => s.id);
  expect(Object.keys(SEAL_TEXTS)).toEqual(ids);
  const drawings = ids.map((id) => {
    expect(CONSUMABLE_TEXTS[`stamp_${id}`]!.description).toContain(SEAL_TEXTS[id]!.name);
    const drawing = sealDrawing(id)!;
    expect(drawing.rows).toHaveLength(9);
    for (const row of drawing.rows) expect(row).toMatch(/^[.sk]{9}$/);
    return drawing.rows.join();
  });
  // Told apart without color: the sign alone is different.
  expect(new Set(drawings).size).toBe(ids.length);
  expect(sealDrawing('gone')).toBeNull();
});

it('a card shows and says its enhancement and its seal', async () => {
  await render(<PlayingCard card={KING} width={70} height={98} x={0} />);
  expect(screen.getByTestId('card-badge-Ks')).toBeTruthy();
  expect(screen.getByTestId('card-seal-Ks')).toBeTruthy();
  expect(cardA11yLabel(KING)).toBe('Rey de picas, Dorada, Sello de Eco');
});

it('the deck shows it too', async () => {
  game().startRun('SEAL');
  const run = game().run!;
  const deck = run.deck.map((c) => (c.id === 'Ks' ? KING : c));
  await render(<DeckSheet visible run={{ ...run, deck }} onClose={jest.fn()} />);
  expect(screen.getByTestId('deck-seal-Ks', { includeHiddenElements: true })).toBeTruthy();
});

it('the summary of the blind names the study a seal gave', async () => {
  game().startRun('SEAL', { ...DEFAULT_RUN_CONFIG, anteTargets: Array(8).fill(1) });
  const run = game().run!;
  const hand = run.hand.map((c, i) => (i === 1 ? { ...c, seal: 'study' } : c));
  useGame.setState({ run: { ...run, hand } });
  game().toggleCard(hand[0]!.id);
  game().play();
  game().finishPlayback();
  expect(game().run!.consumables).toHaveLength(1);
  await render(<RoundWonSheet summary={game().roundSummary} onContinue={jest.fn()} />);
  expect(screen.getByTestId('round-studies')).toHaveTextContent(/Estudio: Carta alta/);
});
