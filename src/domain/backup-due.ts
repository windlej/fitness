// Kept apart from backup.ts so the main bundle never loads the schema library.
import type { Settings, WorkoutLog } from '../types';
import { sessionsDone } from './stats';

const MONTH_MS = 30 * 86_400_000;

export function mergeLogs(mine: WorkoutLog[], theirs: WorkoutLog[]): WorkoutLog[] {
  const byId = new Map<string, WorkoutLog>();
  for (const l of [...theirs, ...mine]) byId.set(l.id, l);
  return [...byId.values()].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
}

export function backupDue(settings: Settings, logs: WorkoutLog[], now: string): boolean {
  if (sessionsDone(logs) < 3) return false;
  const at = Date.parse(now);
  const dismissed = settings.backupReminderDismissedAt;
  if (dismissed && at - Date.parse(dismissed) < MONTH_MS) return false;
  const since = settings.lastBackupAt ?? logs.map((l) => l.startedAt).sort()[0];
  return at - Date.parse(since) >= MONTH_MS;
}
