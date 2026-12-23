import { useState } from 'react';
import { EQUIPMENT_WORDS, MUSCLE_WORDS, POSITION_WORDS } from '../app/labels';
import { today, todaysSession, useApp } from '../app/store';
import { BodyMap, BodyOutline } from '../components/BodyMap';
import { Button, Page } from '../components/ui';
import { addDays, toISODate } from '../domain/dates';
import { goodForToday } from '../domain/library';
import { muscleBalance } from '../domain/stats';
import { EQUIPMENT, MUSCLES, POSITIONS, type Equipment, type Muscle, type Position } from '../types';
import { ExerciseDetail } from './library/ExerciseDetail';
import { MoveCard } from './library/MoveCard';
import './library.css';

interface Filters { muscle: Muscle | null; equipment: Equipment | ''; position: Position | '' }
const NONE: Filters = { muscle: null, equipment: '', position: '' };
// Kept outside the component so coming back from an exercise finds the list as it was.
let remembered = NONE;

export function Library({ exerciseId }: { exerciseId?: string }) {
  return exerciseId ? <ExerciseDetail key={exerciseId} id={exerciseId} /> : <Browse />;
}

function Browse() {
  const state = useApp((s) => s);
  const { exercises, logs } = state;
  const [filters, setFilters] = useState(remembered);
  const [showMap, setShowMap] = useState(filters.muscle === null);
  const change = (patch: Partial<Filters>) => {
    remembered = { ...filters, ...patch };
    setFilters(remembered);
    // Once a muscle is chosen the map steps aside, so the moves it found are on screen.
    if ('muscle' in patch) { setShowMap(patch.muscle === null); window.scrollTo(0, 0); }
  };
  const { muscle, equipment, position } = filters;
  const active = muscle !== null || equipment !== '' || position !== '';

  const found = exercises.filter((e) =>
    (!muscle || e.muscles.includes(muscle)) && (!equipment || e.equipment.includes(equipment)) && (!position || e.position === position));
  const count = `${found.length} ${found.length === 1 ? 'move' : 'moves'}`;
  const now = today();
  const feeling = state.feeling?.date === now ? state.feeling.value : 'good';
  const { phase, session } = todaysSession(state, now);
  const picks = active || feeling === 'off' ? [] : goodForToday({
    exercises, phase, todayIds: session.items.map((i) => i.exerciseId), tired: feeling === 'tired',
    recent: muscleBalance(logs.filter((l) => toISODate(new Date(l.finishedAt)) >= addDays(now, -27)), exercises),
  });
  const removals: { label: string; patch: Partial<Filters> }[] = [
    ...(muscle ? [{ label: MUSCLE_WORDS[muscle], patch: { muscle: null } }] : []),
    ...(equipment ? [{ label: EQUIPMENT_WORDS[equipment], patch: { equipment: '' as const } }] : []),
    ...(position ? [{ label: POSITION_WORDS[position], patch: { position: '' as const } }] : []),
  ];

  return (
    <Page title="Library">
      <div className="lib-bar">
        <select aria-label="Muscle" value={muscle ?? ''} onChange={(e) => change({ muscle: (e.target.value || null) as Muscle | null })}>
          <option value="">Muscle</option>
          {MUSCLES.map((m) => <option key={m} value={m}>{MUSCLE_WORDS[m]}</option>)}
        </select>
        <select aria-label="Equipment" value={equipment} onChange={(e) => change({ equipment: e.target.value as Equipment | '' })}>
          <option value="">Gear</option>
          {EQUIPMENT.map((x) => <option key={x} value={x}>{EQUIPMENT_WORDS[x]}</option>)}
        </select>
        <select aria-label="Position" value={position} onChange={(e) => change({ position: e.target.value as Position | '' })}>
          <option value="">Position</option>
          {POSITIONS.map((x) => <option key={x} value={x}>{POSITION_WORDS[x]}</option>)}
        </select>
      </div>

      <div className="lib stack-l">
        {showMap ? (
          <section className="card stack" aria-label="Find by muscle">
            <BodyMap selected={muscle} onSelect={(m) => change({ muscle: m })} />
          </section>
        ) : (
          <div className="row wrap">
            {muscle && <button type="button" className="chip" aria-pressed="true" aria-label={`Remove ${MUSCLE_WORDS[muscle]}`} onClick={() => change({ muscle: null })}>{MUSCLE_WORDS[muscle]} ×</button>}
            <Button look="plain" onClick={() => setShowMap(true)}>Show body map</Button>
          </div>
        )}

        {picks.length > 0 && (
          <section className="stack" aria-labelledby="lib-good">
            <h2 className="subtitle" id="lib-good">Good for today</h2>
            <ul className="stack">
              {picks.map((p) => <li key={p.exercise.id}><MoveCard exercise={p.exercise} /></li>)}
            </ul>
          </section>
        )}

        <section id="lib-results" className="stack" aria-label="Exercises">
          <div className="row-between lib-count">
            <h2 className="subtitle" role="status">{active ? count : `All moves (${found.length})`}</h2>
            {active && <Button look="plain" onClick={() => change(NONE)}>Clear all</Button>}
          </div>
          {found.length === 0 ? (
            <div className="card stack lib-none">
              <div aria-hidden="true"><BodyOutline /></div>
              <p className="lead">Nothing fits all of those together.</p>
              {removals.map((r) => <Button key={r.label} wide onClick={() => change(r.patch)}>Remove {r.label}</Button>)}
            </div>
          ) : (
            <ul className="stack">
              {found.map((e) => <li key={e.id}><MoveCard exercise={e} /></li>)}
            </ul>
          )}
        </section>
      </div>
    </Page>
  );
}
