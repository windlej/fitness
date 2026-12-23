// Checks everything in public/data. Run with: npm run validate
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkContent, parseExercises, parsePlan, parsePlanIndex } from '../src/data/schema';
import type { Plan } from '../src/types';

const dataDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data');
const problems: string[] = [];

/** Line and column of the first JSON syntax mistake. Node does not always report them. */
function syntaxErrorAt(source: string): { line: number; column: number } {
  let i = 0;
  const space = () => { while (/[ \t\r\n]/.test(source[i] ?? '')) i++; };
  const match = (re: RegExp) => {
    re.lastIndex = i;
    const found = re.exec(source);
    if (found) i = re.lastIndex;
    return found !== null;
  };
  const eat = (char: string) => { space(); if (source[i] !== char) return false; i++; return true; };
  const string = () => { space(); return match(/"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y); };
  const value = (): boolean => {
    space();
    if (eat('{')) {
      if (eat('}')) return true;
      do { if (!string() || !eat(':') || !value()) return false; } while (eat(','));
      return eat('}');
    }
    if (eat('[')) {
      if (eat(']')) return true;
      do { if (!value()) return false; } while (eat(','));
      return eat(']');
    }
    return string() || match(/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/y);
  };
  if (value()) space(); // anything left over is the mistake
  const before = source.slice(0, i).split('\n');
  return { line: before.length, column: before[before.length - 1]!.length + 1 };
}

function read(file: string): unknown {
  let source: string;
  try {
    source = readFileSync(join(dataDir, file), 'utf8');
  } catch {
    problems.push(`${file}: the file is missing or cannot be read`);
    return undefined;
  }
  try {
    return JSON.parse(source);
  } catch {
    const { line, column } = syntaxErrorAt(source);
    problems.push(`${file}: JSON syntax error at line ${line}, column ${column}. Look for a missing or extra comma, quote or bracket there or just above.`);
    return undefined;
  }
}

function unwrap<T>(result: { ok: true; value: T } | { ok: false; problems: string[] }): T | undefined {
  if (result.ok) return result.value;
  problems.push(...result.problems);
  return undefined;
}

const exercisesJson = read('exercises.json');
const exercises = exercisesJson === undefined ? undefined : unwrap(parseExercises(exercisesJson));

const indexJson = read('plans/index.json');
const index = indexJson === undefined ? undefined : unwrap(parsePlanIndex(indexJson));

// Check every plan file on disk, listed or not, so a broken one never ships.
let onDisk: string[] = [];
try {
  onDisk = readdirSync(join(dataDir, 'plans')).filter((f) => f.endsWith('.json') && f !== 'index.json');
} catch {
  problems.push('plans: the folder is missing');
}
const plans: Plan[] = [];
for (const name of new Set([...(index?.plans ?? []), ...onDisk])) {
  const json = read(`plans/${name}`);
  if (json === undefined) continue;
  const plan = unwrap(parsePlan(json, `plans/${name}`));
  if (!plan) continue;
  if (`${plan.id}.json` !== name) problems.push(`plans/${name}: "id" is "${plan.id}", so the file should be named ${plan.id}.json`);
  if (index && !index.plans.includes(name)) problems.push(`plans/${name}: add it to "plans" in plans/index.json, or delete the file`);
  plans.push(plan);
}

if (exercises) problems.push(...checkContent(exercises, plans));

if (problems.length > 0) {
  console.error(`Content check failed with ${problems.length} problem${problems.length === 1 ? '' : 's'}:`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
const sessions = plans.flatMap((p) => p.phases).reduce((n, phase) => n + phase.sessions.length, 0);
console.log(`Content OK: ${exercises!.length} exercises, ${plans.length} plan(s), ${sessions} sessions.`);
