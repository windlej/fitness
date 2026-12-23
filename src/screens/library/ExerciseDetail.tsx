import { uid } from '../../app/uid';
import { useState } from 'react';
import { doseWords, POSITION_WORDS } from '../../app/labels';
import { exerciseById, phaseOf, setOverlay, useApp } from '../../app/store';
import { Figure } from '../../components/Figure';
import { Icon } from '../../components/Icon';
import { Button, Page, Segmented, Sheet } from '../../components/ui';
import { VideoPanel } from '../../components/VideoPanel';
import { addItem, mergeSession, newItem } from '../../domain/merge';
import type { Exercise, Session } from '../../types';
import { equipmentList, muscleList } from './ExerciseRow';

const back = <a className="btn btn-quiet btn-icon" href="#/library" aria-label="Back to the library"><Icon name="back" /></a>;

export function ExerciseDetail({ id }: { id: string }) {
  const exercise = useApp((s) => exerciseById(s, id));
  if (!exercise) {
    return <Page title="Not here" action={back}><p className="lead">That exercise isn’t in the library any more.</p></Page>;
  }
  return <Detail exercise={exercise} />;
}

function Detail({ exercise: e }: { exercise: Exercise }) {
  const settings = useApp((s) => s.settings);
  const [version, setVersion] = useState<'standard' | 'easier'>('standard');
  const [video, setVideo] = useState(settings.alwaysShowVideos);
  const harder = e.harder && !e.harder.impact && e.harder.coreLoad !== 'high' ? e.harder : null;
  const shows = e.easier.range !== undefined && e.easier.range < 1;

  return (
    <div className="lib-detail">
      <Page title={e.name} action={back}>
        <div className="stack-l">
          <section className="card stack" aria-label="How it moves">
            {e.video && video ? <VideoPanel video={e.video} exerciseName={e.name} /> : (
              <>
                <Figure move={e.figure} range={version === 'easier' ? e.easier.range : 1} />
                {shows && (
                  <Segmented label="Version shown" hideLabel value={version} onChange={setVersion}
                    options={[{ value: 'standard', label: 'Standard' }, { value: 'easier', label: 'Easier' }]} />
                )}
              </>
            )}
            {e.video && <Button wide icon={video ? undefined : 'video'} onClick={() => setVideo(!video)}>{video ? 'Show the figure' : 'Watch video'}</Button>}
          </section>

          <section className="stack">
            <h2 className="subtitle">How to do it</h2>
            <ul className="lib-cues lead">{e.cues.map((c) => <li key={c}>{c}</li>)}</ul>
          </section>

          <dl className="lib-facts">
            <div><dt>Breathing</dt><dd>{e.breathing}</dd></div>
            <div><dt>Common mistake</dt><dd>{e.mistake}</dd></div>
            <div><dt>Easier: {e.easier.name}</dt><dd>{e.easier.how}</dd></div>
            {harder && <div><dt>Harder: {harder.name}</dt><dd>{harder.how}</dd></div>}
            <div><dt>Usual amount</dt><dd>{doseWords(e.dose, e.perSide)}</dd></div>
            <div><dt>Muscles</dt><dd>{muscleList(e.muscles)}</dd></div>
            <div><dt>Equipment</dt><dd>{equipmentList(e)}</dd></div>
            <div><dt>Position</dt><dd>{POSITION_WORDS[e.position]}</dd></div>
          </dl>

          <AddToSession exercise={e} />
        </div>
      </Page>
    </div>
  );
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function AddToSession({ exercise }: { exercise: Exercise }) {
  const state = useApp((s) => s);
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<Session | null>(null);

  if (!exercise.formChecked) return <p className="lead">Your coach is still checking this one, so it can’t go in a plan yet.</p>;
  if (exercise.impact || exercise.coreLoad === 'high') return <p className="lead">Only your coach can add this one to a session.</p>;

  const add = (session: Session) => {
    setOverlay(addItem(state.overlay, session.id, newItem(exercise, `mine-${uid()}`)));
    setAdded(session);
  };
  const close = () => setOpen(false);

  return (
    <>
      <Button look="main" big wide onClick={() => { setAdded(null); setOpen(true); }}>Add to a session</Button>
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
