import { useSyncExternalStore } from 'react';
import { go } from '../app/router';
import { useApp } from '../app/store';
import { sessionsThisMonth } from '../domain/consistency';
import { toISODate } from '../domain/dates';
import { sessionsDone } from '../domain/stats';
import { dayWords } from '../screens/progress/words';
import { PathRibbon } from './PathRibbon';
import './side.css';

const WIDE = '(min-width: 900px)';

/** True only where there is room for a second column. Below that it is never rendered. */
export function useWide() {
  return useSyncExternalStore(
    (cb) => { const m = matchMedia(WIDE); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => matchMedia(WIDE).matches,
  );
}

/** Never repeats the main column: Progress gets only the path, Plan only the recent sessions. */
export function SideColumn({ at }: { at: string }) {
  const logs = useApp((s) => s.logs);
  const now = toISODate(new Date());
  const month = sessionsThisMonth(logs, now);
  const total = sessionsDone(logs);
  const recent = [...logs].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt)).slice(0, 2);

  return (
    <aside className="side stack" aria-label="At a glance">
      {at !== 'plan' && <PathRibbon onOpen={() => go('/plan')} />}
      {at !== 'progress' && (
        <section className="card stack-s">
          <h2 className="subtitle">{month ? 'This month' : 'Recently'}</h2>
          {month > 0 && <p className="lead">{month} {month === 1 ? 'session' : 'sessions'}</p>}
          {recent.length ? (
            <ul className="stack-s">
              {recent.map((l) => <li key={l.id}><span className="strong">{l.title}</span><span className="muted side-when">{dayWords(l.finishedAt)}</span></li>)}
            </ul>
          ) : <p className="muted">Your sessions will gather here, one sun at a time.</p>}
          {total > 0 && <a href="#/progress">See your progress</a>}
        </section>
      )}
    </aside>
  );
}
