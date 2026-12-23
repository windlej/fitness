import { describe, expect, it } from 'vitest';
import { mergeSession } from '../src/domain/merge';
import {
  createWorkout, estimateMinutes, hydrate, remaining, shorten, toLog, workoutReducer, type WorkoutAction,
} from '../src/domain/workout';
import type { ActiveWorkout, SessionItem } from '../src/types';
import { item, library, session } from './fixtures';

const start = (items: SessionItem[]) =>
  createWorkout({
    id: 'w', planId: 'plan', phaseId: 'p1', occurrenceKey: 'k', session: mergeSession(session(items), null, library),
    checkIn: 'good', short: false, exercises: library, now: 0,
  });
const act = (w: ActiveWorkout, type: WorkoutAction['type'] | WorkoutAction, now = 0) =>
  workoutReducer(w, typeof type === 'string' ? ({ type } as WorkoutAction) : type, now, library);
const times = (w: ActiveWorkout, n: number, type: WorkoutAction['type']) =>
  Array.from({ length: n }).reduce<ActiveWorkout>((acc) => act(acc, type), w);

const reps = [item('a', 'bridge', { reps: 3 }), item('b', 'squat', { reps: 3 })];
const holds = [item('h', 'hold', { reps: undefined, seconds: 20, restSeconds: 15 })];

describe('reps and sets', () => {
  it('lights reps, rests between sets and previews the next item', () => {
    let w = times(start(reps), 2, 'rep');
    expect(w.items[0].repsDone).toBe(2);
    expect(act(w, 'undoRep').items[0].repsDone).toBe(1);
    w = act(w, 'rep');
    expect(w.items[0]).toMatchObject({ setsDone: 1, repsDone: 0 });
    expect(w.timer).toMatchObject({ kind: 'rest', totalMs: 30000 });
    w = act(w, 'rep'); // ends the rest, then counts
    expect(w.timer).toBeNull();
    expect(w.items[0].repsDone).toBe(1);
    w = act(w, 'finishSet');
    expect(w.index).toBe(1);
    expect(w.timer?.kind).toBe('rest');
  });

  it('finishes without a timer after the last set', () => {
    const w = times(start(reps), 4, 'finishSet');
    expect(w.stage).toBe('finished');
    expect(w.timer).toBeNull();
  });

  it('does both sides before a set counts', () => {
    let w = times(start([item('d', 'deadbug', { reps: 2 })]), 2, 'rep');
    expect(w.items[0]).toMatchObject({ side: 1, repsDone: 0, setsDone: 0 });
    expect(w.timer).toBeNull();
    w = times(w, 2, 'rep');
    expect(w.items[0]).toMatchObject({ side: 0, setsDone: 1 });
    expect(w.timer?.kind).toBe('rest');
  });
});

describe('holds, rest, pause and resume', () => {
  it('runs a hold, then rest', () => {
    let w = act(start(holds), 'startHold', 1000);
    expect(remaining(w.timer!, 6000)).toBe(15000);
    expect(remaining(w.timer!, 99000)).toBe(0);
    w = act(w, 'timerDone', 21000);
    expect(w.items[0].setsDone).toBe(1);
    expect(w.timer?.kind).toBe('rest');
    w = act(w, { type: 'addRest', seconds: 15 }, 26000);
    expect(remaining(w.timer!, 26000)).toBe(25000);
    expect(act(w, 'timerDone').timer).toBeNull();
    expect(act(w, 'skipRest').timer).toBeNull();
  });

  it('pauses, ignores work while paused and resumes', () => {
    let w = act(act(start(holds), 'startHold', 0), 'pause', 5000);
    expect(w.timer).toMatchObject({ remainingMs: 15000, startedAt: null });
    expect(act(w, 'timerDone', 6000)).toBe(w);
    expect(act(w, 'finishSet', 6000)).toBe(w);
    w = act(w, 'resume', 60000);
    expect(remaining(w.timer!, 61000)).toBe(14000);
  });

  it('resumes exactly where she stopped after the app closes', () => {
    let w = act(start(holds), 'startHold', 0);
    w = act(w, 'checkpoint', 7000);
    const reopened = hydrate(JSON.parse(JSON.stringify(w)));
    expect(reopened.paused).toBe(true);
    expect(reopened.timer).toMatchObject({ remainingMs: 13000, startedAt: null });
    expect(remaining(reopened.timer!, 999999)).toBe(13000);
    expect(hydrate(start(holds)).paused).toBe(false);
    expect(hydrate(times(start(reps), 1, 'rep')).paused).toBe(true);
  });
});

