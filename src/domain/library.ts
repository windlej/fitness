// What the library says about a move, worked out from the coach's files.
import type { Exercise, Muscle, Phase, Plan } from '../types';
import { estimateMinutes } from './workout';

export type MoveLevel = 'Gentle' | 'Foundational' | 'Progressing';

/** From the first phase that uses the move, so the coach has nothing extra to fill in. */
export function moveLevel(plan: Plan, exerciseId: string): MoveLevel | null {
  const first = plan.phases.findIndex((p) => p.sessions.some((s) => s.items.some((i) => i.exerciseId === exerciseId)));
  return first < 0 ? null : first === 0 ? 'Gentle' : first === 1 ? 'Foundational' : 'Progressing';
}

export const moveMinutes = (e: Exercise) => estimateMinutes([{ exerciseId: e.id, ...e.dose }], [e]);

/** Why she can't add it herself, or null when she can. */
export function whyNotAddable(e: Exercise): string | null {
  if (!e.formChecked) return 'Your coach is still checking this one, so it can’t go in a plan yet.';
  if (e.impact || e.coreLoad === 'high') return 'Only your coach can add this one to a session.';
  return null;
}

export interface Pick { exercise: Exercise; inToday: boolean }

/** Up to two moves from where she is: ones not already in today first, then the areas worked least lately. */
export function goodForToday(p: {
  exercises: Exercise[]; phase: Phase; todayIds: string[]; recent: { muscle: Muscle; sets: number }[]; tired: boolean;
}): Pick[] {
  const inPhase = new Set(p.phase.sessions.flatMap((s) => s.items.map((i) => i.exerciseId)));
  const sets = new Map(p.recent.map((r) => [r.muscle, r.sets]));
  const lately = (e: Exercise) => e.muscles.reduce((sum, m) => sum + (sets.get(m) ?? 0), 0) / Math.max(1, e.muscles.length);
  return p.exercises
    .filter((e) => inPhase.has(e.id) && !whyNotAddable(e) && (!p.tired || e.coreLoad === 'low'))
    .map((exercise) => ({ exercise, inToday: p.todayIds.includes(exercise.id) }))
    .sort((a, b) => Number(a.inToday) - Number(b.inToday) || lately(a.exercise) - lately(b.exercise))
    .slice(0, 2);
}
