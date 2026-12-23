import { useState } from 'react';
import { phaseOf, today, useApp } from '../app/store';
import { DaySun } from '../components/DaySun';
import { Button, Sheet } from '../components/ui';
import { consistencyLine, heatWeeks } from '../domain/consistency';
import { addDays, toISODate } from '../domain/dates';
import { muscleBalance, notes, progressions } from '../domain/stats';
import { Balance } from './progress/Balance';
import { Consistency } from './progress/Consistency';
import { Empty } from './progress/Empty';
import { HeatStrip } from './progress/HeatStrip';
import { History, Paged } from './progress/History';
import { Notes } from './progress/Notes';
import { ShareBody } from './progress/ShareBody';
import { Hills } from './progress/Suns';
import { dayWords } from './progress/words';
import './progress.css';

export function Progress() {
  const state = useApp((s) => s);
  const { logs, decisions, exercises, plan, position, overlay } = state;
  const [sharing, setSharing] = useState(false);

  const now = today();
  const from = addDays(now, -27);
  const recent = logs.filter((l) => toISODate(new Date(l.finishedAt)) >= from);
  const balance = muscleBalance(recent, exercises);
  const moved = progressions(decisions, exercises);
  const written = notes(logs);
  const history = [...logs].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  const weeks = heatWeeks({ plan, position, overlay, logs, today: now });
  const line = consistencyLine({ logs, phase: phaseOf(state), overlay, today: now });

  return (
    <main className="page prog">
      <header className="page-head">
        <h1 className="display" tabIndex={-1}>Progress</h1>
      </header>
      <Consistency logs={logs} line={line} today={now} />
      <div className="prog-sky"><Hills /></div>

      <div className="card prog-sheet">
        <section className="stack" aria-labelledby="prog-weeks">
          <h2 className="subtitle" id="prog-weeks">{logs.length ? `Last ${weeks.length} weeks` : 'Your weeks'}</h2>
          {logs.length
            ? <HeatStrip weeks={weeks} />
            : <Empty art="weeks">Your weeks will fill in here. Rest days belong on it too.</Empty>}
        </section>

        <section className="stack" aria-labelledby="prog-muscles">
          <h2 className="subtitle" id="prog-muscles">Muscle balance</h2>
          {balance.some((b) => b.sets > 0)
            ? <Balance data={balance} />
            : <Empty art="body">{logs.length ? 'No sets in the last 4 weeks. They’ll show here when you’re back.' : 'Areas you work will appear here.'}</Empty>}
        </section>

        <section className="stack" aria-labelledby="prog-moved">
          <h2 className="subtitle" id="prog-moved">Movements progressed</h2>
          {moved.length ? (
            <Paged items={moved} label="movements">
              {(m) => (
                <li key={`${m.at}-${m.name}`} className="prog-row">
                  <span className="strong prog-move-name">{m.up && <DaySun mark="done" size={18} />}{m.name}</span>
                  {m.up ? (
                    <>
                      <span>{m.before} <span aria-hidden="true">→</span><span className="visually-hidden">to</span> {m.after}</span>
                      <span>A new version, on your terms.</span>
                    </>
                  ) : <span>{m.text}</span>}
                  <span className="muted">{dayWords(m.at)}</span>
                </li>
              )}
            </Paged>
          ) : <Empty art="lines">When a movement gets a new version, the moment will be marked here.</Empty>}
        </section>

        <section className="stack" aria-labelledby="prog-history">
          <h2 className="subtitle" id="prog-history">Recent sessions</h2>
          {history.length
            ? <History logs={history} exercises={exercises} />
            : <Empty art="lines">Each session will be here, with how you felt and what you did.</Empty>}
        </section>

        <section className="stack" aria-labelledby="prog-notes">
          <h2 className="subtitle" id="prog-notes">Your notes</h2>
          {written.length ? <Notes notes={written} />
            : <Empty art="lines">A few words after a session can help you notice change.</Empty>}
        </section>

        {logs.length > 0 && <Button look="main" big wide icon="share" onClick={() => setSharing(true)}>Share with coach</Button>}
      </div>

      <Sheet open={sharing} onClose={() => setSharing(false)} title="Share with coach"><ShareBody /></Sheet>
    </main>
  );
}
