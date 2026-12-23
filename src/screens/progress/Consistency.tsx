import { sessionsThisMonth, weeksInMotion } from '../../domain/consistency';
import { sessionsDone } from '../../domain/stats';
import type { WorkoutLog } from '../../types';
import { Suns } from './Suns';
import { SMALL } from './words';

/** The top card: this month, or everything so far while the month is still new. Never a zero. */
export function Consistency({ logs, line, today }: { logs: WorkoutLog[]; line: string; today: string }) {
  const total = sessionsDone(logs);
  const month = sessionsThisMonth(logs, today);
  const weeks = weeksInMotion(logs, today);
  const count = month || total;

  return (
    <section className="card prog-top stack-s" aria-labelledby="prog-top">
      <h2 className="subtitle" id="prog-top">{month ? 'This month' : 'Your consistency'}</h2>
      {count > 0 && (
        <p className="prog-count">
          <span className="display num">{count}</span>
          <span className="lead">{count === 1 ? 'session' : 'sessions'}{month ? '' : ' altogether'}</span>
        </p>
      )}
      {weeks > 0 && <p className="strong">{weeks === 1 ? 'One week' : `${SMALL[weeks] ?? weeks} weeks`} in motion</p>}
      <p className="lead">{line}</p>
      {total > 0 ? <Suns count={total} /> : (
        <>
          <div className="prog-ghost-suns" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <span key={i} />)}</div>
          {logs.length === 0 && <p className="muted">Your sessions will gather here, one sun at a time.</p>}
        </>
      )}
      {month > 0 && total > month && <p className="muted">{total} sessions altogether</p>}
    </section>
  );
}
