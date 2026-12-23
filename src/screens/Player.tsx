import { useEffect, useState } from 'react';
import { buzz, unlockSound, useWakeLock } from '../app/cues';
import { go } from '../app/router';
import { dispatch, endWorkout, getState, useApp } from '../app/store';
import { ExercisePicker } from '../components/ExercisePicker';
import { useOnline, VideoPanel } from '../components/VideoPanel';
import { Button, IconButton } from '../components/ui';
import { SAFETY } from '../safety/copy';
import type { Exercise, Level, WorkoutItem } from '../types';
import { SafetySheet } from './player/SafetySheet';
import { SafetyStop, type StopKind } from './player/SafetyStop';
import { BreathStage, RestStage, SunStage } from './player/Stage';
import { useAnnounce } from './player/useAnnounce';
import { seconds, useTimer } from './player/useTimer';
import './player.css';

const LEVELS: Level[] = ['easier', 'standard', 'harder'];

/** Only the coach can add jumping or heavy core work, so she cannot step up into it. */
function canGoUp(e: Exercise, level: Level): boolean {
  if (level === 'easier') return true;
  return level === 'standard' && !!e.harder && !e.harder.impact && e.harder.coreLoad !== 'high';
}

const variationOf = (e: Exercise, level: Level) => (level === 'standard' ? null : e[level]);

/** Holds stop when she looks away; rest carries on. */
function pauseHold() {
  const timer = getState().active?.timer;
  if (timer?.kind === 'hold') dispatch({ type: 'pause' });
  else if (timer) dispatch({ type: 'checkpoint' });
}