describe('moving around', () => {
  it('back keeps sets done and reopens a completed item', () => {
    let w = times(start(reps), 2, 'finishSet');
    expect(w.index).toBe(1);
    w = act(w, 'back');
    expect(w).toMatchObject({ index: 0, timer: null });
    expect(w.items[0].setsDone).toBe(1);
  });

  it('next marks skipped only when nothing was done', () => {
    expect(act(start(reps), 'next').items[0].skipped).toBe(true);
    expect(act(act(start(reps), 'finishSet'), 'next').items[0].skipped).toBe(false);
  });

  it('skip moves on and finishes past the last item', () => {
    const w = times(start(reps), 2, 'skip');
    expect(w.items.map((i) => i.skipped)).toEqual([true, true]);
    expect(w.stage).toBe('finished');
  });

  it('swap takes the new dose and keeps sets done', () => {
    let w = act(act(start(reps), 'finishSet'), 'rep');
    w = act(w, { type: 'swap', exerciseId: 'hold' });
    expect(w.items[0]).toMatchObject({ exerciseId: 'hold', seconds: 20, setsDone: 1, repsDone: 0, level: 'standard' });
    expect(w.items[0].reps).toBeUndefined();
    expect(w.timer).toBeNull();
  });

  it('changing level keeps the counter and timer', () => {
    const w = act(times(start(reps), 3, 'rep'), { type: 'setLevel', level: 'easier' });
    expect(w.items[0]).toMatchObject({ level: 'easier', setsDone: 1 });
    expect(w.timer?.kind).toBe('rest');
  });

  it('records symptoms and writes a log', () => {
    const w = act(start(reps), { type: 'symptom', symptom: { at: 'x', id: 'pain', exerciseId: 'bridge', severity: 'provider' } });
    const entry = toLog(w, { status: 'stopped', rating: null, note: '', now: 0 });
    expect(entry).toMatchObject({ id: 'w', status: 'stopped', sessionId: 's-a', finishedAt: '1970-01-01T00:00:00.000Z' });
    expect(entry.symptoms).toHaveLength(1);
  });
});

describe('length', () => {
  const merged = (items: SessionItem[]) => mergeSession(session(items), null, library).items;

  it('counts reps, rest, sides and setup', () => {
    // 2 x (60 s work + 30 s rest) + 20 s setup - 30 s final rest = 170 s
    expect(estimateMinutes([item('a', 'bridge')], library)).toBe(3);
    expect(estimateMinutes([item('d', 'deadbug')], library)).toBe(5);
    expect(estimateMinutes([], library)).toBe(1);
  });

  it('keeps essentials and trims sets to fit', () => {
    const long = merged([
      item('a', 'bridge', { sets: 4 }), item('b', 'squat', { essential: false }), item('c', 'bridge', { sets: 4 }),
      item('d', 'bridge', { sets: 4 }),
    ]);
    const short = shorten(long, library);
    expect(short.map((i) => i.id)).toEqual(['a', 'c', 'd']);
    expect(estimateMinutes(short, library)).toBeLessThanOrEqual(8);
    expect(short.every((i) => i.sets >= 1)).toBe(true);
    expect(long[0].sets).toBe(4);
  });

  it('always keeps two items', () => {
    const items = merged([item('a', 'bridge', { essential: false, reps: 200 }), item('b', 'squat', { reps: 200 })]);
    expect(shorten(items, library).map((i) => [i.id, i.sets])).toEqual([['a', 1], ['b', 1]]);
  });
});
