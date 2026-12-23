// The player's state machine. Time always comes in as `now` (epoch ms).
import type {
  ActiveWorkout, CheckIn, Exercise, Level, MergedItem, MergedSession, Rating, Symptom, Timer,
  WorkoutItem, WorkoutLog,
} from '../types';

const REP_SECONDS = 6; // the figure's rhythm
const BREATH_SECONDS = 10;
const SETUP_SECONDS = 20;

export type WorkoutAction =
  | { type: 'rep' } | { type: 'undoRep' } | { type: 'finishSet' } | { type: 'startHold' } | { type: 'timerDone' }
  | { type: 'skipRest' } | { type: 'addRest'; seconds: number } | { type: 'pause' } | { type: 'resume' }
  | { type: 'next' } | { type: 'back' } | { type: 'skip' } | { type: 'swap'; exerciseId: string }
  | { type: 'setLevel'; level: Level } | { type: 'symptom'; symptom: Symptom } | { type: 'checkpoint' };

/* ---------- Length ---------- */

type Planned = { exerciseId: string; sets: number; reps?: number; seconds?: number; restSeconds: number };

function itemSeconds(item: Planned, exercises: Exercise[]): number {
  const exercise = exercises.find((e) => e.id === item.exerciseId);
  const perRep = exercise?.pattern === 'breath' ? BREATH_SECONDS : REP_SECONDS;
  const work = item.seconds ?? (item.reps ?? 0) * perRep;
  return item.sets * (work * (exercise?.perSide ? 2 : 1) + item.restSeconds) + SETUP_SECONDS;
}

export function estimateMinutes(items: Planned[], exercises: Exercise[]): number {
  let total = items.reduce((sum, item) => sum + itemSeconds(item, exercises), 0);
  // No rest after the very last set.
  total -= items.at(-1)?.restSeconds ?? 0;
  return Math.max(1, Math.round(total / 60));
}

export function shorten(items: MergedItem[], exercises: Exercise[], maxMinutes = 8): MergedItem[] {
  const keep = new Set(items.filter((i) => i.essential).map((i) => i.id));
  for (const item of items) if (keep.size < 2) keep.add(item.id);
  const result = items.filter((i) => keep.has(i.id)).map((i) => ({ ...i, sets: Math.max(1, i.sets) }));

  while (estimateMinutes(result, exercises) > maxMinutes) {
    const trimmable = result.filter((i) => i.sets > 1);
    if (trimmable.length) {
      trimmable.reduce((a, b) => (itemSeconds(b, exercises) > itemSeconds(a, exercises) ? b : a)).sets -= 1;
    } else if (result.length > 2) {
      result.pop();
    } else break;
  }
  return result;
}

/* ---------- Start ---------- */

export function createWorkout(p: {
  id: string; planId: string; phaseId: string; occurrenceKey: string; session: MergedSession;
  checkIn: CheckIn; short: boolean; exercises: Exercise[]; now: number | string;
}): ActiveWorkout {
  const planned = p.short ? shorten(p.session.items, p.exercises) : p.session.items;
  return {
    id: p.id,
    planId: p.planId,
    phaseId: p.phaseId,
    sessionId: p.session.id,
    occurrenceKey: p.occurrenceKey,
    title: p.session.title,
    checkIn: p.checkIn,
    short: p.short,
    startedAt: new Date(p.now).toISOString(),
    items: planned.map((i) => ({
      itemId: i.id,
      exerciseId: i.exerciseId,
      level: i.level,
      sets: i.sets,
      ...(i.seconds !== undefined ? { seconds: i.seconds } : { reps: i.reps }),
      restSeconds: i.restSeconds,
      setsDone: 0,
      repsDone: 0,
      side: 0,
      skipped: false,
    })),
    index: 0,
    timer: null,
    paused: false,
    symptoms: [],
    stage: planned.length ? 'moving' : 'finished',
  };
}

/* ---------- Timers ---------- */

export function remaining(timer: Timer, now: number): number {
  const elapsed = timer.startedAt === null ? 0 : now - timer.startedAt;
  return Math.max(0, timer.remainingMs - elapsed);
}

const startTimer = (kind: Timer['kind'], seconds: number, now: number): Timer => ({
  kind, totalMs: seconds * 1000, remainingMs: seconds * 1000, startedAt: now,
});

/* ---------- Reducer ---------- */

const PAUSED_ALLOWS = new Set<WorkoutAction['type']>([
  'resume', 'symptom', 'checkpoint', 'back', 'next', 'skip', 'swap', 'setLevel',
]);

const isComplete = (item: WorkoutItem) => item.setsDone >= item.sets;

function setItem(w: ActiveWorkout, changes: Partial<WorkoutItem>): ActiveWorkout {
  return { ...w, items: w.items.map((item, i) => (i === w.index ? { ...item, ...changes } : item)) };
}

/** Index of the next item after the current one that still has work, or -1. */
function nextOpen(w: ActiveWorkout): number {
  return w.items.findIndex((item, i) => i > w.index && !item.skipped && !isComplete(item));
}

function moveOn(w: ActiveWorkout): ActiveWorkout {
  const index = nextOpen(w);
  return index < 0 ? { ...w, timer: null, stage: 'finished' } : { ...w, index, timer: null };
}

function completeSet(w: ActiveWorkout, now: number): ActiveWorkout {
  const item = w.items[w.index];
  const setsDone = item.setsDone + 1;
  let next = setItem(w, { setsDone, repsDone: 0, side: 0 });
  next = { ...next, timer: null };
  if (setsDone >= item.sets) {
    next = moveOn(next);
    if (next.stage === 'finished') return next;
  }
  return item.restSeconds > 0 ? { ...next, timer: startTimer('rest', item.restSeconds, now) } : next;
}

