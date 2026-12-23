import { useState } from 'react';
import { doseWords } from '../../app/labels';
import { Figure } from '../../components/Figure';
import { emptyOverlay, mergeSession } from '../../domain/merge';
import { estimateMinutes, shorten } from '../../domain/workout';
import type { Exercise, Phase } from '../../types';
import { SelectField } from './fields';

/** A session roughly as the athlete will meet it. */
export function Preview({ phase, sessionId, exercises }: { phase: Phase; sessionId?: string; exercises: Exercise[] }) {
  const [chosen, setChosen] = useState('');
  const [itemId, setItemId] = useState('');
  const session = phase.sessions.find((s) => s.id === (sessionId ?? chosen)) ?? phase.sessions[0];
  if (!session) return null;
  const known = session.items.filter((i) => exercises.some((e) => e.id === i.exerciseId));
  const item = known.find((i) => i.id === itemId) ?? known[0];
  const full = estimateMinutes(known, exercises);
  const asHers = mergeSession(session, emptyOverlay(''), exercises).items.filter((i) => known.some((k) => k.id === i.id));
  const short = estimateMinutes(shorten(asHers, exercises), exercises);

  return (
    <section className="card stack" aria-labelledby="coach-preview">
      <h2 className="title" id="coach-preview">Preview</h2>
      {!sessionId && phase.sessions.length > 1 && (
        <SelectField label="Session to preview" value={session.id} onChange={setChosen}
          options={phase.sessions.map((s) => ({ value: s.id, label: s.title }))} />
      )}
      <div>
        <h3 className="subtitle">{session.title}</h3>
        <p className="muted">{session.focus}. {full > short ? `${full} minutes, or ${short}.` : `${full} minutes.`}</p>
      </div>
      {item && <div className="coach-figure"><Figure move={exercises.find((e) => e.id === item.exerciseId)!.figure} /></div>}
      <ol className="coach-rows">
        {known.map((i) => {
          const e = exercises.find((x) => x.id === i.exerciseId)!;
          return (
            <li key={i.id}>
              <button type="button" className="coach-open" aria-pressed={i === item} onClick={() => setItemId(i.id)}>
                <span><span className="strong">{e.name}</span><span className="muted">{doseWords(i, e.perSide)}</span></span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
