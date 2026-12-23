import { useMemo } from 'react';
import { MuscleBars } from '../../components/MuscleBars';
import { Button, Segmented, Stepper } from '../../components/ui';
import { checkContent, parsePlan } from '../../data/schema';
import { planBalance } from '../../domain/stats';
import { estimateMinutes } from '../../domain/workout';
import type { Exercise, Phase, Plan, Session } from '../../types';
import { minuteWarnings, planProblems, type Place } from './checks';
import { moved, newId, planDraft, planIds } from './drafts';
import { ImportJson, Problems, Publish, SelectField, TextField, toFile } from './fields';
import { Preview } from './Preview';
import { DAYS, SessionEditor } from './SessionEditor';

export type Selection = Partial<Place>;

export function PlanSection({ published, publishedExercises, exercises, selected, onSelect }: {
  published: Plan; publishedExercises: Exercise[]; exercises: Exercise[]; selected: Selection; onSelect: (s: Selection) => void;
}) {
  const draft = planDraft.use();
  const plan = draft ?? { ...published, changeNote: '' };
  const phase = plan.phases.find((p) => p.id === selected.phaseId) ?? plan.phases[0];
  const session = phase.sessions.find((s) => s.id === selected.sessionId);
  const problems = useMemo(() => planProblems(plan, exercises), [plan, exercises]);
  const warnings = useMemo(() => minuteWarnings(plan, exercises), [plan, exercises]);
  const balance = planBalance(phase, exercises);

  const save = (next: Plan) => planDraft.set(next);
  const setPhase = (next: Phase) => save({ ...plan, phases: plan.phases.map((p) => (p.id === next.id ? next : p)) });
  const setSessions = (sessions: Session[]) => setPhase({ ...phase, sessions });
  const taken = () => planIds(plan, published);
  const goTo = (place: Place) => {
    onSelect(place);
    // After the editor has drawn the new selection.
    setTimeout(() => {
      const target = document.getElementById(place.itemId ? `coach-item-${place.itemId}` : place.sessionId ? 'coach-session' : 'coach-phase');
      target?.scrollIntoView({ block: 'start' });
      target?.focus({ preventScroll: true });
    });
  };
  const linked = (items: { text: string; place?: Place }[]) => items.map((p) => ({ text: p.text, go: p.place && (() => goTo(p.place!)) }));

  const starter = (ids: Set<string>, base: string): Session => {
    const exercise = exercises.find((e) => e.pattern === 'breath') ?? exercises[0];
    return {
      id: newId(`${base}-session`, ids), title: 'New session', focus: 'Breath and core', day: 0, minutes: 5,
      items: [{ id: newId(exercise.id, ids), exerciseId: exercise.id, essential: true, ...exercise.dose }],
    };
  };
  const addPhase = () => {
    const ids = taken();
    const id = newId('phase', ids);
    save({ ...plan, phases: [...plan.phases, { id, name: 'New phase', focus: 'What this phase is for', status: 'draft', weeks: 4, sessions: [starter(ids, id)] }] });
    onSelect({ phaseId: id });
  };
  const addSession = () => {
    const next = starter(taken(), phase.id);
    setSessions([...phase.sessions, next]);
    onSelect({ phaseId: phase.id, sessionId: next.id });
  };
  const index = plan.phases.indexOf(phase);

  /* ----- Export ----- */
  const note = plan.changeNote.trim();
  const noteMissing = !note ? 'Write what changed first.' : note === published.changeNote.trim() ? 'This is the last version’s note. Write a new one.' : '';
  const parsed = parsePlan({ ...plan, version: published.version + 1 }, 'main.json');
  const json = parsed.ok && !problems.length && !noteMissing ? toFile(parsed.value) : null;
  const needsExercises = !problems.length && checkContent(publishedExercises, [{ ...plan, changeNote: note || 'pending' }]).length > 0;

  const startOver = () => {
    if (!window.confirm('Start over from the published plan? Your plan draft will be erased.')) return;
    planDraft.set(null);
    onSelect({});
  };
  const importPlan = (input: unknown) => {
    const result = parsePlan(input, 'main.json');
    if (!result.ok) return result.problems;
    if (result.value.id !== published.id) return [`This file’s plan id is "${result.value.id}". This editor publishes "${published.id}".`];
    if (draft && !window.confirm('Replace your plan draft with this file?')) return ['Your draft was kept.'];
    save(result.value);
    onSelect({});
    return null;
  };

  return (
    <div className="coach-cols">
      <div className="stack">
        {draft && draft.version < published.version && (
          <p className="panel">The published plan has changed since this draft began. Start over to pick it up.</p>
        )}
        <section className="card stack" aria-label="Plan">
          <TextField label="Plan name" value={plan.name} onChange={(name) => save({ ...plan, name })} />
          <SelectField label="Starting phase" value={plan.startPhaseId} onChange={(startPhaseId) => save({ ...plan, startPhaseId })}
            options={plan.phases.map((p) => ({ value: p.id, label: p.status === 'draft' ? `${p.name} (draft)` : p.name }))} />
        </section>

        <section className="card stack" aria-labelledby="coach-phase">
          <h2 className="title" id="coach-phase" tabIndex={-1}>Phases</h2>
          <div className="chips" role="group" aria-label="Choose a phase">
            {plan.phases.map((p) => (
              <button key={p.id} type="button" className="chip" aria-pressed={p === phase} onClick={() => onSelect({ phaseId: p.id })}>{p.name || 'No name'}</button>
            ))}
            <Button look="plain" icon="plus" onClick={addPhase}>Add phase</Button>
          </div>

          <details className="coach-more" key={phase.id}>
            <summary>Phase settings <span className="muted">{phase.status === 'draft' ? 'Draft' : 'Published'}, {phase.weeks} {phase.weeks === 1 ? 'week' : 'weeks'}</span></summary>
            <div className="stack">
              <TextField label="Phase name" value={phase.name} onChange={(name) => setPhase({ ...phase, name })} />
              <TextField label="Phase focus" rows={2} value={phase.focus} onChange={(focus) => setPhase({ ...phase, focus })} />
              <Segmented label="Status" value={phase.status} onChange={(status) => setPhase({ ...phase, status })}
                options={[{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }]} />
              <Stepper label="Weeks" value={phase.weeks} min={1} max={52} onChange={(weeks) => setPhase({ ...phase, weeks })} />
              <div className="coach-actions">
                <Button icon="up" disabled={index === 0} onClick={() => save({ ...plan, phases: moved(plan.phases, index, -1) })}>Move earlier</Button>
                <Button icon="down" disabled={index === plan.phases.length - 1} onClick={() => save({ ...plan, phases: moved(plan.phases, index, 1) })}>Move later</Button>
                <Button look="plain" icon="trash" disabled={plan.phases.length === 1} onClick={() => {
                  if (!window.confirm(`Remove the phase "${phase.name}" and its sessions?`)) return;
                  save({ ...plan, phases: plan.phases.filter((p) => p !== phase) });
                  onSelect({});
                }}>Remove phase</Button>
              </div>
              <p className="muted coach-id">ID {phase.id}</p>
            </div>
          </details>

          {session ? (
            <SessionEditor key={session.id} phase={phase} session={session} exercises={exercises} openItem={selected.itemId} taken={taken}
              onSessions={setSessions} onSelect={onSelect} />
          ) : (
            <div className="stack-s">
              <h3 className="subtitle">Sessions</h3>
              <ul className="coach-rows">
                {phase.sessions.map((s) => (
                  <li key={s.id}>
                    <button type="button" className="coach-open" onClick={() => goTo({ phaseId: phase.id, sessionId: s.id })}>
                      <span><span className="strong lead">{s.title || 'No title'}</span>
                        <span className="muted">{DAYS[s.day]}, about {estimateMinutes(s.items, exercises)} minutes</span></span>
                      <span aria-hidden="true">›</span>
                    </button>
                  </li>
                ))}
              </ul>
              <Button icon="plus" onClick={addSession}>Add session</Button>
            </div>
          )}
        </section>
      </div>

      <div className="stack">
        <section className="card stack" aria-labelledby="coach-checks">
          <h2 className="title" id="coach-checks">Checks</h2>
          <Problems items={linked(problems)} ready="Ready to publish" />
          {warnings.length > 0 && (
            <div>
              <p className="strong">Worth a look</p>
              <ul className="coach-rows">
                {linked(warnings).map((w) => <li key={w.text}><p>{w.text}</p><Button look="plain" className="coach-flush" onClick={w.go} aria-label={`Go to it: ${w.text}`}>Go to it</Button></li>)}
              </ul>
            </div>
          )}
        </section>

        <section className="card stack" aria-labelledby="coach-publish">
          <h2 className="title" id="coach-publish">Publish version {published.version + 1}</h2>
          <Publish json={json} file="main.json" path="public/data/plans/main.json">
            <TextField label="What changed" rows={2} value={plan.changeNote} hint="She sees this line when the update arrives."
              onChange={(changeNote) => save({ ...plan, changeNote })} />
            {(problems.length > 0 || noteMissing) && <p className="strong">{problems.length ? 'Fix the checks above first.' : noteMissing}</p>}
            {needsExercises && <p className="panel">This plan relies on your exercise changes. Publish exercises.json in the same commit.</p>}
          </Publish>
          <ImportJson onImport={importPlan} />
          <Button look="plain" icon="undo" disabled={!draft} onClick={startOver}>Start over from the published plan</Button>
        </section>

        <section className="card stack" aria-labelledby="coach-balance">
          <h2 className="title" id="coach-balance">Balance in {phase.name}</h2>
          {balance.every((b) => b.sets > 0) && <p>Every muscle group gets some work.</p>}
          <MuscleBars data={balance} caption={`Planned sets per muscle in one week of ${phase.name}`} />
        </section>

        <Preview phase={phase} sessionId={session?.id} exercises={exercises} />
      </div>
    </div>
  );
}
