import { z } from 'zod';
import type { Backup } from '../types';

const BACKUP_VERSION = 1;
const NOT_OURS = "This file isn't a fitness backup.";

export function makeBackup(
  parts: Omit<Backup, 'app' | 'backupVersion' | 'exportedAt'>, now: string | number,
): Backup {
  return { ...parts, app: 'fitness', backupVersion: BACKUP_VERSION, exportedAt: new Date(now).toISOString() };
}

/* ---------- Reading a file ---------- */

// z.object drops unknown keys.
const num = z.number().int().nonnegative();
const level = z.enum(['easier', 'standard', 'harder']);
const amounts = { reps: num.optional(), seconds: num.optional() };

const sessionItem = z.object({
  id: z.string(), exerciseId: z.string(), essential: z.boolean(), sets: num, restSeconds: num, ...amounts,
});
const itemPatch = z.object({
  exerciseId: z.string().optional(), sets: num.optional(), restSeconds: num.optional(), ...amounts,
  level: level.optional(), removed: z.boolean().optional(), moved: z.boolean().optional(),
});
const overlay = z.object({
  planId: z.string(),
  sessions: z.record(z.string(), z.object({
    items: z.record(z.string(), itemPatch), added: z.array(sessionItem), order: z.array(z.string()).nullable(),
  })),
  moves: z.record(z.string(), z.string()),
  once: z.record(z.string(), z.array(sessionItem)).optional(),
});
const workoutItem = z.object({
  itemId: z.string(), exerciseId: z.string(), level, sets: num, restSeconds: num, ...amounts,
  setsDone: num, repsDone: num, side: z.union([z.literal(0), z.literal(1)]), skipped: z.boolean(),
});
const log = z.object({
  id: z.string(), planId: z.string(), phaseId: z.string(), sessionId: z.string(), occurrenceKey: z.string(),
  title: z.string(), startedAt: z.string(), finishedAt: z.string(), checkIn: z.enum(['good', 'tired']),
  short: z.boolean(), status: z.enum(['done', 'stopped']), items: z.array(workoutItem),
  rating: z.enum(['easy', 'right', 'hard']).nullable(), note: z.string(),
  symptoms: z.array(z.object({
    at: z.string(), id: z.string(), exerciseId: z.string().nullable(),
    severity: z.enum(['provider', 'emergency', 'doming']),
  })),
});
const backup: z.ZodType<Backup> = z.object({
  app: z.literal('fitness'),
  backupVersion: z.literal(BACKUP_VERSION),
  exportedAt: z.string(),
  logs: z.array(log),
  overlays: z.array(overlay),
  decisions: z.array(z.object({
    id: z.string(), exerciseId: z.string(), from: level, to: level,
    answer: z.enum(['accepted', 'declined']), at: z.string(),
  })),
  position: z.object({ phaseId: z.string(), since: z.string() }).nullable(),
  settings: z.object({
    theme: z.enum(['auto', 'day', 'evening']), sound: z.boolean(), haptics: z.boolean(),
    motion: z.enum(['auto', 'reduced']), alwaysShowVideos: z.boolean(),
    lastBackupAt: z.string().nullable(), backupReminderDismissedAt: z.string().nullable(),
    welcomeSeen: z.boolean().optional(),
  }),
});

export function parseBackup(text: string): { ok: true; backup: Backup } | { ok: false; reason: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: NOT_OURS };
  }
  const head = data as { app?: unknown; backupVersion?: unknown } | null;
  if (head?.app !== 'fitness') return { ok: false, reason: NOT_OURS };
  if (typeof head.backupVersion === 'number' && head.backupVersion > BACKUP_VERSION) {
    return { ok: false, reason: 'This backup was made by a newer version of the app.' };
  }
  const parsed = backup.safeParse(data);
  return parsed.success
    ? { ok: true, backup: parsed.data }
    : { ok: false, reason: 'This backup is damaged or incomplete, so nothing was changed.' };
}
