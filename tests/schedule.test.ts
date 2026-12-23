import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, mondayOf, toISODate, weekday } from '../src/domain/dates';
import { findPhase, nextOccurrence, phaseReady, weekNumber, weekOccurrences } from '../src/domain/schedule';
import { emptyOverlay, moveOccurrence } from '../src/domain/merge';
import { at, done, item, log, phase, plan, session } from './fixtures';

describe('dates', () => {
  it('works across DST and year ends', () => {
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31);
    expect(weekday('2026-12-21')).toBe(0);
    expect(mondayOf('2026-12-27')).toBe('2026-12-21');
    expect(toISODate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

const p1 = phase('p1', {
  sessions: [0, 2, 4].map((day) => session([item('i', 'bridge')], { id: `s${day}`, day })),
});
const full = plan([p1, phase('p2', { status: 'draft' }), phase('p3')]);
const monday = '2026-12-21';
const today = '2026-12-23';
const week = (logs = [log(21, [], { occurrenceKey: `${monday}:s0` })], o = emptyOverlay('plan')) =>
  weekOccurrences(p1, o, logs, monday, today);

describe('schedule', () => {
  it('falls back to the start phase', () => {
    expect(findPhase(full, { phaseId: 'p2', since: monday }).id).toBe('p1');
    expect(findPhase(full, { phaseId: 'p3', since: monday }).id).toBe('p3');
    expect(findPhase(full, null).id).toBe('p1');
  });

  it('marks done, today and open, with moves and no missed state', () => {
    expect(week().map((o) => o.status)).toEqual(['done', 'today', 'open']);
    expect(week([]).map((o) => o.status)).toEqual(['open', 'today', 'open']);
    const moved = week([], moveOccurrence(emptyOverlay('plan'), `${monday}:s4`, '2026-12-22'));
    expect(moved.map((o) => [o.sessionId, o.date, o.moved])).toEqual([
      ['s0', '2026-12-21', false], ['s4', '2026-12-22', true], ['s2', '2026-12-23', false],
    ]);
  });

  it('picks today, then an earlier open one, then the next', () => {
    expect(nextOccurrence(week([]), today)!.sessionId).toBe('s2');
    const todayDone = [log(23, [], { occurrenceKey: `${monday}:s2` })];
    expect(nextOccurrence(week(todayDone), today)!.sessionId).toBe('s0');
    todayDone.push(log(21, [], { occurrenceKey: `${monday}:s0` }));
    expect(nextOccurrence(week(todayDone), today)!.sessionId).toBe('s4');
    todayDone.push(log(22, [], { occurrenceKey: `${monday}:s4` }));
    expect(nextOccurrence(week(todayDone), today)).toBeNull();
  });

  it('counts weeks from the Monday she started', () => {
    expect(weekNumber({ phaseId: 'p1', since: '2026-12-17' }, today)).toBe(2);
    expect(weekNumber(null, today)).toBe(1);
  });

  it('readies the next published phase by sessions and feel', () => {
    // 2 weeks x 3 sessions x 0.6, rounded up = 4
    const logs = [1, 2, 3, 4].map((d) => log(d, [done('bridge')]));
    expect(phaseReady(full, p1, logs)?.id).toBe('p3');
    expect(phaseReady(full, p1, logs.slice(1))).toBeNull();
    expect(phaseReady(full, p1, [...logs, log(5, [], { rating: 'hard' })])).toBeNull();
    const symptoms = [{ at: at(4), id: 'x', exerciseId: null, severity: 'provider' as const }];
    expect(phaseReady(full, p1, [...logs.slice(0, 3), log(4, [], { symptoms })])).toBeNull();
    expect(phaseReady(full, p1, [...logs, log(5, [], { status: 'stopped' })])).toBeNull();
  });
});
