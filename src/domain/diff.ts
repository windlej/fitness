// What the coach changed between two published versions, in her words.
import type { Exercise, Phase, Plan, Session, SessionItem } from '../types';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function diffPlans(prev: Plan, next: Plan, exercises: Exercise[]): string[] {
  const names = new Map(exercises.map((e) => [e.id, e.name]));
  const name = (id: string) => names.get(id) ?? id;
  const lines: string[] = [];

  for (const phase of next.phases) {
    if (phase.status !== 'published') continue;
    const before = prev.phases.find((p) => p.id === phase.id);
    if (before?.status !== 'published') lines.push(`${phase.name} is ready`);
    else lines.push(...diffPhase(before, phase, name));
  }
  for (const phase of prev.phases) {
    const stillThere = next.phases.some((p) => p.id === phase.id && p.status === 'published');
    if (phase.status === 'published' && !stillThere) lines.push(`${phase.name} is paused for now`);
  }
  return lines;
}

function diffPhase(prev: Phase, next: Phase, name: (id: string) => string): string[] {
  const lines: string[] = [];
  for (const session of next.sessions) {
    const before = prev.sessions.find((s) => s.id === session.id);
    if (!before) lines.push(`New session: ${session.title}`);
    else lines.push(...diffSession(before, session, name));
  }
  for (const session of prev.sessions) {
    if (!next.sessions.some((s) => s.id === session.id)) lines.push(`${session.title} is no longer in the plan`);
  }
  return lines;
}

function diffSession(prev: Session, next: Session, name: (id: string) => string): string[] {
  const lines: string[] = [];
  const at = next.title;
  if (prev.title !== next.title) lines.push(`${prev.title} is now called ${next.title}`);
  if (prev.day !== next.day) lines.push(`${at}: now suggested for ${DAYS[next.day]}`);

  for (const item of next.items) {
    const before = prev.items.find((i) => i.id === item.id);
    if (!before) lines.push(`${at}: added ${name(item.exerciseId)}`);
    else if (before.exerciseId !== item.exerciseId) {
      lines.push(`${at}: ${name(item.exerciseId)} replaces ${name(before.exerciseId)}`);
    } else {
      if (amount(before) !== amount(item)) lines.push(`${at}: ${name(item.exerciseId)} is now ${amount(item)}`);
      if (before.restSeconds !== item.restSeconds) {
        lines.push(`${at}: ${name(item.exerciseId)} now has ${item.restSeconds} seconds rest`);
      }
    }
  }
  for (const item of prev.items) {
    if (!next.items.some((i) => i.id === item.id)) lines.push(`${at}: removed ${name(item.exerciseId)}`);
  }

  const shared = (a: Session, b: Session) => a.items.map((i) => i.id).filter((id) => b.items.some((j) => j.id === id));
  if (shared(prev, next).join() !== shared(next, prev).join()) lines.push(`${at}: the order changed`);
  return lines;
}

function amount(item: SessionItem): string {
  const sets = `${item.sets} ${item.sets === 1 ? 'set' : 'sets'}`;
  return item.seconds !== undefined ? `${sets} of ${item.seconds} seconds` : `${sets} of ${item.reps}`;
}
