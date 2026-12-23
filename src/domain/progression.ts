// Suggestions come from what she did and how it felt. Never from calendar time.
import type { Exercise, Level, ProgressDecision, WorkoutItem, WorkoutLog } from '../types';

export interface Suggestion { exerciseId: string; from: Level; to: Level; name: string; how: string }

const RANK: Record<Level, number> = { easier: 0, standard: 1, harder: 2 };

const oldestFirst = (logs: WorkoutLog[]) => [...logs].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
const itemsFor = (log: WorkoutLog, exerciseId: string) => log.items.filter((i) => i.exerciseId === exerciseId);
const worked = (i: WorkoutItem) => i.setsDone > 0 || i.repsDone > 0 || i.side === 1;

export function currentLevel(exerciseId: string, decisions: ProgressDecision[], logs: WorkoutLog[]): Level {
  const accepted = decisions
    .filter((d) => d.exerciseId === exerciseId && d.answer === 'accepted')
    .sort((a, b) => a.at.localeCompare(b.at))
    .at(-1);
  // Only items she actually started say anything about her level.
  const log = oldestFirst(logs).filter((l) => itemsFor(l, exerciseId).some(worked)).at(-1);
  const logged = log && itemsFor(log, exerciseId).filter(worked).at(-1)!.level;

  if (!accepted) return logged ?? 'standard';
  if (log && logged && log.finishedAt > accepted.at && RANK[logged] < RANK[accepted.to]) return logged;
  return accepted.to;
}

export function suggestHarder(exercises: Exercise[], logs: WorkoutLog[], decisions: ProgressDecision[]): Suggestion[] {
  const sorted = oldestFirst(logs);
  const latest = sorted.filter((l) => l.status === 'done').at(-1);
  if (!latest) return [];

  const result: Suggestion[] = [];
  for (const id of new Set(latest.items.map((i) => i.exerciseId))) {
    const exercise = exercises.find((e) => e.id === id);
    if (!exercise) continue;

    const from = currentLevel(id, decisions, sorted);
    const to: Level | null = from === 'easier' ? 'standard' : from === 'standard' && exercise.harder ? 'harder' : null;
    if (!to) continue;
    const target = to === 'harder' ? exercise.harder! : exercise;
    if (target.impact || target.coreLoad === 'high') continue;

    const lastTwo = sorted.filter((l) => itemsFor(l, id).length > 0).slice(-2);
    const qualifies = (log: WorkoutLog) =>
      log.status === 'done' &&
      (log.rating === 'easy' || log.rating === 'right') &&
      log.symptoms.length === 0 &&
      itemsFor(log, id).every((i) => !i.skipped && i.setsDone >= i.sets && i.level === from);
    if (lastTwo.length < 2 || !lastTwo.every(qualifies)) continue;

    // After any answer on this step, wait for two new sessions.
    const answered = decisions.some(
      (d) => d.exerciseId === id && d.from === from && d.to === to && lastTwo[0].finishedAt <= d.at,
    );
    if (!answered) result.push(suggestion(exercise, from, to));
  }
  return result;
}

export function suggestEasier(exercises: Exercise[], logs: WorkoutLog[]): Suggestion[] {
  const latest = oldestFirst(logs).at(-1);
  if (!latest) return [];

  const result = new Map<string, Suggestion>();
  for (const item of latest.items) {
    const exercise = exercises.find((e) => e.id === item.exerciseId);
    if (!exercise || item.level === 'easier') continue;
    const flagged = latest.symptoms.some((s) => s.exerciseId === exercise.id);
    // A hard session is about the strength work. Easier breathing would not help with that.
    if (!flagged && !(latest.rating === 'hard' && worked(item) && exercise.pattern !== 'breath')) continue;
    result.set(exercise.id, suggestion(exercise, item.level, item.level === 'harder' ? 'standard' : 'easier'));
  }
  return [...result.values()];
}

function suggestion(exercise: Exercise, from: Level, to: Level): Suggestion {
  const variation = to === 'standard' ? null : exercise[to]!;
  return {
    exerciseId: exercise.id,
    from,
    to,
    name: variation?.name ?? exercise.name,
    how: variation?.how ?? 'Do the standard version, as written.',
  };
}
