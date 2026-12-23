import { useState } from 'react';
import { doseWords } from '../../app/labels';
import { Button, IconButton, Stepper, Switch } from '../../components/ui';
import { estimateMinutes } from '../../domain/workout';
import type { Exercise, Phase, Session, SessionItem } from '../../types';
import { moved, newId } from './drafts';
import { DoseFields, SelectField, TextField } from './fields';
import type { Selection } from './PlanSection';

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function SessionEditor({ phase, session, exercises, openItem, taken, onSessions, onSelect }: {
  phase: Phase; session: Session; exercises: Exercise[]; openItem?: string; taken: () => Set<string>;
  onSessions: (s: Session[]) => void; onSelect: (s: Selection) => void;
}) {
  const [adding, setAdding] = useState(exercises[0].id);
  const open = (itemId?: string) => onSelect({ phaseId: phase.id, sessionId: session.id, itemId });
  const set = (patch: Partial<Session>) => onSessions(phase.sessions.map((s) => (s.id === session.id ? { ...session, ...patch } : s)));
  const setItem = (next: SessionItem) => set({ items: session.items.map((i) => (i.id === next.id ? next : i)) });
  const index = phase.sessions.indexOf(session);
  const options = exercises.map((e) => ({ value: e.id, label: e.formChecked ? e.name : `${e.name} (figure not checked)` }));
  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.name ?? `Unknown: ${id}`;

  const duplicate = () => {
    const ids = taken();
    const copy: Session = {
      ...session, id: newId(`${phase.id}-session`, ids), title: `${session.title} copy`,
      items: session.items.map((i) => ({ ...i, id: newId(i.exerciseId, ids) })),
    };
    onSessions([...phase.sessions.slice(0, index + 1), copy, ...phase.sessions.slice(index + 1)]);
    onSelect({ phaseId: phase.id, sessionId: copy.id });
  };
  const addItem = () => {
    const exercise = exercises.find((e) => e.id === adding)!;
    const id = newId(exercise.id, taken());
    set({ items: [...session.items, { id, exerciseId: exercise.id, essential: false, ...exercise.dose }] });
    open(id);
  };

  return (
    <div className="stack coach-session">
      <Button look="plain" icon="back" className="coach-flush coach-start" onClick={() => onSelect({ phaseId: phase.id })}>All sessions</Button>
      <h3 className="subtitle" id="coach-session" tabIndex={-1}>{session.title || 'No title'}</h3>
      <TextField label="Title" value={session.title} onChange={(title) => set({ title })} />
      <TextField label="Focus" value={session.focus} onChange={(focus) => set({ focus })} hint="Two to five plain words." />
      <SelectField label="Suggested day" value={String(session.day)} onChange={(day) => set({ day: Number(day) })}
        options={DAYS.map((d, i) => ({ value: String(i), label: d }))} />
      <div>
        <Stepper label="Target minutes" value={session.minutes} min={5} max={45} onChange={(minutes) => set({ minutes })} />
        <p className="muted" aria-live="polite">These exercises work out to about {estimateMinutes(session.items, exercises)} minutes.</p>
      </div>

      <div>
        <h4 className="strong lead">Exercises</h4>
        <ol className="coach-rows">
          {session.items.map((item, i) => {
            const isOpen = item.id === openItem;
            const exercise = exercises.find((e) => e.id === item.exerciseId);
            return (
              <li key={item.id}>
                <button type="button" className="coach-open" id={`coach-item-${item.id}`} aria-expanded={isOpen} onClick={() => open(isOpen ? undefined : item.id)}>
                  <span><span className="strong">{nameOf(item.exerciseId)}</span>
                    <span className="muted">{doseWords(item, exercise?.perSide)}{item.essential ? ', in the 8-minute version' : ''}</span></span>
                  <span className="coach-caret" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                </button>
                {isOpen && (
                  <div className="stack coach-item">
                    <SelectField label="Exercise" value={item.exerciseId} options={options} onChange={(id) => {
                      const next = exercises.find((e) => e.id === id)!;
                      setItem({ id: item.id, exerciseId: id, essential: item.essential, ...next.dose });
                    }} />
                    <DoseFields dose={item} onChange={setItem} />
                    <Switch label="Keep in the 8-minute version" checked={item.essential} onChange={(essential) => setItem({ ...item, essential })} />
                    <div className="row">
                      <IconButton icon="up" label={`Move ${nameOf(item.exerciseId)} up`} disabled={i === 0} onClick={() => set({ items: moved(session.items, i, -1) })} />
                      <IconButton icon="down" label={`Move ${nameOf(item.exerciseId)} down`} disabled={i === session.items.length - 1} onClick={() => set({ items: moved(session.items, i, 1) })} />
                      <Button look="plain" icon="trash" onClick={() => { set({ items: session.items.filter((x) => x.id !== item.id) }); open(); }}>Remove</Button>
                    </div>
                    <p className="muted coach-id">ID {item.id}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="coach-add">
        <SelectField label="Add an exercise" value={adding} options={options} onChange={setAdding} />
        <Button icon="plus" onClick={addItem}>Add</Button>
      </div>

      <div className="coach-actions coach-foot">
        <Button icon="up" disabled={index === 0} onClick={() => onSessions(moved(phase.sessions, index, -1))}>Move earlier</Button>
        <Button icon="down" disabled={index === phase.sessions.length - 1} onClick={() => onSessions(moved(phase.sessions, index, 1))}>Move later</Button>
        <Button icon="plus" onClick={duplicate}>Duplicate</Button>
        <Button look="plain" icon="trash" onClick={() => {
          if (!window.confirm(`Remove the session "${session.title}"?`)) return;
          onSessions(phase.sessions.filter((s) => s.id !== session.id));
          onSelect({ phaseId: phase.id });
        }}>Remove session</Button>
      </div>
      <p className="muted coach-id">ID {session.id}</p>
    </div>
  );
}
