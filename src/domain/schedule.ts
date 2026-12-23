import type { Occurrence, Overlay, Phase, Plan, PlanPosition, WorkoutLog } from '../types';
import { addDays, daysBetween, mondayOf, toISODate } from './dates';

export function findPhase(plan: Plan, position: PlanPosition | null): Phase {
  const published = (id: string | undefined) => plan.phases.find((p) => p.id === id && p.status === 'published');
  return (
    published(position?.phaseId) ??
    published(plan.startPhaseId) ??
    plan.phases.find((p) => p.status === 'published') ??
    plan.phases[0]
  );
}

/** There is no "missed": a past session that was not done is simply still open. */
export function weekOccurrences(
  phase: Phase, overlay: Overlay | null, logs: WorkoutLog[], monday: string, today: string,
): Occurrence[] {
  return phase.sessions
    .map((session): Occurrence => {
      const key = `${monday}:${session.id}`;
      const usual = addDays(monday, session.day);
      const planned = overlay?.moves[key] ?? usual;
      const log = logs.find((l) => l.status === 'done' && l.occurrenceKey === key);
      const date = log ? toISODate(new Date(log.finishedAt)) : planned;
      return {
        key,
        sessionId: session.id,
        date,
        moved: planned !== usual,
        status: log ? 'done' : date === today ? 'today' : 'open',
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Expects occurrences sorted by date. */
export function nextOccurrence(occurrences: Occurrence[], today: string): Occurrence | null {
  const open = occurrences.filter((o) => o.status !== 'done');
  return (
    open.find((o) => o.date === today) ??
    open.find((o) => o.date < today) ??
    open.find((o) => o.date > today) ??
    null
  );
}

export function weekNumber(position: PlanPosition | null, today: string): number {
  if (!position) return 1;
  return Math.max(1, Math.floor(daysBetween(mondayOf(position.since), today) / 7) + 1);
}

/** The next phase, once she has done enough sessions and they felt manageable. Never calendar based. */
export function phaseReady(plan: Plan, phase: Phase, logs: WorkoutLog[]): Phase | null {
  const here = logs.filter((l) => l.phaseId === phase.id).sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  const done = here.filter((l) => l.status === 'done');
  // 60% of the suggested sessions, in whole numbers to avoid rounding surprises.
  const needed = Math.ceil((phase.weeks * phase.sessions.length * 3) / 5);
  if (done.length < Math.max(needed, 2)) return null;

  const lastTwo = done.slice(-2);
  const comfortable = lastTwo.every((l) => (l.rating === 'easy' || l.rating === 'right') && l.symptoms.length === 0);
  // A session she stopped early since then also means: not yet.
  const stoppedSince = here.some((l) => l.status === 'stopped' && l.finishedAt >= lastTwo[0].finishedAt);
  if (!comfortable || stoppedSince) return null;

  const index = plan.phases.findIndex((p) => p.id === phase.id);
  if (index < 0) return null;
  return plan.phases.slice(index + 1).find((p) => p.status === 'published') ?? null;
}
