import { describe, expect, it } from 'vitest';
import { makeBackup, parseBackup } from '../src/domain/backup';
import { goodForToday } from '../src/domain/library';
import { addOnce, clearWeekMoves, emptyOverlay, mergeSession, moveOccurrence, removeOnce, withOnce } from '../src/domain/merge';
import { item, library, phase, session } from './fixtures';

const base = session([item('i1', 'bridge')]);
const merged = () => mergeSession(base, null, library);

describe('added for one day', () => {
  const added = addOnce(emptyOverlay('plan'), '2026-12-23', item('mine-1', 'squat', { essential: false }));

  it('appears that day only, and not twice', () => {
    expect(withOnce(merged(), added, '2026-12-23', library).items.map((i) => i.exerciseId)).toEqual(['bridge', 'squat']);
    expect(withOnce(merged(), added, '2026-12-24', library).items).toHaveLength(1);
    const same = addOnce(emptyOverlay('plan'), '2026-12-23', item('mine-2', 'bridge'));
    expect(withOnce(merged(), same, '2026-12-23', library).items).toHaveLength(1);
  });

  it('can be taken off, and old days are dropped', () => {
    expect(removeOnce(added, '2026-12-23', ['mine-1']).once).toEqual({});
    expect(Object.keys(addOnce(added, '2026-12-24', item('mine-3', 'hold')).once!)).toEqual(['2026-12-24']);
  });

  it('survives a backup', () => {
    const settings = { theme: 'auto', sound: true, haptics: true, motion: 'auto', alwaysShowVideos: false, lastBackupAt: null, backupReminderDismissedAt: null, welcomeSeen: true } as const;
    const file = JSON.stringify(makeBackup({ logs: [], overlays: [added], decisions: [], position: null, settings }, 0));
    const read = parseBackup(file);
    expect(read.ok && read.backup.overlays[0].once).toEqual(added.once);
    expect(read.ok && read.backup.settings.welcomeSeen).toBe(true);
  });
});

describe('week moves', () => {
  it('clears one week and leaves the others', () => {
    const moved = moveOccurrence(moveOccurrence(emptyOverlay('plan'), '2026-12-21:s', '2026-12-22'), '2026-12-28:s', '2026-12-29');
    expect(Object.keys(clearWeekMoves(moved, '2026-12-21').moves)).toEqual(['2026-12-28:s']);
  });
});

describe('good for today', () => {
  const here = phase('p', { sessions: [session([item('a', 'bridge'), item('b', 'squat'), item('c', 'hold')])] });
  const picks = (todayIds: string[]) => goodForToday({
    exercises: library, phase: here, todayIds, tired: false, recent: [{ muscle: 'glutes', sets: 9 }],
  }).map((p) => p.exercise.id);

  it('puts what is not in today first, then the least worked', () => {
    expect(picks([])).toEqual(['hold', 'squat']);
    expect(picks(['hold'])).toEqual(['squat', 'bridge']);
  });
});
