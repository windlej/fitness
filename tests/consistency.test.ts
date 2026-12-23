import { describe, expect, it } from 'vitest';
import { consistencyLine, heatWeeks, sessionsThisMonth, weeksInMotion } from '../src/domain/consistency';
import { emptyOverlay } from '../src/domain/merge';
import { item, log, phase, plan, session } from './fixtures';

// December 2026: the 21st is a Monday.
const today = '2026-12-23';
const p1 = phase('p1', {
  sessions: [0, 2, 4].map((day) => session([item('i', 'bridge')], { id: `s${day}`, day, title: `Day ${day}` })),
});
const line = (logs: ReturnType<typeof log>[]) => consistencyLine({ logs, phase: p1, overlay: emptyOverlay('plan'), today });
const grid = (logs: ReturnType<typeof log>[]) =>
  heatWeeks({ plan: plan([p1]), position: null, overlay: emptyOverlay('plan'), logs, today });

describe('consistency', () => {
  it('counts finished sessions in the calendar month', () => {
    const logs = [log(1, []), log(21, []), log(22, [], { status: 'stopped' })];
    expect(sessionsThisMonth(logs, today)).toBe(2);
    expect(sessionsThisMonth(logs, '2027-01-02')).toBe(0);
  });

  it('keeps weeks in motion while this week is still open', () => {
    expect(weeksInMotion([log(8, []), log(15, [])], today)).toBe(2);
    expect(weeksInMotion([log(8, []), log(15, []), log(21, [], { status: 'stopped' })], today)).toBe(3);
    expect(weeksInMotion([log(8, [])], today)).toBe(0);
  });

  it('picks the line that fits', () => {
    expect(line([])).toMatch('Your story');
    expect(line([log(1, [])])).toMatch('Welcome back');
    expect(line([log(21, [])])).toMatch('You’ve begun');
    expect(line([log(18, []), log(21, [], { status: 'stopped' })])).toMatch('listened');
    expect(line([0, 2, 4].map((d) => log(21 + d / 2, [], { occurrenceKey: `2026-12-21:s${d}` })))).toMatch('A full week');
    expect(line([log(18, [], { short: true }), log(21, [], { checkIn: 'tired' })])).toMatch('Short sessions');
    expect(line([log(21, []), log(22, [])])).toMatch('steady rhythm');
    expect(line([log(14, []), log(21, [])])).toMatch('Every session');
  });

  it('shows four weeks at first and never more than eight', () => {
    expect(grid([])).toHaveLength(4);
    expect(grid([log(21, [])])).toHaveLength(4);
    const long = grid([log(1, [], { id: 'old', finishedAt: '2026-09-01T12:00:00.000Z' })]);
    expect(long).toHaveLength(8);
    expect(long.at(-1)!.monday).toBe('2026-12-21');
  });

  it('leaves days before the start and days to come blank', () => {
    const weeks = grid([log(16, [], { occurrenceKey: '2026-12-14:s2' })]);
    expect(weeks.at(-2)!.days.map((d) => d.state)).toEqual(['blank', 'blank', 'done', 'rest', 'open', 'rest', 'rest']);
    expect(weeks.at(-1)!.days.map((d) => d.state)).toEqual(['open', 'rest', 'today', 'blank', 'blank', 'blank', 'blank']);
    expect(weeks.at(-1)!.days[0].titles).toEqual(['Day 0']);
  });

  it('shows a stopped session as its own state', () => {
    const weeks = grid([log(21, [], { status: 'stopped' })]);
    expect(weeks.at(-1)!.days[0]).toMatchObject({ state: 'stopped', titles: ['Foundation A'] });
  });
});
