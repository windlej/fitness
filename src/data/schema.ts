// Rules for the coach content in /public/data. Used at build time by
// scripts/validate-data.ts and in the browser by the coach editor.
// The athlete's loader (load.ts) does not import this file.
import { z } from 'zod';
import {
  EQUIPMENT, FIGURES, MUSCLES, PATTERNS, POSITIONS,
  type Exercise, type Plan,
} from '../types';

const text = z.string().trim().min(1);
const kebab = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be lower-case words joined by hyphens, like "glute-bridge"');
const int = (min: number, max: number) => z.number().int().min(min).max(max);
const coreLoad = z.enum(['low', 'medium', 'high']);

const doseShape = {
  sets: int(1, 6),
  reps: int(1, 30).optional(),
  seconds: int(5, 120).optional(),
  restSeconds: int(0, 180),
};
const oneOfRepsOrSeconds = (d: { reps?: number; seconds?: number }, ctx: z.RefinementCtx) => {
  if ((d.reps === undefined) === (d.seconds === undefined)) {
    ctx.addIssue({ code: 'custom', message: 'needs exactly one of "reps" or "seconds"' });
  }
};

/** Adds a problem for every id that appears more than once. */
function unique(ctx: z.RefinementCtx, kind: string, entries: { id: string; path: (string | number)[] }[]) {
  const seen = new Set<string>();
  for (const { id, path } of entries) {
    if (seen.has(id)) ctx.addIssue({ code: 'custom', path, message: `${kind} id "${id}" is used more than once` });
    seen.add(id);
  }
}

const doseSchema = z.strictObject(doseShape).superRefine(oneOfRepsOrSeconds);

const variationSchema = z.strictObject({
  name: text,
  how: text,
  range: z.number().min(0.3).max(1).optional(),
  impact: z.boolean(),
  coreLoad,
});

const videoSchema = z.strictObject({
  youtubeId: z.string().regex(/^[\w-]{11}$/, 'must be the 11-character YouTube video id'),
  title: text,
  channel: text,
  start: z.number().int().min(0),
  end: z.number().int().min(0).nullable(),
}).superRefine((v, ctx) => {
  if (v.end !== null && v.end <= v.start) ctx.addIssue({ code: 'custom', path: ['end'], message: 'must be later than "start"' });
});

const exerciseSchema = z.strictObject({
  id: kebab,
  name: text,
  muscles: z.array(z.enum(MUSCLES)).min(1),
  pattern: z.enum(PATTERNS),
  equipment: z.array(z.enum(EQUIPMENT)).min(1),
  position: z.enum(POSITIONS),
  cues: z.array(text).length(3, 'needs exactly 3 cues'),
  breathing: text,
  mistake: text,
  easier: variationSchema,
  harder: variationSchema.nullable(),
  dose: doseSchema,
  perSide: z.boolean(),
  impact: z.boolean(),
  coreLoad,
  figure: z.enum(FIGURES),
  formChecked: z.boolean(),
  video: videoSchema.nullable(),
}).superRefine((e, ctx) => {
  if (e.easier.impact || e.easier.coreLoad === 'high') {
    ctx.addIssue({ code: 'custom', path: ['easier'], message: 'the easier version cannot have impact or a high core load' });
  }
});

export const exercisesSchema: z.ZodType<Exercise[]> = z.array(exerciseSchema).min(1).superRefine((list, ctx) => {
  unique(ctx, 'exercise', list.map((e, i) => ({ id: e.id, path: [i, 'id'] })));
});

const itemSchema = z.strictObject({
  id: kebab.refine((id) => !id.startsWith('mine-'), 'cannot start with "mine-" (kept for items she adds)'),
  exerciseId: kebab,
  essential: z.boolean(),
  ...doseShape,
}).superRefine(oneOfRepsOrSeconds);

const sessionSchema = z.strictObject({
  id: kebab,
  title: text,
  focus: text,
  day: int(0, 6),
  minutes: int(5, 45),
  items: z.array(itemSchema).min(1),
}).superRefine((s, ctx) => {
  if (!s.items.some((i) => i.essential)) {
    ctx.addIssue({ code: 'custom', path: ['items'], message: 'needs at least one item with "essential": true (used for the 8-minute version)' });
  }
});

const phaseSchema = z.strictObject({
  id: kebab,
  name: text,
  focus: text,
  status: z.enum(['published', 'draft']),
  weeks: int(1, 52),
  sessions: z.array(sessionSchema).min(1),
});

export const planSchema: z.ZodType<Plan> = z.strictObject({
  schemaVersion: z.literal(1),
  id: kebab,
  name: text,
  version: z.number().int().min(1),
  changeNote: text,
  startPhaseId: kebab,
  phases: z.array(phaseSchema).min(1),
}).superRefine((plan, ctx) => {
  const phases: { id: string; path: (string | number)[] }[] = [];
  const sessions: typeof phases = [];
  const items: typeof phases = [];
  plan.phases.forEach((p, pi) => {
    phases.push({ id: p.id, path: ['phases', pi, 'id'] });
    p.sessions.forEach((s, si) => {
      sessions.push({ id: s.id, path: ['phases', pi, 'sessions', si, 'id'] });
      s.items.forEach((item, ii) => items.push({ id: item.id, path: ['phases', pi, 'sessions', si, 'items', ii, 'id'] }));
    });
  });
  unique(ctx, 'phase', phases);
  unique(ctx, 'session', sessions);
  unique(ctx, 'item', items);

  const start = plan.phases.find((p) => p.id === plan.startPhaseId);
  if (!start) {
    ctx.addIssue({ code: 'custom', path: ['startPhaseId'], message: `no phase has the id "${plan.startPhaseId}"` });
  } else if (start.status !== 'published') {
    ctx.addIssue({ code: 'custom', path: ['startPhaseId'], message: `"${start.name}" is still a draft. Set its status to "published" or start at another phase` });
  }
});

