import { describe, expect, it } from 'vitest';
import { backupDue, mergeLogs } from '../src/domain/backup-due';
import { makeBackup, parseBackup } from '../src/domain/backup';
import { shareSummary } from '../src/domain/share';
import { muscleBalance, progressions, sessionsDone } from '../src/domain/stats';
import type { ProgressDecision, Settings } from '../src/types';
import { at, done, library, log } from './fixtures';

const settings: Settings = {
  theme: 'auto', sound: true, haptics: true, motion: 'auto', alwaysShowVideos: false,
  lastBackupAt: null, backupReminderDismissedAt: null,
};
const decisions: ProgressDecision[] = [
  { id: 'd', exerciseId: 'bridge', from: 'standard', to: 'harder', answer: 'accepted', at: at(22) },
];
const logs = [
  log(21, [done('bridge')], { note: 'SECRET-NOTE' }),
  log(22, [done('squat')], {
    status: 'stopped', rating: null,
    symptoms: [{ at: at(22), id: 'pelvic-heaviness', exerciseId: 'squat', severity: 'provider' }],
  }),
];

describe('backup', () => {
  const made = makeBackup(
    { logs, overlays: [{ planId: 'plan', sessions: {}, moves: { k: '2026-12-24' } }], decisions, position: null, settings },
    at(23),
  );

  it('round trips and strips unknown keys', () => {
    const result = parseBackup(JSON.stringify({ ...made, extra: 1, settings: { ...settings, junk: true } }));
    expect(result).toEqual({ ok: true, backup: made });
  });

  it.each([
    ['bad JSON', '{oops', "This file isn't a fitness backup."],
    ['null', 'null', "This file isn't a fitness backup."],
    ['another app', '{"app":"other"}', "This file isn't a fitness backup."],
    ['a newer version', JSON.stringify({ ...made, backupVersion: 2 }), 'This backup was made by a newer version of the app.'],
    ['damaged data', JSON.stringify({ ...made, logs: [{}] }), 'This backup is damaged or incomplete, so nothing was changed.'],
  ])('rejects %s', (_name, text, reason) => {
    expect(parseBackup(text)).toEqual({ ok: false, reason });
  });

  it('merges logs without duplicates, hers winning', () => {
    const theirs = [log(21, [], { note: 'old' }), log(20, []), log(20, [])];
    const merged = mergeLogs(logs, theirs);
    expect(merged.map((l) => l.id)).toEqual(['log-20', 'log-21', 'log-22']);
    expect(merged[1].note).toBe('SECRET-NOTE');
  });

  it('reminds monthly after three sessions', () => {
    const three = [1, 2, 3].map((d) => log(d, []));
    const later = '2027-01-05T12:00:00.000Z';
    expect(backupDue(settings, three, later)).toBe(true);
    expect(backupDue(settings, three.slice(1), later)).toBe(false);
    expect(backupDue(settings, three, at(23))).toBe(false);
    expect(backupDue({ ...settings, lastBackupAt: at(23) }, three, later)).toBe(false);
    expect(backupDue({ ...settings, backupReminderDismissedAt: at(23) }, three, later)).toBe(false);
  });
});

describe('share summary', () => {
  const share = (includeNotes: boolean, includeSymptoms: boolean) =>
    shareSummary({ logs, exercises: library, decisions, today: '2026-12-23', includeNotes, includeSymptoms });

  it('leaves out notes and symptoms without hinting at them', () => {
    const text = share(false, false);
    expect(text).toContain('Sessions completed: 1');
    expect(text).toContain('felt about right');
    expect(text).toContain('moved up to hard bridge');
    expect(text).toContain('Most worked: glutes');
    expect(text).not.toMatch(/secret|note|symptom|heaviness|stopped|provider|early|—/i);
  });

  it('includes each only when asked', () => {
    expect(share(true, false)).toContain('SECRET-NOTE');
    expect(share(true, false)).not.toMatch(/heaviness|stopped/);
    expect(share(false, true)).toContain('pelvic heaviness during Squat');
    expect(share(false, true)).not.toContain('SECRET-NOTE');
  });

  it('only covers the last 7 days', () => {
    const text = shareSummary({ logs: [log(10, [])], exercises: library, decisions: [], today: '2026-12-23', includeNotes: true, includeSymptoms: true });
    expect(text).toContain('Sessions completed: 0');
  });
});

describe('stats', () => {
  it('counts sessions, sets per muscle and progressions', () => {
    expect(sessionsDone(logs)).toBe(1);
    expect(muscleBalance(logs, library).slice(0, 2)).toEqual([{ muscle: 'glutes', sets: 4 }, { muscle: 'quads', sets: 2 }]);
    expect(muscleBalance([], library)).toHaveLength(12);
    expect(progressions(decisions, library)).toEqual([{ at: at(22), name: 'Bridge', text: 'Moved up to hard bridge', before: 'Bridge', after: 'Hard bridge', up: true }]);
  });
});
