import { describe, expect, it } from 'vitest';
import { parseCards } from '../cards';
import { RUN_HANDS, type RunHand } from '../hands/hand-category';
import { JOKERS } from './content';
import { copiedJoker, scoreHand } from './scoring';
import type { JokerInstance } from './types';

const LEVELS = Object.fromEntries(RUN_HANDS.map((h) => [h, 1])) as Record<RunHand, number>;
const row = (...ids: (string | JokerInstance)[]): JokerInstance[] =>
  ids.map((j, i) =>
    typeof j === 'string' ? { instanceId: `j${i + 1}`, jokerId: j, state: {} } : j,
  );
const score = (jokers: JokerInstance[], played = 'Kh Kd 5c') =>
  scoreHand({
    played: parseCards(played),
    held: [],
    jokers,
    handLevels: LEVELS,
    handsPlayed: 1,
    handsLeft: 3,
    discardsLeft: 3,
    money: 0,
    ante: 1,
    blind: 'small',
    deckSize: 52,
  });
const copied = (jokers: JokerInstance[]) =>
  jokers.map((_, i) => copiedJoker(jokers, i)?.instanceId ?? null);

describe('who a joker copies', () => {
  it('the mirror copies its right, the understudy the first of the row', () => {
    expect(copied(row('mirror', 'ember', 'understudy'))).toEqual(['j2', 'j2', 'j2']);
    expect(copied(row('ember', 'prism', 'understudy'))).toEqual(['j1', 'j2', 'j1']);
    expect(copied(row('mirror', 'mirror', 'ember'))).toEqual(['j3', 'j3', 'j3']);
  });

  it('nobody to copy: at the end of the row, alone, or in a loop', () => {
    expect(copied(row('ember', 'mirror'))).toEqual(['j1', null]);
    expect(copied(row('understudy', 'ember'))).toEqual([null, 'j2']);
    expect(copied(row('mirror', 'understudy', 'ember'))).toEqual([null, null, 'j3']);
    expect(score(row('mirror', 'understudy')).score).toBe(score([]).score);
  });
});

describe('what a copy does', () => {
  it('the same as having the other joker twice', () => {
    for (const id of ['ember', 'prism', 'stubborn_heart', 'last_encore', 'foursome', 'twin_echo']) {
      const twice = score(row(id, id));
      expect(score(row('mirror', id)).score, id).toBe(twice.score);
      expect(score(row(id, 'understudy')).score, id).toBe(twice.score);
    }
  });

  it('its steps carry its own instance, so the row highlights the right joker', () => {
    const ids = score(row('mirror', 'ember')).steps.flatMap((s) =>
      s.source.kind === 'joker' ? [`${s.source.instanceId}:${s.source.jokerId}`] : [],
    );
    expect(ids).toEqual(['j1:mirror', 'j2:ember']);
  });

  it('keeps its own edition and never copies the other one', () => {
    const edition = (jokers: JokerInstance[]) =>
      score(jokers).steps.filter((s) => s.source.kind === 'joker' && s.source.hook === 'edition');
    const [mirror, ember] = row('mirror', 'ember') as [JokerInstance, JokerInstance];
    expect(edition([mirror, { ...ember, edition: 'holo' }])).toHaveLength(1);
    expect(edition([{ ...mirror, edition: 'holo' }, ember])).toHaveLength(1);
  });

  it('gives the bonus of a growing joker without making it grow twice', () => {
    const growing = JOKERS.filter((j) => j.initialState && (j.onHandScored ?? j.onCardScored));
    expect(growing.length).toBeGreaterThan(0);
    for (const def of growing) {
      const grown = {
        instanceId: 'g',
        jokerId: def.id,
        state: Object.fromEntries(Object.keys(def.initialState!).map((k) => [k, 10])),
      };
      const alone = score([grown]);
      const both = score([grown, ...row('mirror').map((j) => ({ ...j, jokerId: 'understudy' }))]);
      expect(both.jokers[0], def.id).toEqual(alone.jokers[0]);
      expect(both.jokers[1]!.state, def.id).toEqual({});
    }
  });
});
