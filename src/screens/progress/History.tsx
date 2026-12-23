import { useState } from 'react';
import type { Exercise, Rating, WorkoutItem, WorkoutLog } from '../../types';
import { Button } from '../../components/ui';
import { dayWords } from './words';

const PAGE = 10;
const RATING_WORDS: Record<Rating, string> = { easy: 'Easy', right: 'Just right', hard: 'Hard' };

/** Ten at a time, so a long history never becomes a wall. */
export function Paged<T>({ items, label, children }: { items: T[]; label: string; children: (item: T) => React.ReactNode }) {
  const [shown, setShown] = useState(PAGE);
  return (
    <>
      <ul className="prog-list">{items.slice(0, shown).map(children)}</ul>
      {items.length > shown && <Button wide aria-label={`Show more ${label}`} onClick={() => setShown(shown + PAGE)}>Show more</Button>}
    </>
  );
}

function setsWords(item: WorkoutItem) {
  if (item.setsDone === 0) return 'Skipped';
  const amount = item.reps !== undefined ? `${item.reps}` : `${item.seconds} seconds`;
  return `${item.setsDone} ${item.setsDone === 1 ? 'set' : 'sets'} of ${amount}`;
}

export function History({ logs, exercises }: { logs: WorkoutLog[]; exercises: Exercise[] }) {
  return (
    <Paged items={logs} label="sessions">
      {(log) => (
        <li key={log.id}>
          <details className="prog-session">
            <summary>
              <span className="grow">
                <span className="strong">{log.title}</span>
                <span className="muted prog-meta">
                  {[dayWords(log.finishedAt), log.short && 'Short version', log.rating && RATING_WORDS[log.rating]].filter(Boolean).join(' · ')}
                </span>
                {log.status === 'stopped' && <span className="prog-meta">Stopped early to take care</span>}
              </span>
            </summary>
            <ul className="prog-moves">
              {log.items.map((item) => (
                <li key={item.itemId}>
                  <span>{exercises.find((e) => e.id === item.exerciseId)?.name ?? 'A retired exercise'}</span>
                  <span className="muted">{setsWords(item)}{item.level !== 'standard' && item.setsDone > 0 ? `, ${item.level} version` : ''}</span>
                </li>
              ))}
            </ul>
          </details>
        </li>
      )}
    </Paged>
  );
}
