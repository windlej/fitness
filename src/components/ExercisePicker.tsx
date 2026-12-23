import { useState } from 'react';
import { useApp } from '../app/store';
import { ExerciseRow, muscleList } from '../screens/library/ExerciseRow';
import type { Exercise } from '../types';
import { Sheet } from './ui';

interface Props {
  open: boolean;
  title: string;
  /** Exercise being replaced: similar ones are listed first and it is left out. */
  similarTo?: Exercise;
  onPick: (e: Exercise) => void;
  onClose: () => void;
}

export function ExercisePicker({ open, onClose, title, ...rest }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <Choices {...rest} />
    </Sheet>
  );
}

/** Only mounted while the sheet is open, so the search starts empty each time. */
function Choices({ similarTo, onPick }: Pick<Props, 'similarTo' | 'onPick'>) {
  const exercises = useApp((s) => s.exercises);
  const [query, setQuery] = useState('');
  const wanted = query.trim().toLowerCase();

  // Jumping and heavy core work are added by the coach only.
  const offered = exercises.filter((e) =>
    e.formChecked && !e.impact && e.coreLoad !== 'high' && e.id !== similarTo?.id &&
    `${e.name} ${muscleList(e.muscles)}`.toLowerCase().includes(wanted));

  const closeness = (e: Exercise) => !similarTo ? 0 :
    (e.pattern === similarTo.pattern ? 100 : 0) + e.muscles.filter((m) => similarTo.muscles.includes(m)).length;
  const similar = offered.filter((e) => closeness(e) > 0).sort((a, b) => closeness(b) - closeness(a));
  const others = offered.filter((e) => closeness(e) === 0);

  const list = (heading: string, items: Exercise[]) => items.length > 0 && (
    <section>
      <h3 className="subtitle">{heading}</h3>
      <ul className="ex-list">
        {items.map((e) => (
          <li key={e.id}><button type="button" className="ex-row" onClick={() => onPick(e)}><ExerciseRow exercise={e} /></button></li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="stack">
      <label className="field">Search
        <input type="search" value={query} placeholder="Name or muscle" onChange={(e) => setQuery(e.target.value)} />
      </label>
      {list('Similar moves', similar)}
      {list(similar.length ? 'Other moves' : 'All moves', others)}
      {offered.length === 0 && <p role="status">Nothing by that name. Try a shorter word.</p>}
    </div>
  );
}
