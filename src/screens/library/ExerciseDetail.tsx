import { useState } from 'react';
import { doseWords, POSITION_WORDS } from '../../app/labels';
import { exerciseById, useApp } from '../../app/store';
import { AddToSession } from '../../components/AddMove';
import { AddToToday } from '../../components/AddToToday';
import { Figure } from '../../components/Figure';
import { Icon } from '../../components/Icon';
import { Button, Page, Segmented } from '../../components/ui';
import { VideoPanel } from '../../components/VideoPanel';
import { whyNotAddable } from '../../domain/library';
import type { Exercise } from '../../types';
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

          {whyNotAddable(e) ? <p className="lead">{whyNotAddable(e)}</p> : <div className="stack-s"><AddToToday exercise={e} big /><AddToSession exercise={e} /></div>}
        </div>
      </Page>
    </div>
  );
}
