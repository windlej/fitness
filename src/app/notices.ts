import { backupDue } from '../domain/backup-due';
import { phaseReady } from '../domain/schedule';
import type { Phase } from '../types';
import { phaseOf, type AppState } from './store';

export type NoticeKind = { kind: 'plan'; changes: string[]; note: string } | { kind: 'phase'; phase: Phase } | { kind: 'backup' };

/** At most one quiet notice on Today, in order of usefulness. */
export function decideNotice(s: AppState, today: string): NoticeKind | null {
  if (s.planNews.length) return { kind: 'plan', changes: s.planNews, note: s.plan.changeNote };
  const ready = phaseReady(s.plan, phaseOf(s), s.logs);
  if (ready) return { kind: 'phase', phase: ready };
  if (backupDue(s.settings, s.logs, `${today}T12:00:00`)) return { kind: 'backup' };
  return null;
}