export function Player() {
  const active = useApp((s) => s.active);
  const exercises = useApp((s) => s.exercises);
  const alwaysShowVideos = useApp((s) => s.settings.alwaysShowVideos);
  const online = useOnline();
  const [ended, setEnded] = useState<StopKind | null>(null);
  const [sheet, setSheet] = useState<'closed' | 'choose' | 'doming'>('closed');
  const [swapping, setSwapping] = useState(false);
  // Which exercise her show or hide choice belongs to, so each one starts closed.
  const [videoChoice, setVideoChoice] = useState({ for: '', open: false });
  const [praise, setPraise] = useState('');

  const item: WorkoutItem | undefined = active?.items[active.index];
  const exercise = exercises.find((e) => e.id === item?.exerciseId);
  const timer = active?.timer ?? null;
  const left = useTimer(timer);
  const announcement = useAnnounce(active, exercise?.name ?? '', left);
  const paused = !!active?.paused;
  useWakeLock(!!active && !paused && !ended);

  const stopKind = ended ?? [...(active?.symptoms ?? [])].reverse().find((s) => s.severity !== 'doming')?.severity as StopKind | undefined;
  const away = !stopKind && (!active || active.stage === 'finished');
  useEffect(() => {
    if (away) go(active ? '/finish' : '/today', true);
  }, [away, active]);

  useEffect(() => {
    const hide = () => { if (document.hidden) pauseHold(); };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      pauseHold();
    };
  }, []);

  useEffect(() => { setPraise(''); }, [item?.exerciseId]);
  useEffect(() => {
    if (!praise) return;
    const id = setTimeout(() => setPraise(''), 5000);
    return () => clearTimeout(id);
  }, [praise]);

  if (stopKind) {
    return (
      <SafetyStop kind={stopKind} ended={!!ended} onHome={() => go('/today', true)}
        onEnd={() => { setEnded(stopKind); void endWorkout('stopped'); }} />
    );
  }
  if (!active || !item || !exercise || away) return null;

  const variation = variationOf(exercise, item.level);
  const range = variation?.range ?? 1;
  const resting = timer?.kind === 'rest';
  const holding = timer?.kind === 'hold';
  const timed = item.seconds !== undefined;
  const reps = item.reps ?? 0;
  const set = Math.min(item.setsDone + 1, item.sets);
  const sideWord = exercise.perSide ? (item.side === 0 ? 'Left side' : 'Right side') : '';
  const holdLeft = holding ? left : (item.seconds ?? 0) * 1000;

  const videoKey = `${item.itemId}:${exercise.id}`;
  const videoOpen = !!exercise.video && (videoChoice.for === videoKey ? videoChoice.open : alwaysShowVideos);

  const resume = () => { unlockSound(); dispatch({ type: 'resume' }); };
  const startHold = () => { unlockSound(); dispatch({ type: 'startHold' }); buzz(); };
  const countRep = () => { unlockSound(); dispatch({ type: 'rep' }); buzz(12); };

  const tapSun = paused ? resume : timed ? (holding ? () => dispatch({ type: 'pause' }) : startHold) : countRep;
  const sunLabel = paused ? 'Resume'
    : timed ? (holding ? `Pause the hold, ${seconds(holdLeft)} seconds left` : `Start the ${item.seconds} second hold`)
    : `Count a rep, ${item.repsDone} of ${reps}`;

  const stageProps = {
    move: exercise.figure, range, paused, label: sunLabel, onTap: tapSun,
    rays: timed ? 12 : reps,
    lit: timed ? Math.floor((1 - holdLeft / ((item.seconds ?? 1) * 1000)) * 12 + 0.001) : item.repsDone,
  };

  const main = paused ? { label: 'Resume', act: resume }
    : resting ? { label: 'Skip rest', act: () => dispatch({ type: 'skipRest' }) }
    : timed ? (holding ? { label: 'Pause hold', act: () => dispatch({ type: 'pause' }) } : { label: 'Start hold', act: startHold })
    : { label: 'Finish set', act: () => { unlockSound(); dispatch({ type: 'finishSet' }); buzz(); } };

  const step = (by: 1 | -1) => {
    const level = LEVELS[LEVELS.indexOf(item.level) + by];
    dispatch({ type: 'setLevel', level });
    const name = variationOf(exercise, level)?.name ?? exercise.name;
    setPraise(by < 0 ? `Good call. ${name}.` : `Now: ${name}.`);
  };

  return (
    <main className="player" onPointerDown={unlockSound}>
      <div className="player-top">
        <IconButton icon="close" label="Close. Your workout stays saved." onClick={() => go('/today')} />
        <Button icon="alert" className="player-safety" onClick={() => { dispatch({ type: 'pause' }); setSheet('choose'); }}>{SAFETY.button}</Button>
        {paused ? <span className="player-gap" /> : <IconButton icon="pause" label="Pause the workout" onClick={() => dispatch({ type: 'pause' })} />}
      </div>

      <header className="player-name">
        <h1 className="title" tabIndex={-1}>{exercise.name}</h1>
        <p className="muted" role="status">{praise || `Move ${active.index + 1} of ${active.items.length}${variation ? `. ${variation.name}` : ''}`}</p>
      </header>

      <div className={videoOpen && !online ? 'player-space noted' : 'player-space'}>
        {videoOpen && !online && <VideoPanel video={exercise.video!} exerciseName={exercise.name} />}
        {videoOpen && online ? <VideoPanel video={exercise.video!} exerciseName={exercise.name} />
          : resting ? <RestStage move={exercise.figure} range={range} left={left} paused={paused} />
          : exercise.pattern === 'breath' && !timed ? <BreathStage key={`${videoKey}:${item.setsDone}`} {...stageProps} onBreath={() => dispatch({ type: 'rep' })} />
          : <SunStage key={videoKey} {...stageProps} />}
      </div>

      <div className="player-counter">
        {resting ? (
          <>
            <div className="grow">
              <p className="lead"><span className="strong">Next:</span> {exercise.name}</p>
              <p className="muted">Set {set} of {item.sets}{sideWord && `, ${sideWord.toLowerCase()}`}</p>
            </div>
            <Button onClick={() => dispatch({ type: 'addRest', seconds: 15 })}>Add 15 seconds</Button>
          </>
        ) : (
          <>
            {timed && <p className="player-count num" role="timer" aria-label={`${seconds(holdLeft)} seconds left`}>{seconds(holdLeft)}</p>}
            <div className="grow">
              <p className="subtitle num">{timed ? 'seconds' : `${item.repsDone} of ${reps} ${exercise.pattern === 'breath' ? 'breaths' : 'reps'}`}</p>
              <p className="muted">Set {set} of {item.sets}{sideWord && <>, <span className="strong">{sideWord.toLowerCase()}</span></>}</p>
            </div>
            {!timed && <Button icon="undo" disabled={paused || item.repsDone === 0} onClick={() => dispatch({ type: 'undoRep' })}>Undo</Button>}
          </>
        )}
      </div>

      <section className="player-cues stack-s" aria-label="How to do it">
        {variation && <p className="lead strong">{variation.how}</p>}
        <ul className="stack-s lead">{exercise.cues.map((c) => <li key={c}>{c}</li>)}</ul>
        <p className="lead muted">{exercise.breathing}</p>
        <details key={exercise.id}>
          <summary>More</summary>
          <p><span className="strong">Common mistake:</span> {exercise.mistake}</p>
        </details>
      </section>

      <div className="player-actions">
        <div className="player-main">
          <IconButton icon="back" label="Back to the previous exercise" disabled={active.index === 0} onClick={() => dispatch({ type: 'back' })} />
          <Button look="main" big onClick={main.act}>{main.label}</Button>
          <Button aria-label="Skip this exercise" onClick={() => dispatch({ type: 'skip' })}>Skip</Button>
        </div>
        <div className="player-adjust">
          <Button disabled={item.level === 'easier'} onClick={() => step(-1)}>Easier</Button>
          <Button disabled={!canGoUp(exercise, item.level)} onClick={() => step(1)}>Harder</Button>
          <Button onClick={() => setSwapping(true)}>Swap</Button>
          {exercise.video && (
            <Button aria-pressed={videoOpen} onClick={() => setVideoChoice({ for: videoKey, open: !videoOpen })}>{videoOpen ? 'Hide video' : 'Watch video'}</Button>
          )}
        </div>
      </div>

      <p className="visually-hidden" aria-live="polite">{announcement}</p>

      <ExercisePicker open={swapping} title={`Swap ${exercise.name.toLowerCase()}`} similarTo={exercise} onClose={() => setSwapping(false)}
        onPick={(e) => { if (e.formChecked) dispatch({ type: 'swap', exerciseId: e.id }); setSwapping(false); }} />

      <SafetySheet view={sheet} alreadyEasier={item.level === 'easier'} onClose={() => setSheet('closed')}
        onPick={(id, severity) => {
          setSheet('closed');
          dispatch({ type: 'symptom', symptom: { at: new Date().toISOString(), id, exerciseId: exercise.id, severity } });
        }}
        onDoming={() => {
          dispatch({ type: 'symptom', symptom: { at: new Date().toISOString(), id: 'doming', exerciseId: exercise.id, severity: 'doming' } });
          setSheet('doming');
        }}
        onMakeEasier={() => {
          if (item.level === 'easier') dispatch({ type: 'skip' });
          else {
            dispatch({ type: 'setLevel', level: 'easier' });
            setPraise(`Good call. ${exercise.easier.name}.`);
          }
          dispatch({ type: 'resume' });
          setSheet('closed');
        }} />
    </main>
  );
}
