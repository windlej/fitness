import type { Exercise, Phase, Plan, Session, SessionItem, WorkoutItem, WorkoutLog } from '../src/types';

export function exercise(id: string, over: Partial<Exercise> = {}): Exercise {
  return {
    id,
    name: id[0].toUpperCase() + id.slice(1),
    muscles: ['glutes'],
    pattern: 'hinge',
    equipment: ['none'],
    position: 'lying-back',
    cues: ['a', 'b', 'c'],
    breathing: '',
    mistake: '',
    easier: { name: `Easy ${id}`, how: 'Less.', impact: false, coreLoad: 'low' },
    harder: { name: `Hard ${id}`, how: 'More.', impact: false, coreLoad: 'low' },
    dose: { sets: 2, reps: 10, restSeconds: 30 },
    perSide: false,
    impact: false,
    coreLoad: 'low',
    figure: 'bridge',
    formChecked: true,
    video: null,
    ...over,
  };
}

export const library: Exercise[] = [
  exercise('bridge'),
  exercise('squat', { muscles: ['quads', 'glutes'], dose: { sets: 3, reps: 8, restSeconds: 45 } }),
  exercise('hold', { dose: { sets: 2, seconds: 20, restSeconds: 15 }, muscles: ['deep-core'] }),
  exercise('deadbug', { perSide: true, dose: { sets: 2, reps: 2, restSeconds: 30 } }),
];

export const item = (id: string, exerciseId: string, over: Partial<SessionItem> = {}): SessionItem => ({
  id, exerciseId, essential: true, sets: 2, reps: 10, restSeconds: 30, ...over,
});

export const session = (items: SessionItem[], over: Partial<Session> = {}): Session => ({
  id: 's-a', title: 'Foundation A', focus: 'Hips and back', day: 0, minutes: 15, items, ...over,
});

export const phase = (id: string, over: Partial<Phase> = {}): Phase => ({
  id, name: id, focus: '', status: 'published', weeks: 2, sessions: [session([item('i1', 'bridge')])], ...over,
});

export const plan = (phases: Phase[]): Plan => ({
  schemaVersion: 1, id: 'plan', name: 'Plan', version: 1, changeNote: '', startPhaseId: phases[0].id, phases,
});

export const done = (exerciseId: string, over: Partial<WorkoutItem> = {}): WorkoutItem => ({
  itemId: `i-${exerciseId}`, exerciseId, level: 'standard', sets: 2, reps: 10, restSeconds: 30,
  setsDone: 2, repsDone: 0, side: 0, skipped: false, ...over,
});

/** Day of December 2026, at noon UTC. */
export const at = (day: number) => `2026-12-${String(day).padStart(2, '0')}T12:00:00.000Z`;

export const log = (day: number, items: WorkoutItem[], over: Partial<WorkoutLog> = {}): WorkoutLog => ({
  id: `log-${day}`, planId: 'plan', phaseId: 'p1', sessionId: 's-a', occurrenceKey: `k-${day}`, title: 'Foundation A',
  startedAt: at(day), finishedAt: at(day), checkIn: 'good', short: false, status: 'done', items,
  rating: 'right', note: '', symptoms: [], ...over,
});
