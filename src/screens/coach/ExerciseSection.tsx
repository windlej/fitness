import { useState } from 'react';
import { Figure } from '../../components/Figure';
import { Button } from '../../components/ui';
import { checkContent, parseExercises } from '../../data/schema';
import type { Exercise, Plan } from '../../types';
import { exerciseProblems } from './checks';
import { exerciseDraft, planDraft } from './drafts';
import { ExerciseEditor } from './ExerciseEditor';
import { ImportJson, Problems, Publish, toFile } from './fields';

export function ExerciseSection({ published, exercises, plan, openId, onOpen }: {
  published: Exercise[]; exercises: Exercise[]; plan: Plan; openId: string | null; onOpen: (id: string | null) => void;
}) {
  const draft = exerciseDraft.use();
  const draftPlan = planDraft.use();
  const [range, setRange] = useState<'standard' | 'easier' | 'harder'>('standard');
  const exercise = exercises.find((e) => e.id === openId);

  const open = (id: string | null) => {
    onOpen(id);
    setRange('standard');
    setTimeout(() => { const h = document.getElementById('coach-exercise'); h?.scrollIntoView({ block: 'start' }); h?.focus({ preventScroll: true }); });
  };
  const set = (next: Exercise) => exerciseDraft.set(exercises.map((e) => (e.id === next.id ? next : e)));

  const fieldProblems = exerciseProblems(exercises);
  // The build checks both files together, so an exercise change can break the published plan.
  const againstLive = fieldProblems.length ? [] : checkContent(exercises, [plan]);
  const draftFixesIt = againstLive.length > 0 && !!draftPlan && checkContent(exercises, [{ ...draftPlan, changeNote: 'pending' }]).length === 0;
  const problems = [...fieldProblems, ...(draftFixesIt ? [] : againstLive.map((p) => p.replace(/^plans\/[\w-]+\.json > /, 'Published plan, ').replace(/ > /g, ', ')))];
  const parsed = parseExercises(exercises);
  const changed = exercises.filter((e) => JSON.stringify(e) !== JSON.stringify(published.find((p) => p.id === e.id)));
  const variation = range === 'standard' ? null : exercise?.[range];

  const importAll = (input: unknown) => {
    const result = parseExercises(input);
    if (!result.ok) return result.problems;
    if (draft && !window.confirm('Replace your exercise draft with this file?')) return ['Your draft was kept.'];
    exerciseDraft.set(result.value);
    return null;
  };

  return (
    <div className="coach-cols">
      <div className="stack">
        <section className="card stack" aria-labelledby="coach-exercise">
          {exercise ? (
            <>
              <Button look="plain" icon="back" className="coach-flush coach-start" onClick={() => open(null)}>All exercises</Button>
              <h2 className="title" id="coach-exercise" tabIndex={-1}>{exercise.name || 'No name'}</h2>
              <div className="coach-figure">
                <Figure key={exercise.figure} move={exercise.figure} range={variation?.range ?? 1} />
                {variation && <p className="muted coach-center">Showing {variation.name}</p>}
              </div>
              <ExerciseEditor key={exercise.id} exercise={exercise} onChange={set} showing={range} onShow={setRange} />
            </>
          ) : (
            <>
              <h2 className="title" id="coach-exercise" tabIndex={-1}>Exercises</h2>
              <ul className="coach-rows">
                {exercises.map((e) => (
                  <li key={e.id}>
                    <button type="button" className="coach-open" onClick={() => open(e.id)}>
                      <span><span className="strong">{e.name || 'No name'}</span>
                        {(!e.formChecked || changed.includes(e)) && (
                          <span className="muted">{[changed.includes(e) && 'Changed', !e.formChecked && 'Figure not checked'].filter(Boolean).join('. ')}</span>
                        )}</span>
                      <span aria-hidden="true">›</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <div className="stack">
        <section className="card stack" aria-labelledby="coach-ex-checks">
          <h2 className="title" id="coach-ex-checks">Checks</h2>
          <Problems items={problems.map((text) => ({ text }))} ready="Ready to publish" />
          {draftFixesIt && <p className="panel">The published plan needs your plan draft too. Publish both files in the same commit.</p>}
        </section>
        <section className="card stack" aria-labelledby="coach-ex-publish">
          <h2 className="title" id="coach-ex-publish">Publish exercises</h2>
          <p className="muted">{changed.length ? `${changed.length} changed: ${changed.map((e) => e.name).join(', ')}.` : 'Nothing changed yet.'}</p>
          <Publish json={parsed.ok && !problems.length ? toFile(parsed.value) : null} file="exercises.json" path="public/data/exercises.json" />
          <ImportJson onImport={importAll} />
          <Button look="plain" icon="undo" disabled={!draft}
            onClick={() => { if (window.confirm('Start over from the published exercises? Your exercise draft, including form checks, will be erased.')) exerciseDraft.set(null); }}>
            Start over from the published exercises
          </Button>
        </section>
      </div>
    </div>
  );
}
