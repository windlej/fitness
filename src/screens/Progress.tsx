import { useState } from 'react';
import { today, useApp } from '../app/store';
import { MuscleBars } from '../components/MuscleBars';
import { Button, Sheet } from '../components/ui';
import { addDays, toISODate } from '../domain/dates';
import { muscleBalance, notes, progressions, sessionsDone } from '../domain/stats';
import { History, Paged } from './progress/History';
import { ShareBody } from './progress/ShareBody';
import { Suns } from './progress/Suns';
import { countWords, dayWords } from './progress/words';
import './progress.css';

export function Progress() {
  const logs = useApp((s) => s.logs);
  const decisions = useApp((s) => s.decisions);
  const exercises = useApp((s) => s.exercises);
  const [sharing, setSharing] = useState(false);

  const count = sessionsDone(logs);
  const from = addDays(today(), -27);
  const recent = logs.filter((l) => toISODate(new Date(l.finishedAt)) >= from);
  const balance = muscleBalance(recent, exercises);
  const moved = progressions(decisions, exercises);
  const written = notes(logs);
  const history = [...logs].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));

  return (
    <main className="page prog">
      <header className="page-head">
        <h1 className={count ? 'display' : 'title'} tabIndex={-1}>{count ? `${countWords(count)}.` : 'Your first session will show up here.'}</h1>
      </header>
      <Suns count={count} />

      <div className="card prog-sheet">
        {logs.length > 0 && <Button look="main" big wide icon="share" onClick={() => setSharing(true)}>Share with coach</Button>}

        <section className="stack" aria-labelledby="prog-muscles">
          <h2 className="subtitle" id="prog-muscles">Muscle balance</h2>
          {balance.some((b) => b.sets > 0)
            ? <MuscleBars data={balance} caption="Finished sets in the last 4 weeks" />
            : <p className="muted">The areas you work will show here, from the last 4 weeks.</p>}
        </section>

        <section className="stack" aria-labelledby="prog-moved">
          <h2 className="subtitle" id="prog-moved">Movements progressed</h2>
          {moved.length ? (
            <Paged items={moved} label="movements">
              {(m) => (
                <li key={`${m.at}-${m.name}`} className="prog-row">
                  <span className="strong">{m.name}</span>
                  <span>{m.text}</span>
                  <span className="muted">{dayWords(m.at)}</span>
                </li>
              )}
            </Paged>
          ) : <p className="muted">When you change to a new version of a movement, it will be listed here.</p>}
        </section>

        <section className="stack" aria-labelledby="prog-notes">
          <h2 className="subtitle" id="prog-notes">Your notes</h2>
          {written.length ? (
            <Paged items={written} label="notes">
              {(n) => (
                <li key={n.at} className="prog-row">
                  <p className="lead prog-note">{n.note}</p>
                  <span className="muted">{n.title} · {dayWords(n.at)}</span>
                </li>
              )}
            </Paged>
          ) : <p className="muted">Anything you write after a session is kept here.</p>}
        </section>

        <section className="stack" aria-labelledby="prog-history">
          <h2 className="subtitle" id="prog-history">Sessions</h2>
          {history.length
            ? <History logs={history} exercises={exercises} />
            : <p className="muted">Each session you do will be here, with its exercises.</p>}
        </section>
      </div>

      <Sheet open={sharing} onClose={() => setSharing(false)} title="Share with coach"><ShareBody /></Sheet>
    </main>
  );
}
