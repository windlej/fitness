import { uid } from '../../app/uid';
import { useState } from 'react';
import { doseWords } from '../../app/labels';
import { exerciseById, phaseOf, sessionForHer, setOverlay, useApp } from '../../app/store';
import { go } from '../../app/router';
import { ExercisePicker } from '../../components/ExercisePicker';
import { Icon } from '../../components/Icon';
import { Button, Page, Sheet } from '../../components/ui';
import { addItem, newItem, putBackItem, restoreSession } from '../../domain/merge';
import { estimateMinutes } from '../../domain/workout';
import type { Exercise, MergedItem } from '../../types';
import { ItemSheet } from './ItemSheet';

const back = <a className="btn btn-quiet btn-icon" href="#/plan" aria-label="Back to the plan"><Icon name="back" /></a>;

const changeWords = (changes: string[]) => changes.map((c, n) => (n ? c[0].toLowerCase() + c.slice(1) : c)).join(', ');

export function SessionPage({ sessionId }: { sessionId: string }) {
  const state = useApp((s) => s);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [said, setSaid] = useState('');

  const session = state.plan.phases.filter((p) => p.status === 'published').flatMap((p) => p.sessions).find((s) => s.id === sessionId);
  if (!session) {
    return <Page title="Not here" action={back}><p className="lead">That session isn’t in your plan right now.</p></Page>;
  }

  const mine = sessionForHer(state, session);
  const current = phaseOf(state).sessions.some((s) => s.id === sessionId);
  const name = (id: string) => exerciseById(state, id)?.name ?? 'An exercise no longer in the library';
  const words = (i: MergedItem) => {
    const dose = doseWords(i, exerciseById(state, i.exerciseId)?.perSide);
    // A level she is working at, not one she chose here.
    return i.level !== 'standard' && !i.changes.some((c) => c.endsWith('version')) ? `${dose}, ${i.level} version` : dose;
  };
  const add = (e: Exercise) => {
    setOverlay(addItem(state.overlay, sessionId, newItem(e, `mine-${uid()}`)));
    setAdding(false);
    setSaid(`${e.name} added at the end.`);
  };

  return (
    <div className="plan-session-page">
      <Page title={session.title} action={back}>
        <div className="stack-l">
          <div className="stack-s">
            <p className="lead">About {estimateMinutes(mine.items, state.exercises)} minutes. {session.focus}.</p>
            <p className="muted">Tap a move to change it. Changes apply every week this session comes up.</p>
          </div>

          <section className="card" aria-label="Moves in order">
            <ol className="plan-items">
              {mine.items.map((i) => (
                <li key={i.id}>
                  <button type="button" className="plan-item" aria-haspopup="dialog" onClick={() => setEditing(i.id)}>
                    <span className="plan-item-words">
                      <span className="strong lead">{name(i.exerciseId)}</span>
                      <span className="muted">{words(i)}</span>
                      {i.changes.length > 0 && (
                        <span className="plan-mine">{i.addedByHer ? changeWords(i.changes) : `Your change: ${changeWords(i.changes)}`}</span>
                      )}
                    </span>
                    <Icon name="forward" />
                  </button>
                </li>
              ))}
            </ol>
            <Button wide icon="plus" onClick={() => setAdding(true)}>Add an exercise</Button>
          </section>

          {mine.removed.length > 0 && (
            <section aria-labelledby="plan-removed">
              <h2 className="subtitle" id="plan-removed">Taken out</h2>
              <ul>
                {mine.removed.map((i) => (
                  <li key={i.id} className="plan-removed">
                    <span className="muted">{name(i.exerciseId)}</span>
                    <Button aria-label={`Put back ${name(i.exerciseId)}`} onClick={() => { setOverlay(putBackItem(state.overlay, sessionId, i.id)); setSaid(`${name(i.exerciseId)} is back.`); }}>Put back</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="stack-s">
            {current && (
              <Button look="main" big wide onClick={() => go('/today')}>{state.active ? 'Go to your workout' : 'Start from Today'}</Button>
            )}
            {mine.changed && <Button look="plain" wide onClick={() => setRestoring(true)}>Restore coach’s version</Button>}
          </div>
          <p className="visually-hidden" role="status">{said}</p>
        </div>
      </Page>

      <ItemSheet session={mine} itemId={editing} onClose={() => setEditing(null)} onSaid={setSaid} />
      <ExercisePicker open={adding} title="Add an exercise" onPick={add} onClose={() => setAdding(false)} />
      <Sheet open={restoring} onClose={() => setRestoring(false)} title="Restore this session?">
        <div className="stack">
          <p className="lead">Your changes to {session.title} will go, including moves you added. Days you moved stay where they are.</p>
          <Button look="main" big wide onClick={() => { setOverlay(restoreSession(state.overlay, sessionId)); setRestoring(false); setSaid('Coach’s version restored.'); }}>Restore coach’s version</Button>
          <Button wide onClick={() => setRestoring(false)}>Keep my changes</Button>
        </div>
      </Sheet>
    </div>
  );
}
