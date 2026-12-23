import { MUSCLES } from '../types';
import type { Exercise, Muscle, Phase, ProgressDecision, Rating, WorkoutLog } from '../types';

export function sessionsDone(logs: WorkoutLog[]): number {
  return logs.filter((l) => l.status === 'done').length;
}

function balance(entries: { exerciseId: string; sets: number }[], exercises: Exercise[]) {
  const totals = new Map<Muscle, number>(MUSCLES.map((m) => [m, 0]));
  for (const entry of entries) {
    for (const muscle of exercises.find((e) => e.id === entry.exerciseId)?.muscles ?? []) {
      totals.set(muscle, totals.get(muscle)! + entry.sets);
    }
  }
  return [...totals].map(([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets);
}

/** Finished sets, including sessions she stopped early. */
export function muscleBalance(logs: WorkoutLog[], exercises: Exercise[]): { muscle: Muscle; sets: number }[] {
  return balance(logs.flatMap((l) => l.items.map((i) => ({ exerciseId: i.exerciseId, sets: i.setsDone }))), exercises);
}

/** Planned sets for one week of this phase. */
export function planBalance(phase: Phase, exercises: Exercise[]): { muscle: Muscle; sets: number }[] {
  return balance(phase.sessions.flatMap((s) => s.items), exercises);
}

const RANK = { easier: 0, standard: 1, harder: 2 };

export function progressions(
  decisions: ProgressDecision[], exercises: Exercise[],
): { at: string; name: string; text: string; before: string; after: string; up: boolean }[] {
  return decisions
    .filter((d) => d.answer === 'accepted')
    .sort((a, b) => b.at.localeCompare(a.at))
    .flatMap((d) => {
      const exercise = exercises.find((e) => e.id === d.exerciseId);
      if (!exercise) return [];
      const named = (level: typeof d.to) => (level === 'standard' ? exercise.name : (exercise[level]?.name ?? `the ${level} version`));
      const version = d.to === 'standard' ? 'the standard version' : named(d.to);
      const up = RANK[d.to] > RANK[d.from];
      const text = `${up ? 'Moved up to' : 'Chose'} ${version.charAt(0).toLowerCase()}${version.slice(1)}`;
      return [{ at: d.at, name: exercise.name, text, before: named(d.from), after: named(d.to), up }];
    });
}

export function notes(logs: WorkoutLog[]): { at: string; title: string; note: string; rating: Rating | null }[] {
  return logs
    .filter((l) => l.note.trim())
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
    .map((l) => ({ at: l.finishedAt, title: l.title, note: l.note.trim(), rating: l.rating }));
}
