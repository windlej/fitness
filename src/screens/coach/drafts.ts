// The coach's working copies, kept in localStorage. A draft exists only once something is edited,
// so an untouched editor always follows the published files.
import { useSyncExternalStore } from 'react';
import type { Exercise, Plan } from '../../types';

function draftStore<T>(key: string, looksRight: (value: unknown) => boolean) {
  const read = (): T | null => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
      return looksRight(value) ? (value as T) : null;
    } catch {
      return null;
    }
  };
  let draft = read();
  const listeners = new Set<() => void>();
  const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
  return {
    use: () => useSyncExternalStore(subscribe, () => draft),
    set(value: T | null) {
      draft = value;
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(value));
      } catch { /* Storage full or blocked: the draft still lives until the tab closes. */ }
      listeners.forEach((l) => l());
    },
  };
}

export const planDraft = draftStore<Plan>('fitness-coach-draft', (v) => {
  const p = v as Plan | null;
  return !!p && Array.isArray(p.phases) && p.phases.length > 0
    && p.phases.every((f) => Array.isArray(f.sessions) && f.sessions.every((s) => Array.isArray(s.items)));
});

export const exerciseDraft = draftStore<Exercise[]>('fitness-coach-exercises', (v) =>
  Array.isArray(v) && v.length > 0 && v.every((e) => e && Array.isArray(e.cues) && Array.isArray(e.muscles) && e.easier && e.dose));

/** A new id that was never used. The random tail stops a removed id from coming back, which would pick up her old edits. */
export function newId(base: string, taken: Set<string>): string {
  const slug = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').replace(/^mine-/, '') || 'new';
  let id: string;
  do id = `${slug}-${Math.random().toString(36).slice(2, 6).padEnd(4, '0')}`;
  while (taken.has(id));
  taken.add(id);
  return id;
}

export function planIds(...plans: Plan[]): Set<string> {
  return new Set(plans.flatMap((p) => p.phases.flatMap((f) => [
    f.id, ...f.sessions.flatMap((s) => [s.id, ...s.items.map((i) => i.id)]),
  ])));
}

export function moved<T>(list: T[], from: number, by: number): T[] {
  const to = from + by;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
