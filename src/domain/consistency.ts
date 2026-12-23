// How steady she has been, in gentle terms. Nothing here counts what she did not do against her.
import type { Overlay, Phase, Plan, PlanPosition, WorkoutLog } from '../types';
import { addDays, daysBetween, mondayOf, toISODate } from './dates';
import { findPhase, weekOccurrences } from './schedule';

const logDate = (l: WorkoutLog) => toISODate(new Date(l.finishedAt));

export function sessionsThisMonth(logs: WorkoutLog[], today: string): number {
  const month = today.slice(0, 7);
  return logs.filter((l) => l.status === 'done' && logDate(l).startsWith(month)).length;
}

/** Weeks in a row with a session, stopped ones included. The week still running never breaks it. */
export function weeksInMotion(logs: WorkoutLog[], today: string): number {
  const weeks = new Set(logs.map((l) => mondayOf(logDate(l))));
  let monday = mondayOf(today);
  if (!weeks.has(monday)) monday = addDays(monday, -7);
  let count = 0;
  for (; weeks.has(monday); monday = addDays(monday, -7)) count++;
  return count;
}

export function consistencyLine(p: {
  logs: WorkoutLog[]; phase: Phase; overlay: Overlay | null; today: string;
}): string {
  const { logs, phase, overlay, today } = p;
  const sorted = [...logs].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  const last = sorted.at(-1);
  if (!last) return 'Your story starts with one session, whenever you’re ready.';
  if (daysBetween(logDate(last), today) >= 14) return 'Welcome back. Start as gently as you like.';
  if (logs.length === 1 && last.status === 'done') return 'You’ve begun. That’s often the hardest part.';
  if (last.status === 'stopped') return 'You listened to your body. That counts.';

  const monday = mondayOf(today);
  const week = weekOccurrences(phase, overlay, logs, monday, today);
  if (week.length && week.every((o) => o.status === 'done')) return 'A full week. Rest is part of it too.';

  const lately = logs.filter((l) => daysBetween(logDate(l), today) < 14);
  const gentle = lately.filter((l) => l.short || l.checkIn === 'tired').length;
  if (lately.length >= 2 && gentle * 2 > lately.length) return 'Short sessions on tired days still add up.';

  const thisWeek = logs.filter((l) => l.status === 'done' && mondayOf(logDate(l)) === monday).length;
  return thisWeek >= 2 ? 'A steady rhythm this week.' : 'Every session is one you gave yourself.';
}

/** blank is a day before she began, or one still to come. */
export type HeatState = 'done' | 'stopped' | 'rest' | 'open' | 'today' | 'blank';
export interface HeatDay { date: string; state: HeatState; titles: string[] }
export interface HeatWeek { monday: string; days: HeatDay[] }

/** The last four to eight weeks, oldest first, ending with this one. */
export function heatWeeks(p: {
  plan: Plan; position: PlanPosition | null; overlay: Overlay | null; logs: WorkoutLog[]; today: string;
}): HeatWeek[] {
  const { plan, position, overlay, logs, today } = p;
  const sorted = [...logs].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  const first = sorted.length ? logDate(sorted[0]) : null;
  const thisMonday = mondayOf(today);
  const span = first ? daysBetween(mondayOf(first), thisMonday) / 7 + 1 : 1;
  const count = Math.min(8, Math.max(4, span));
  const current = findPhase(plan, position);

  // Where she was that week: the current phase since she moved to it, otherwise what she was logging then.
  const phaseFor = (monday: string): Phase => {
    if (position && monday >= mondayOf(position.since)) return current;
    const sunday = addDays(monday, 6);
    const then = sorted.filter((l) => logDate(l) <= sunday).at(-1);
    return plan.phases.find((x) => x.id === then?.phaseId) ?? current;
  };

  return Array.from({ length: count }, (_, w) => {
    const monday = addDays(thisMonday, (w - count + 1) * 7);
    const phase = phaseFor(monday);
    const planned = weekOccurrences(phase, overlay, logs, monday, today).filter((o) => o.status !== 'done');
    const days = Array.from({ length: 7 }, (_, d): HeatDay => {
      const date = addDays(monday, d);
      if (!first || date < first || date > today) return { date, state: 'blank', titles: [] };
      const here = sorted.filter((l) => logDate(l) === date);
      if (here.length) {
        const state = here.some((l) => l.status === 'done') ? 'done' : 'stopped';
        return { date, state, titles: here.map((l) => l.title) };
      }
      const titles = planned.filter((o) => o.date === date).map((o) => phase.sessions.find((s) => s.id === o.sessionId)!.title);
      if (!titles.length) return { date, state: 'rest', titles };
      return { date, state: date === today ? 'today' : 'open', titles };
    });
    return { monday, days };
  });
}
