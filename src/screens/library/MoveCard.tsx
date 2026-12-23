import { useState } from 'react';
import { EQUIPMENT_WORDS } from '../../app/labels';
import { useApp } from '../../app/store';
import { AddToToday } from '../../components/AddToToday';
import { Figure } from '../../components/Figure';
import { Button, Sheet } from '../../components/ui';
import { moveLevel, moveMinutes, whyNotAddable } from '../../domain/library';
import type { Exercise } from '../../types';
import { ExerciseRow } from './ExerciseRow';

export function MoveCard({ exercise: e }: { exercise: Exercise }) {
  const plan = useApp((s) => s.plan);
  const [preview, setPreview] = useState(false);
  const level = moveLevel(plan, e.id);
  const blocked = whyNotAddable(e);

  return (
    <article className="card move">
      <a className="ex-row" href={`#/library/${e.id}`}><ExerciseRow exercise={e} /></a>
      <p className="muted">{e.equipment.map((x) => EQUIPMENT_WORDS[x]).join(', ')} · about {moveMinutes(e)} min</p>
      <p className="move-chips">
        {level && <span className="move-chip">{level}</span>}
      </p>
      <div className="move-actions">
        <Button aria-label={`Preview ${e.name}`} onClick={() => setPreview(true)}>Preview</Button>
        {!blocked && <AddToToday exercise={e} />}
      </div>
      {blocked && <p className="muted">{blocked}</p>}
      <Sheet open={preview} onClose={() => setPreview(false)} title={e.name}>
        <div className="stack">
          <Figure move={e.figure} />
          <ul className="lib-cues lead">{e.cues.map((c) => <li key={c}>{c}</li>)}</ul>
          <a className="btn btn-main btn-wide" href={`#/library/${e.id}`}>See how to do it</a>
        </div>
      </Sheet>
    </article>
  );
}