const planFile = z.string().regex(/^[\w-]+\.json$/, 'must be a file name like "main.json"');

export const planIndexSchema = z.strictObject({
  active: planFile,
  plans: z.array(planFile).min(1),
}).superRefine((index, ctx) => {
  if (!index.plans.includes(index.active)) {
    ctx.addIssue({ code: 'custom', path: ['active'], message: `"${index.active}" is not listed in "plans"` });
  }
});

/* ---------- Readable problems ---------- */

export type ParseResult<T> = { ok: true; value: T } | { ok: false; problems: string[] };

/** Turns a zod path into names a coach recognises, for example "Foundation > Breath and bridge". */
function describePath(json: unknown, path: PropertyKey[]): string {
  const parts: string[] = [];
  let node: unknown = json;
  for (let i = 0; i < path.length; i++) {
    const key = path[i]!;
    node = (node as Record<PropertyKey, unknown> | undefined)?.[key];
    if (typeof key === 'number') {
      const n = node as { name?: unknown; title?: unknown; id?: unknown } | undefined;
      const label = [n?.name, n?.title, n?.id].find((v) => typeof v === 'string' && v);
      const list = i > 0 ? String(path[i - 1]) : 'entry';
      // Replace the list name ("sessions") with the thing itself.
      if (i > 0) parts.pop();
      parts.push(label ? String(label) : `${list} #${key + 1}`);
    } else {
      parts.push(String(key));
    }
  }
  return parts.join(' > ');
}

function describeIssue(issue: z.core.$ZodIssue): string {
  switch (issue.code) {
    case 'invalid_type':
      return issue.input === undefined ? 'is missing' : `should be ${issue.expected === 'int' ? 'a whole number' : `of type ${issue.expected}`}`;
    case 'invalid_value':
      return `${JSON.stringify(issue.input) ?? 'nothing'} is not allowed. Use one of: ${issue.values.map((v) => JSON.stringify(v)).join(', ')}`;
    case 'unrecognized_keys':
      return `unknown field ${issue.keys.map((k) => `"${k}"`).join(', ')} (check the spelling)`;
    case 'too_small':
    case 'too_big': {
      const low = issue.code === 'too_small';
      const limit = low ? issue.minimum : issue.maximum;
      if (issue.message.startsWith('needs')) return issue.message;
      if (issue.origin === 'string') return low ? 'cannot be empty' : `is longer than ${limit} characters`;
      if (issue.origin === 'array') return `needs ${low ? 'at least' : 'at most'} ${limit} entries`;
      return `is ${String(issue.input)}, but must be ${low ? 'at least' : 'at most'} ${limit}`;
    }
    default:
      return issue.message;
  }
}

function parse<T>(schema: z.ZodType<T>, json: unknown, file: string): ParseResult<T> {
  const result = schema.safeParse(json, { reportInput: true });
  if (result.success) return { ok: true, value: result.data };
  return {
    ok: false,
    problems: result.error.issues.map((issue) => {
      const where = describePath(json, issue.path);
      return `${file}${where ? ` > ${where}` : ''}: ${describeIssue(issue)}`;
    }),
  };
}

export const parseExercises = (json: unknown): ParseResult<Exercise[]> => parse(exercisesSchema, json, 'exercises.json');
export const parsePlan = (json: unknown, file: string): ParseResult<Plan> => parse(planSchema, json, file);
export const parsePlanIndex = (json: unknown) => parse(planIndexSchema, json, 'plans/index.json');

/* ---------- Rules that need both files ---------- */

export function checkContent(exercises: Exercise[], plans: Plan[]): string[] {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const problems: string[] = [];
  const planIds = new Set<string>();

  for (const plan of plans) {
    const file = `plans/${plan.id}.json`;
    if (planIds.has(plan.id)) problems.push(`${file}: plan id "${plan.id}" is used by more than one plan`);
    planIds.add(plan.id);

    plan.phases.forEach((phase, phaseIndex) => {
      for (const session of phase.sessions) {
        const where = `${file} > ${phase.name} > ${session.title}`;
        for (const item of session.items) {
          const exercise = byId.get(item.exerciseId);
          if (!exercise) {
            problems.push(`${where}: uses '${item.exerciseId}', which is not in exercises.json`);
            continue;
          }
          if (phase.status === 'published' && !exercise.formChecked) {
            problems.push(
              `${where}: uses '${exercise.id}', whose figure form is not checked yet. ` +
              `Check the figure, then set "formChecked": true for it in exercises.json, ` +
              `or take it out of this session, or set the phase "status" to "draft".`,
            );
          }
          if (phaseIndex === 0 && exercise.impact) {
            problems.push(`${where}: uses '${exercise.id}', which has impact. The first phase cannot include impact. Move it to a later phase.`);
          }
          if (phaseIndex === 0 && exercise.coreLoad === 'high') {
            problems.push(`${where}: uses '${exercise.id}', which has a high core load. The first phase cannot include that. Move it to a later phase.`);
          }
        }
      }
    });
  }
  return problems;
}
