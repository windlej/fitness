import { describe, expect, it } from 'vitest';
import {
  addItem, emptyOverlay, mergeSession, moveOccurrence, newItem, patchItem, putBackItem, removeItem,
  restoreItem, restoreSession, setOrder,
} from '../src/domain/merge';
import { diffPlans } from '../src/domain/diff';
import { item, library, phase, plan, session } from './fixtures';

const [bridge, squat, hold] = library;
const base = session([item('a', 'bridge'), item('b', 'squat'), item('c', 'bridge')]);
const empty = emptyOverlay('plan');
const merge = (o = empty, s = base) => mergeSession(s, o, library);
const ids = (o = empty, s = base) => merge(o, s).items.map((i) => i.id);

describe('mergeSession', () => {
  it('matches the coach when she has changed nothing', () => {
    const m = mergeSession(base, null, library);
    expect(m.changed).toBe(false);
    expect(m.items.map((i) => i.changes)).toEqual([[], [], []]);
  });

  it('describes dose and level changes without mutating inputs', () => {
    const before = JSON.stringify([base, empty]);
    const o = patchItem(empty, 's-a', 'a', { sets: 3, reps: 8, restSeconds: 45, level: 'easier' });
    expect(merge(o).items[0].changes).toEqual([
      '3 sets instead of 2', '8 reps instead of 10', '45 seconds rest instead of 30', 'Easier version',
    ]);
    expect(JSON.stringify([base, empty])).toBe(before);
  });

  it('uses the new exercise dose on a swap, with exactly one of reps or seconds', () => {
    const o = patchItem(patchItem(empty, 's-a', 'a', { reps: 8 }), 's-a', 'a', { exerciseId: 'hold' });
    const swapped = merge(o).items[0];
    expect(swapped).toMatchObject({ exerciseId: 'hold', seconds: 20, sets: 2, restSeconds: 15 });
    expect(swapped.reps).toBeUndefined();
    expect(swapped.changes).toEqual(['Swapped from Bridge']);
  });

  it('keeps her own dose on a swapped item', () => {
    const o = patchItem(patchItem(empty, 's-a', 'a', { exerciseId: 'hold' }), 's-a', 'a', { seconds: 10 });
    expect(merge(o).items[0].changes).toEqual(['Swapped from Bridge', '10 seconds instead of 20']);
  });

  it('ignores a swap to an exercise that no longer exists', () => {
    const o = patchItem(empty, 's-a', 'a', { exerciseId: 'gone' });
    expect(merge(o).items[0]).toMatchObject({ exerciseId: 'bridge', changes: [] });
  });

  it('removes, puts back and restores', () => {
    const o = removeItem(empty, 's-a', 'b');
    expect(ids(o)).toEqual(['a', 'c']);
    expect(merge(o).removed.map((i) => i.id)).toEqual(['b']);
    expect(merge(o).changed).toBe(true);
    expect(merge(putBackItem(o, 's-a', 'b')).changed).toBe(false);
    expect(merge(restoreSession(o, 's-a')).changed).toBe(false);
    expect(merge(restoreItem(o, 's-a', 'b')).changed).toBe(false);
  });

  it('handles her added items, including swaps and level', () => {
    let o = addItem(empty, 's-a', newItem(squat, '1'));
    expect(ids(o)).toEqual(['a', 'b', 'c', 'mine-1']);
    o = patchItem(o, 's-a', 'mine-1', { level: 'harder', sets: 1 });
    expect(merge(o).items[3].changes).toEqual(['Added by you', 'Harder version']);
    o = patchItem(o, 's-a', 'mine-1', { exerciseId: hold.id });
    expect(merge(o).items[3]).toMatchObject({ seconds: 20, sets: 1, addedByHer: true });
    expect(merge(o).items[3].reps).toBeUndefined();
    expect(merge(removeItem(o, 's-a', 'mine-1')).removed.map((i) => i.id)).toEqual(['mine-1']);
    expect(ids(restoreItem(o, 's-a', 'mine-1'))).toEqual(['a', 'b', 'c']);
  });

  it('labels only items whose relative order changed', () => {
    const m = merge(setOrder(empty, 's-a', ['b', 'c', 'a']));
    expect(m.items.map((i) => [i.id, i.changes])).toEqual([['b', []], ['c', []], ['a', ['Moved']]]);
    expect(merge(setOrder(empty, 's-a', ['a', 'b', 'c'])).changed).toBe(false);
    // The label goes on the item she moved, and leaves again when she moves it back.
    const up = setOrder(empty, 's-a', ['b', 'a', 'c'], 'b');
    expect(merge(up).items.filter((i) => i.changes.includes('Moved')).map((i) => i.id)).toEqual(['b']);
    expect(merge(setOrder(up, 's-a', ['a', 'b', 'c'], 'b')).changed).toBe(false);
  });

  it('keeps her edits through a coach update', () => {
    let o = setOrder(empty, 's-a', ['c', 'a', 'b']);
    o = patchItem(o, 's-a', 'b', { sets: 4 });
    // The coach removes b and adds n after a, and z at the start.
    const next = session([item('z', 'bridge'), item('a', 'bridge'), item('n', 'squat'), item('c', 'bridge')]);
    expect(ids(o, next)).toEqual(['z', 'c', 'a', 'n']);
    expect(merge(o, next).items.find((i) => i.id === 'n')!.changes).toEqual([]);
    expect(o.sessions['s-a'].items.b).toEqual({ sets: 4 });
    expect(o.sessions['s-a'].order).toContain('b');
    // And brings b back.
    expect(merge(o).items.find((i) => i.id === 'b')!.sets).toBe(4);
  });

  it('records a moved day', () => {
    expect(moveOccurrence(empty, 'k', '2026-12-24').moves).toEqual({ k: '2026-12-24' });
    expect(empty.moves).toEqual({});
  });

  it('gives new items a mine- id and the default dose', () => {
    expect(newItem(bridge, 'x')).toEqual({ id: 'mine-x', exerciseId: 'bridge', essential: false, ...bridge.dose });
  });
});

describe('diffPlans', () => {
  const v1 = plan([phase('Foundation', { sessions: [base] }), phase('Build', { status: 'draft' })]);

  it('is empty when nothing meaningful changed', () => {
    expect(diffPlans(v1, { ...v1, version: 2, changeNote: 'hi' }, library)).toEqual([]);
  });

  it('says what changed in plain words', () => {
    const changed = session([item('a', 'bridge', { sets: 3 }), item('c', 'bridge'), item('d', 'hold', { reps: undefined, seconds: 20 })]);
    const v2 = plan([phase('Foundation', { sessions: [changed] }), phase('Build')]);
    expect(diffPlans(v1, v2, library)).toEqual([
      'Foundation A: Bridge is now 3 sets of 10',
      'Foundation A: added Hold',
      'Foundation A: removed Squat',
      'Build is ready',
    ]);
  });
});
