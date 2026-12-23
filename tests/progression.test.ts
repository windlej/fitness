import { describe, expect, it } from 'vitest';
import { currentLevel, suggestEasier, suggestHarder } from '../src/domain/progression';
import type { ProgressDecision, Symptom } from '../src/types';
import { at, done, exercise, library, log } from './fixtures';

const symptom: Symptom = { at: at(2), id: 'heaviness', exerciseId: 'bridge', severity: 'provider' };
const decision = (day: number, over: Partial<ProgressDecision> = {}): ProgressDecision => ({
  id: `d${day}`, exerciseId: 'bridge', from: 'standard', to: 'harder', answer: 'accepted', at: at(day), ...over,
});
const two = [log(1, [done('bridge')]), log(2, [done('bridge')], { rating: 'easy' })];
const harder = (logs = two, decisions: ProgressDecision[] = [], exercises = library) =>
  suggestHarder(exercises, logs, decisions);

describe('suggestHarder', () => {
  it('suggests after two good sessions in a row', () => {
    expect(harder()).toEqual([{ exerciseId: 'bridge', from: 'standard', to: 'harder', name: 'Hard bridge', how: 'More.' }]);
    expect(harder(two.slice(0, 1))).toEqual([]);
  });

  it('steps from easier to standard', () => {
    const logs = [1, 2].map((d) => log(d, [done('bridge', { level: 'easier' })]));
    expect(harder(logs)[0]).toMatchObject({ from: 'easier', to: 'standard', name: 'Bridge' });
  });

  it.each([
    ['rated hard', { rating: 'hard' as const }],
    ['not rated', { rating: null }],
    ['with symptoms', { symptoms: [symptom] }],
    ['stopped early', { status: 'stopped' as const }],
    ['skipped', { items: [done('bridge', { skipped: true })] }],
    ['unfinished', { items: [done('bridge', { setsDone: 1 })] }],
    ['at another level', { items: [done('bridge', { level: 'easier' })] }],
  ])('does not suggest when the earlier session was %s', (_name, over) => {
    expect(harder([log(1, [done('bridge')], over), two[1]])).toEqual([]);
  });

  it('needs the two sessions in a row that contained it', () => {
    const between = log(2, [done('bridge', { setsDone: 0, skipped: true })]);
    const unrelated = log(2, [done('squat', { sets: 3, setsDone: 1 })]);
    expect(harder([two[0], between, log(3, [done('bridge')])])).toEqual([]);
    expect(harder([two[0], unrelated, log(3, [done('bridge')])])).toHaveLength(1);
  });

  it('never suggests impact or high core load', () => {
    const risky = { name: 'x', how: 'x', impact: false, coreLoad: 'high' as const };
    expect(harder(two, [], [exercise('bridge', { harder: risky })])).toEqual([]);
    expect(harder(two, [], [exercise('bridge', { harder: { ...risky, coreLoad: 'low', impact: true } })])).toEqual([]);
    const easy = [1, 2].map((d) => log(d, [done('bridge', { level: 'easier' })]));
    expect(harder(easy, [], [exercise('bridge', { impact: true })])).toEqual([]);
    expect(harder(two, [], [exercise('bridge', { harder: null })])).toEqual([]);
  });

  it('waits for two new sessions after she answers', () => {
    const declined = [decision(2, { answer: 'declined', at: '2026-12-02T13:00:00.000Z' })];
    expect(harder(two, declined)).toEqual([]);
    expect(harder([...two, log(3, [done('bridge')])], declined)).toEqual([]);
    expect(harder([...two, log(3, [done('bridge')]), log(4, [done('bridge')])], declined)).toHaveLength(1);
  });
});

describe('currentLevel', () => {
  it('defaults to standard, then follows the latest log', () => {
    expect(currentLevel('bridge', [], [])).toBe('standard');
    expect(currentLevel('bridge', [], [log(1, [done('bridge', { level: 'easier' })])])).toBe('easier');
  });

  it('follows an accepted decision unless she has since gone easier', () => {
    expect(currentLevel('bridge', [decision(3)], two)).toBe('harder');
    expect(currentLevel('bridge', [decision(3, { answer: 'declined' })], two)).toBe('standard');
    expect(currentLevel('bridge', [decision(3)], [...two, log(4, [done('bridge')])])).toBe('standard');
  });
});

describe('suggestEasier', () => {
  it('offers one level down after a hard session or a symptom', () => {
    const hard = log(1, [done('bridge', { level: 'harder' }), done('squat')], { rating: 'hard' });
    expect(suggestEasier(library, [hard]).map((s) => [s.exerciseId, s.to])).toEqual([['bridge', 'standard'], ['squat', 'easier']]);
    const sore = log(2, [done('bridge', { setsDone: 0 }), done('squat')], { status: 'stopped', rating: null, symptoms: [symptom] });
    expect(suggestEasier(library, [hard, sore]).map((s) => s.exerciseId)).toEqual(['bridge']);
  });

  it('does not offer easier breathing just because the session was hard', () => {
    const calm = [...library, { ...library[0], id: 'breath', pattern: 'breath' as const }];
    const hard = log(1, [done('breath'), done('squat')], { rating: 'hard' });
    expect(suggestEasier(calm, [hard]).map((s) => s.exerciseId)).toEqual(['squat']);
  });

  it('says nothing after a comfortable session or at the easier level', () => {
    expect(suggestEasier(library, two)).toEqual([]);
    expect(suggestEasier(library, [log(1, [done('bridge', { level: 'easier' })], { rating: 'hard' })])).toEqual([]);
  });
});
