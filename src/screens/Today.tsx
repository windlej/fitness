import { useEffect, useState } from 'react';
import { decideNotice } from '../app/notices';
import { go } from '../app/router';
import { discardWorkout, exerciseById, removeForToday, setFeeling, startWorkout, today as todayISO, todaysSession, useApp, type Feeling } from '../app/store';
import { DaySun, MARK_WORDS, type DayMark } from '../components/DaySun';
import { Icon } from '../components/Icon';
import { SafetyList } from '../components/SafetyList';
import { Welcome } from '../components/Welcome';
import { Sky } from '../components/Sky';
import { Button, SafetyNote, Segmented, Sheet } from '../components/ui';
import { addDays, mondayOf } from '../domain/dates';
import { weekNumber } from '../domain/schedule';
import { estimateMinutes, shorten } from '../domain/workout';
import { SAFETY } from '../safety/copy';
import { Notice } from './Notice';
import './today.css';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LONG_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const greeting = (hour: number) => (hour < 12 ? 'Good morning.' : hour < 18 ? 'Good afternoon.' : 'Good evening.');

export function Today() {
  const state = useApp((s) => s);
  const { active, exercises } = state;
  const today = todayISO();
  const monday = mondayOf(today);
  const { phase, week, next, session } = todaysSession(state, today);
  const extras = session.items.filter((i) => i.changes.includes('Added for today'));
  const shortItems = shorten(session.items, exercises);
  const full = estimateMinutes(session.items, exercises), short = estimateMinutes(shortItems, exercises);

  const feeling: Feeling = state.feeling?.date === today ? state.feeling.value : 'good';
  const [length, setLength] = useState<'full' | 'short'>(feeling === 'tired' ? 'short' : 'full');
  const choose = (f: Feeling) => { setFeeling(f); setLength(f === 'tired' ? 'short' : 'full'); };

  const [help, setHelp] = useState(false);
  const [confirmFresh, setConfirmFresh] = useState(false);
  const activeSets = active?.items.reduce((n, i) => n + i.setsDone, 0) ?? 0;

  // A session stopped for a symptom must be closed from its stop screen, never resumed or dropped here.
  const stopped = !!active?.symptoms.some((x) => x.severity !== 'doming');
  useEffect(() => { if (stopped) go('/workout', true); }, [stopped]);

  const doneCount = week.filter((o) => o.status === 'done').length;
  const allDone = !next;
  const doneToday = week.some((o) => o.status === 'done' && o.date === today);
  const dayWord = !next || next.date === today ? '' : next.date > today ? `Planned for ${LONG_DAYS[(new Date(`${next.date}T12:00`).getDay() + 6) % 7]}` : 'Ready whenever you are';
  const start = () => {
    // Once the week is full, extra sessions get their own key so they never overwrite a planned one.
    startWorkout(session, next?.key ?? `${today}:extra:${Date.now()}`, feeling === 'tired' ? 'tired' : 'good', length === 'short');
    go('/workout');
  };
  const notice = decideNotice(state, today);

  const weekNo = weekNumber(state.position, today);
  const following = state.plan.phases[state.plan.phases.findIndex((x) => x.id === phase.id) + 1];
  const context = weekNo === phase.weeks && following?.status === 'published' ? `Builds toward ${following.name}`
    : weekNo > phase.weeks ? `Part of ${phase.name}` : `Part of ${phase.name}, week ${weekNo}`;
  const [seen, setSeen] = useState<number | null>(null);
  const days = DAYS.map((d, i) => {
    const date = addDays(monday, i);
    const here = week.filter((o) => o.date === date);
    const mark: DayMark = here.some((o) => o.status === 'today') ? 'today' : here.some((o) => o.status === 'open') ? 'open' : here.length ? 'done' : 'rest';
    const titles = here.map((o) => phase.sessions.find((x) => x.id === o.sessionId)!.title).join(' and ');
    return { short: d, date, mark, about: here.length ? `${titles}${mark === 'done' ? ', done' : ''}` : 'rest day' };
  });

  return (
    <main className="today">
      <header className="today-head">
        <h1 className="display" tabIndex={-1}>{greeting(new Date().getHours())}</h1>
        <a className="btn btn-quiet btn-icon" href="#/settings" aria-label="Settings"><Icon name="gear" /></a>
      </header>
      <Sky rise={week.length ? 0.35 + 0.65 * (doneCount / week.length) : 0.5} className="today-sky" />

      <section className="card today-card stack" aria-label="Your session">
        {active ? (
          <>
            <div className="stack-s">
              <h2 className="title">{active.title}</h2>
              <p className="lead muted">
                {active.stage === 'finished' ? 'All done. Save how it felt.' : `Paused at ${exerciseById(state, active.items[active.index].exerciseId)?.name ?? 'your next move'}, ${active.index + 1} of ${active.items.length}.`}
              </p>
            </div>
            <Button look="main" big wide onClick={() => go(active.stage === 'finished' ? '/finish' : '/workout')}>Pick up where you left off</Button>
            <Button look="plain" onClick={() => (activeSets ? setConfirmFresh(true) : discardWorkout())}>Start fresh instead</Button>
            <Sheet open={confirmFresh} onClose={() => setConfirmFresh(false)} title="Start fresh?">
              <div className="stack">
                <p className="lead">{activeSets === 1 ? 'The set you did won’t be saved.' : `The ${activeSets} sets you did won’t be saved.`}</p>
                <Button look="main" big wide onClick={() => setConfirmFresh(false)}>Keep my session</Button>
                <Button wide onClick={() => { setConfirmFresh(false); discardWorkout(); }}>Start fresh</Button>
              </div>
            </Sheet>
          </>
        ) : (
          <>
            <Segmented label={SAFETY.checkIn.question} value={feeling} onChange={choose}
              options={[{ value: 'good', label: SAFETY.checkIn.options.good }, { value: 'tired', label: SAFETY.checkIn.options.tired }, { value: 'off', label: SAFETY.checkIn.options.off }]} />
            {feeling === 'off' ? (
              <>
                <SafetyNote title={SAFETY.feelsOff.title} icon="heart"><p>{SAFETY.feelsOff.body}</p></SafetyNote>
                <Button look="main" big wide onClick={() => setHelp(true)}>When to get help</Button>
                <Sheet open={help} onClose={() => setHelp(false)} title="When to get help"><SafetyList /></Sheet>
              </>
            ) : (
              <>
                <div className="today-session">
                  <div>
                    <h2 className="title">{allDone ? 'Your week is full' : doneToday ? 'Done for today' : session.title}</h2>
                    <p className="muted">{allDone ? `Rest, or repeat ${session.title}.` : doneToday ? `Next is ${session.title}, when you’re ready.` : [session.focus, dayWord].filter(Boolean).join('. ')}</p>
                    <p className="today-context">{context}</p>
                  </div>
                </div>
                {extras.map((i) => {
                  const name = exerciseById(state, i.exerciseId)!.name;
                  return (
                    <div key={i.id} className="row-between">
                      <span>Plus {name}, added for today{length === 'short' && full > short ? ' (longer version only)' : ''}</span>
                      <Button look="plain" aria-label={`Remove ${name}`} onClick={() => removeForToday(i.id)}>Remove</Button>
                    </div>
                  );
                })}
                {full > short && (
                  <Segmented label="Length" hideLabel value={length} onChange={setLength}
                    options={[{ value: 'full', label: `${full} minutes` }, { value: 'short', label: `${short} minutes` }]} />
                )}
                {feeling === 'tired' && <p>{SAFETY.tired.body}</p>}
                <Button look="main" big wide onClick={start}>Start</Button>
              </>
            )}
          </>
        )}

        <div>
          <ol className="week" aria-label="This week">
            {days.map((d, i) => (
              <li key={d.short}>
                <button type="button" aria-current={d.date === today ? 'date' : undefined} aria-pressed={seen === i}
                  aria-label={`${LONG_DAYS[i]}, ${MARK_WORDS[d.mark]}`} onClick={() => setSeen(seen === i ? null : i)}>
                  <DaySun mark={d.mark} />
                  <span aria-hidden="true">{d.short.slice(0, 2)}<span className="week-third">{d.short.slice(2)}</span></span>
                </button>
              </li>
            ))}
          </ol>
          <p className="week-about" role="status">{seen !== null && `${LONG_DAYS[seen]}: ${days[seen].about}`}</p>
        </div>
      </section>
      {notice && !active && <Notice notice={notice} />}
      <Welcome />
    </main>
  );
}
