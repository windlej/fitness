import { useState } from 'react';
import { uid } from '../app/uid';
import { phaseOf, setOverlay, useApp } from '../app/store';
import { addItem, mergeSession, newItem } from '../domain/merge';
import type { Exercise, Session } from '../types';
import { Button, Sheet } from './ui';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Adds a move to a session, every week that session comes up. */
export function AddToSession({ exercise }: { exercise: Exercise }) {
  const state = useApp((s) => s);
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<Session | null>(null);

  const add = (session: Session) => {
    setOverlay(addItem(state.overlay, session.id, newItem(exercise, `mine-${uid()}`)));
    setAdded(session);
  };
  const close = () => setOpen(false);

  return (
    <>
      <Button big wide onClick={() => { setAdded(null); setOpen(true); }}>Add to a session</Button>
      <Sheet open={open} onClose={close} title={added ? 'Added' : 'Which session?'}>
        {added ? (
          <div className="stack">
            <p className="lead" role="status">{exercise.name} is now in {added.title}, every week it comes up.</p>
            <a className="btn btn-main btn-wide" href={`#/plan/${added.id}`}>Open the session</a>
            <Button wide onClick={close}>Done</Button>
          </div>
        ) : (
          <ul className="ex-list">
            {phaseOf(state).sessions.map((s) => {
              const has = mergeSession(s, state.overlay, state.exercises).items.some((i) => i.exerciseId === exercise.id);
              return (
                <li key={s.id}>
                  <button type="button" className="ex-row" onClick={() => add(s)}>
                    <span className="ex-words">
                      <span className="strong lead">{s.title}</span>
                      <span className="muted">{DAYS[s.day]}{has ? '. Already includes it' : ''}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Sheet>
    </>
  );
}
