import { useState } from 'react';
import { estimateMinutes } from '../../domain/workout';
import type { CheckIn, Exercise, Rating, WorkoutItem, WorkoutLog } from '../../types';
import { Button } from '../../components/ui';
import { dayWords } from './words';

export const RATING_WORDS: Record<Rating, string> = { easy: 'Easy', right: 'Just right', hard: 'Hard' };
const MOOD_WORDS: Record<CheckIn, string> = { good: 'Good', tired: 'Tired' };

/** A few at a time, so a long history never becomes a wall. */
export function Paged<T>({ items, label, page = 10, children }: { items: T[]; label: string; page?: number; children: (item: T) => React.ReactNode }) {
  const [shown, setShown] = useState(page);
  return (
    <>
      <ul className="prog-list">{items.slice(0, shown).map(children)}</ul>
      {items.length > shown && <Button wide aria-label={`Show more ${label}`} onClick={() => setShown(shown + page)}>Show more</Button>}
    </>
  );
}

function setsWords(item: WorkoutItem) {
  if (item.setsDone === 0) return 'Skipped';
  const amount = item.reps !== undefined ? `${item.reps}` : `${item.seconds} seconds`;
  return `${item.setsDone} ${item.setsDone === 1 ? 'set' : 'sets'} of ${amount}`;
}

/** Start to finish, unless she paused for so long that the number would mean nothing. */
function minutesWords(log: WorkoutLog, exercises: Exercise[]) {
  const minutes = Math.max(1, Math.round((Date.parse(log.finishedAt) - Date.parse(log.startedAt)) / 60_000));
  return minutes > 2 * estimateMinutes(log.items, exercises) ? null : `${minutes} min`;
}

export function History({ logs, exercises }: { logs: WorkoutLog[]; exercises: Exercise[] }) {
  return (
    <Paged items={logs} label="sessions" page={5}>
      {(log) => (
        <li key={log.id}>
          <details className="prog-session">
            <summary>
              <span className="grow">
                <span className="muted prog-meta">{[dayWords(log.finishedAt), minutesWords(log, exercises)].filter(Boolean).join(' · ')}</span>
                <span className="strong lead prog-meta">{log.title}</span>
                <span className="prog-chips">
                  <span className="prog-chip"><span className="visually-hidden">Checked in as </span>{MOOD_WORDS[log.checkIn]}</span>
                  {log.rating && <span className="prog-chip"><span className="visually-hidden">Felt </span>{RATING_WORDS[log.rating]}</span>}
                  {log.short && <span className="prog-chip">Short version</span>}
                </span>
                {log.status === 'stopped' && <span className="prog-meta">Stopped early to take care</span>}
              </span>
            </summary>
            <ul className="prog-moves">
              {log.items.map((item) => {
                const exercise = exercises.find((e) => e.id === item.exerciseId);
                return (
                  <li key={item.itemId}>
                    <span>{exercise?.name ?? 'A retired exercise'}</span>
                    <span className="muted">{setsWords(item)}{item.level !== 'standard' && item.setsDone > 0 ? `, ${item.level} version` : ''}</span>
                  </li>
                );
              })}
            </ul>
            {log.note.trim() && <p className="prog-note prog-session-note">{log.note.trim()}</p>}
          </details>
        </li>
      )}
    </Paged>
  );
}
