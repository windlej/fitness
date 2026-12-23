// Fetches the coach content. No zod here: the build already validated these files.
import type { Exercise, Plan } from '../types';

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}${path}`);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return (await response.json()) as T;
}

export async function loadContent(): Promise<{ exercises: Exercise[]; plan: Plan }> {
  try {
    const [exercises, index] = await Promise.all([
      getJson<Exercise[]>('data/exercises.json'),
      getJson<{ active: string; plans: string[] }>('data/plans/index.json'),
    ]);
    const plan = await getJson<Plan>(`data/plans/${index.active}`);
    if (!Array.isArray(exercises) || !Array.isArray(plan?.phases)) throw new Error('unexpected content');
    return { exercises, plan };
  } catch (cause) {
    throw new Error('Your plan could not load. Check your connection and try again.', { cause });
  }
}
