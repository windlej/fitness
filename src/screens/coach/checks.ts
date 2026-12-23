// The build's content rules, run on the draft and reworded for people.
import { checkContent, parseExercises, parsePlan } from '../../data/schema';
import { estimateMinutes } from '../../domain/workout';
import type { Exercise, Plan } from '../../types';

export interface Place { phaseId: string; sessionId?: string; itemId?: string }
export interface Problem { text: string; place?: Place }

const nameOf = (exercises: Exercise[], id: string) => exercises.find((e) => e.id === id)?.name || id;

function plain(raw: string, plan: Plan, exercises: Exercise[]): string {
  let text = raw.replace(/^(plans\/)?[\w-]+\.json( > |: )?/, '');
  for (const item of plan.phases.flatMap((p) => p.sessions.flatMap((s) => s.items))) {
    text = text.replace(`> ${item.id}`, `> ${nameOf(exercises, item.exerciseId)}`);
  }
  for (const s of plan.phases.flatMap((p) => p.sessions)) text = text.replace(`> ${s.id}`, '> untitled session');
  return text
    .replace(/ > (name|title|focus): cannot be empty/, ': the $1 is empty')
    .replace(/uses '([\w-]+)', whose figure form is not checked yet\..*/, (_, id) => `uses ${nameOf(exercises, id)}, whose figure isn’t checked yet. Check it under Figures, take it out, or set the phase to draft.`)
    .replace(/uses '([\w-]+)'/, (_, id) => `uses ${nameOf(exercises, id)}`)
    .replace(/> items: needs at least 1 entries/, ': has no exercises yet')
    .replace(/> items: needs at least one item with .*/, ': keep at least one exercise in the 8-minute version')
    .replace(/> sessions: needs at least 1 entries/, ': has no sessions yet')
    .replace('startPhaseId', 'Starting phase')
    .replace('changeNote', 'Change note')
    .replace(/ > :/, ':')
    .replace(/ > /g, ', ')
    .replace(/ ,/g, ',')
    .replace(/ :/g, ':');
}

function locate(raw: string, plan: Plan): Place | undefined {
  const has = (label: string) => raw.includes(`> ${label} >`) || raw.includes(`> ${label}:`);
  const phase = plan.phases.find((p) => has(p.name || p.id));
  if (!phase) return undefined;
  const session = phase.sessions.find((s) => has(s.title || s.id));
  const item = session?.items.find((i) => has(i.id) || raw.includes(`'${i.exerciseId}'`));
  return { phaseId: phase.id, sessionId: session?.id, itemId: item?.id };
}

export function planProblems(plan: Plan, exercises: Exercise[]): Problem[] {
  // The change note is asked for at export, so an unwritten one is not a problem while editing.
  const candidate = { ...plan, changeNote: plan.changeNote.trim() || 'pending' };
  const parsed = parsePlan(candidate, 'main.json');
  const raw = [...(parsed.ok ? [] : parsed.problems), ...checkContent(exercises, [candidate])];
  return raw.map((r) => ({ text: plain(r, plan, exercises), place: locate(r, plan) }));
}

export function exerciseProblems(exercises: Exercise[]): string[] {
  const parsed = parseExercises(exercises);
  return parsed.ok ? [] : parsed.problems.map((p) => p.replace(/^exercises\.json( > |: )?/, '').replace(/ > /g, ', '));
}

export function minuteWarnings(plan: Plan, exercises: Exercise[]): Problem[] {
  return plan.phases.flatMap((phase) => phase.sessions.flatMap((s) => {
    const estimate = estimateMinutes(s.items, exercises);
    if (!s.items.length || Math.abs(estimate - s.minutes) <= 5) return [];
    return [{ text: `${phase.name}, ${s.title}: aims for ${s.minutes} minutes but works out to about ${estimate}.`, place: { phaseId: phase.id, sessionId: s.id } }];
  }));
}