/** A side of a two-sided exercise, or otherwise the whole set. */
function completeSide(w: ActiveWorkout, now: number, exercises: Exercise[]): ActiveWorkout {
  const item = w.items[w.index];
  const perSide = exercises.find((e) => e.id === item.exerciseId)?.perSide;
  if (perSide && item.side === 0) return { ...setItem(w, { side: 1, repsDone: 0 }), timer: null };
  return completeSet(w, now);
}

export function workoutReducer(
  w: ActiveWorkout, action: WorkoutAction, now: number, exercises: Exercise[],
): ActiveWorkout {
  if (action.type === 'symptom') return { ...w, symptoms: [...w.symptoms, { ...action.symptom }] };
  if (w.stage === 'finished') return w;
  if (w.paused && !PAUSED_ALLOWS.has(action.type)) return w;

  const item = w.items[w.index];
  const timer = w.timer;

  switch (action.type) {
    case 'rep': {
      if (item.reps === undefined || isComplete(item)) return w;
      const ready = timer?.kind === 'rest' ? { ...w, timer: null } : w;
      const counted = setItem(ready, { repsDone: item.repsDone + 1 });
      return item.repsDone + 1 >= item.reps ? completeSide(counted, now, exercises) : counted;
    }
    case 'undoRep':
      return item.repsDone > 0 ? setItem(w, { repsDone: item.repsDone - 1 }) : w;
    case 'finishSet':
      return isComplete(item) ? w : completeSide(w, now, exercises);
    case 'startHold':
      if (item.seconds === undefined || isComplete(item) || timer?.kind === 'hold') return w;
      return { ...w, timer: startTimer('hold', item.seconds, now) };
    case 'timerDone':
      if (!timer) return w;
      return timer.kind === 'hold' ? completeSide(w, now, exercises) : { ...w, timer: null };
    case 'skipRest':
      return timer?.kind === 'rest' ? { ...w, timer: null } : w;
    case 'addRest': {
      if (timer?.kind !== 'rest') return w;
      const extra = action.seconds * 1000;
      return {
        ...w,
        timer: { ...timer, totalMs: timer.totalMs + extra, remainingMs: remaining(timer, now) + extra, startedAt: now },
      };
    }
    case 'pause':
      return { ...w, paused: true, timer: timer && { ...timer, remainingMs: remaining(timer, now), startedAt: null } };
    case 'resume':
      return { ...w, paused: false, timer: timer && { ...timer, startedAt: timer.startedAt ?? now } };
    case 'checkpoint':
      if (!timer || timer.startedAt === null) return w;
      return { ...w, timer: { ...timer, remainingMs: remaining(timer, now), startedAt: now } };
    case 'next':
      return moveOn(item.setsDone > 0 ? w : setItem(w, { skipped: true }));
    case 'skip':
      return moveOn(setItem(w, { skipped: true }));
    case 'back': {
      if (w.index === 0) return { ...w, timer: null };
      const back = { ...w, index: w.index - 1, timer: null };
      const previous = back.items[back.index];
      const reopen = isComplete(previous) ? { setsDone: previous.sets - 1, repsDone: 0, side: 0 as const } : {};
      return setItem(back, { ...reopen, skipped: false });
    }
    case 'swap': {
      const exercise = exercises.find((e) => e.id === action.exerciseId);
      if (!exercise || exercise.id === item.exerciseId) return w;
      const { sets, reps, seconds, restSeconds } = exercise.dose;
      const swapped: WorkoutItem = {
        itemId: item.itemId,
        exerciseId: exercise.id,
        level: 'standard',
        sets,
        ...(seconds !== undefined ? { seconds } : { reps }),
        restSeconds,
        // Capped so there is always a set left to try.
        setsDone: Math.max(0, Math.min(item.setsDone, sets - 1)),
        repsDone: 0,
        side: 0,
        skipped: false,
      };
      return { ...w, timer: null, items: w.items.map((i, n) => (n === w.index ? swapped : i)) };
    }
    case 'setLevel': {
      const harder = exercises.find((e) => e.id === item.exerciseId)?.harder;
      return action.level === 'harder' && !harder ? w : setItem(w, { level: action.level });
    }
  }
}

/* ---------- Reopen and finish ---------- */

/** On reopening the app: everything waits for her, exactly where she stopped. */
export function hydrate(w: ActiveWorkout): ActiveWorkout {
  const progress = w.index > 0 || w.items.some((i) => i.setsDone > 0 || i.repsDone > 0 || i.side === 1 || i.skipped);
  return {
    ...w,
    timer: w.timer && { ...w.timer, startedAt: null },
    paused: w.paused || w.timer !== null || progress,
  };
}

export function toLog(
  w: ActiveWorkout,
  { status, rating, note, now }: { status: WorkoutLog['status']; rating: Rating | null; note: string; now: number | string },
): WorkoutLog {
  return {
    id: w.id,
    planId: w.planId,
    phaseId: w.phaseId,
    sessionId: w.sessionId,
    occurrenceKey: w.occurrenceKey,
    title: w.title,
    startedAt: w.startedAt,
    finishedAt: new Date(now).toISOString(),
    checkIn: w.checkIn,
    short: w.short,
    status,
    items: w.items.map((i) => ({ ...i })),
    rating,
    note,
    symptoms: w.symptoms.map((s) => ({ ...s })),
  };
}
