import { useState } from 'react';
import { EQUIPMENT_WORDS, MUSCLE_WORDS, POSITION_WORDS } from '../app/labels';
import { useApp } from '../app/store';
import { BodyMap } from '../components/BodyMap';
import { Button, Page } from '../components/ui';
import { EQUIPMENT, MUSCLES, POSITIONS, type Equipment, type Muscle, type Position } from '../types';
import { ExerciseDetail } from './library/ExerciseDetail';
import { ExerciseRow } from './library/ExerciseRow';
import './library.css';

interface Filters { muscle: Muscle | null; equipment: Equipment | ''; position: Position | '' }
const NONE: Filters = { muscle: null, equipment: '', position: '' };
// Kept outside the component so coming back from an exercise finds the list as it was.
let remembered = NONE;

export function Library({ exerciseId }: { exerciseId?: string }) {
  return exerciseId ? <ExerciseDetail key={exerciseId} id={exerciseId} /> : <Browse />;
}

function Browse() {
  const exercises = useApp((s) => s.exercises);
  const [filters, setFilters] = useState(remembered);
  const change = (patch: Partial<Filters>) => { remembered = { ...filters, ...patch }; setFilters(remembered); };
  const { muscle, equipment, position } = filters;
  const active = muscle !== null || equipment !== '' || position !== '';

  const found = exercises.filter((e) =>
    (!muscle || e.muscles.includes(muscle)) && (!equipment || e.equipment.includes(equipment)) && (!position || e.position === position));
  const count = `${found.length} ${found.length === 1 ? 'move' : 'moves'}`;
  const clear = <Button look="plain" onClick={() => change(NONE)}>Clear</Button>;

  return (
    <Page title="Library">
      <div className="lib stack-l">

        <section className="card stack" aria-label="Find by muscle and more">
          <BodyMap selected={muscle} onSelect={(m) => change({ muscle: m })} />
          <label className="field">Muscle
            <select value={muscle ?? ''} onChange={(e) => change({ muscle: (e.target.value || null) as Muscle | null })}>
              <option value="">Any muscle</option>
              {MUSCLES.map((m) => <option key={m} value={m}>{MUSCLE_WORDS[m]}</option>)}
            </select>
          </label>
          <div className="lib-filters">
            <label className="field">Equipment
              <select value={equipment} onChange={(e) => change({ equipment: e.target.value as Equipment | '' })}>
                <option value="">Any</option>
                {EQUIPMENT.map((x) => <option key={x} value={x}>{EQUIPMENT_WORDS[x]}</option>)}
              </select>
            </label>
            <label className="field">Position
              <select value={position} onChange={(e) => change({ position: e.target.value as Position | '' })}>
                <option value="">Any</option>
                {POSITIONS.map((x) => <option key={x} value={x}>{POSITION_WORDS[x]}</option>)}
              </select>
            </label>
          </div>
          {active && (
            <Button wide onClick={() => document.getElementById('lib-results')?.scrollIntoView({ block: 'start' })}>
              {found.length ? `See ${count}` : 'No moves match'}
            </Button>
          )}
        </section>

        <section id="lib-results" aria-label="Exercises">
          <div className="row-between lib-count">
            <h2 className="subtitle" role="status">{count}</h2>
            {active && clear}
          </div>
          {found.length === 0 ? (
            <div className="stack-s">
              <p className="lead">Nothing fits all of those together. Loosen one, or clear them.</p>
            </div>
          ) : (
            <ul className="ex-list">
              {found.map((e) => <li key={e.id}><a className="ex-row" href={`#/library/${e.id}`}><ExerciseRow exercise={e} equipment /></a></li>)}
            </ul>
          )}
        </section>
      </div>
    </Page>
  );
}
