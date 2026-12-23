import { useState } from 'react';
import { phaseOf, sessionForHer, setOverlay, today as todayISO, useApp } from '../../app/store';
import { DaySun, MARK_WORDS, type DayMark } from '../../components/DaySun';
import { Button, IconButton, Sheet } from '../../components/ui';
import { addDays, mondayOf, toISODate } from '../../domain/dates';
import { clearWeekMoves, moveOccurrence } from '../../domain/merge';
import { weekOccurrences } from '../../domain/schedule';
import { estimateMinutes } from '../../domain/workout';
import { SAFETY } from '../../safety/copy';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const shortDate = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

interface Row { key: string; date: string; mark: DayMark; title: string; meta: string; href?: string; movable: boolean }

export function Week() {
  const state = useApp((s) => s);
  const { overlay, logs, exercises, position } = state;
  const today = todayISO();
  const thisMonday = mondayOf(today);
  const [offset, setOffset] = useState(0);
  const [moving, setMoving] = useState<Row | null>(null);
  const [said, setSaid] = useState('');
  const monday = addDays(thisMonday, offset * 7);
  const past = offset < 0;
  const phase = phaseOf(state);
  // Nothing to look back on before she began.
  const first = [position?.since, ...logs.map((l) => toISODate(new Date(l.finishedAt)))].filter(Boolean).sort()[0] ?? today;

  const planned = weekOccurrences(phase, overlay, logs, monday, today);
  const rows: Row[] = planned
    // A week gone by shows what she did, not what she didn't.
    .filter((o) => !past || o.status === 'done')
    .map((o) => {
      const session = phase.sessions.find((s) => s.id === o.sessionId)!;
      const hers = sessionForHer(state, session);
      return {
        key: o.key, date: o.date, mark: o.status, title: session.title, href: `#/plan/${session.id}`,
        meta: `${estimateMinutes(hers.items, exercises)} minutes. ${session.focus}`,
        movable: !past && o.status !== 'done',
      };
    });
  // Extra sessions, and ones from another phase, still count.
  const listed = new Set(planned.map((o) => o.key));
  for (const log of logs) {
    const date = toISODate(new Date(log.finishedAt));
    if (log.status !== 'done' || listed.has(log.occurrenceKey) || mondayOf(date) !== monday) continue;
    rows.push({ key: log.id, date, mark: 'done', title: log.title, meta: 'Done', movable: false });
  }

  const dayName = (date: string) => DAYS[DAYS.findIndex((_, i) => addDays(monday, i) === date)];
  /** A session already on that day, which would trade places with the one being moved. */
  const partner = (date: string) => rows.find((r) => r.date === date && r.movable && r.key !== moving?.key);
  const move = (date: string) => {
    if (!moving || date === moving.date) return setMoving(null);
    const other = partner(date);
    let next = moveOccurrence(overlay, moving.key, date);
    if (other) next = moveOccurrence(next, other.key, moving.date);
    setOverlay(next);
    const after = weekOccurrences(phase, next, logs, monday, today).map((o) => o.date).sort();
    const close = after.some((d, i) => i > 0 && addDays(after[i - 1], 1) === d);
    setSaid([
      other ? `${moving.title} and ${other.title} swapped.` : `${moving.title} moved to ${dayName(date)}.`,
      close ? SAFETY.backToBack : '',
    ].join(' ').trim());
    setMoving(null);
  };
  const moved = !past && planned.some((o) => o.moved);
  const title = offset === 0 ? 'This week' : offset === 1 ? 'Next week' : offset === -1 ? 'Last week' : `Week of ${shortDate(monday)}`;

  return (
    <section className="card plan-week" aria-label={title}>
      <div className="plan-week-head">
        <IconButton icon="back" label="Previous week" disabled={monday <= mondayOf(first)} onClick={() => { setSaid(''); setOffset(offset - 1); }} />
        <div aria-live="polite">
          <h2 className="subtitle">{title}</h2>
          <p className="muted">{shortDate(monday)} to {shortDate(addDays(monday, 6))}</p>
        </div>
        <IconButton icon="forward" label="Next week" onClick={() => { setSaid(''); setOffset(offset + 1); }} />
      </div>

      <ol>
        {DAYS.map((day, i) => {
          const date = addDays(monday, i);
          const here = rows.filter((r) => r.date === date);
          return (
            <li key={day} className="plan-day" aria-current={date === today ? 'date' : undefined}>
              <div className="plan-day-mark">
                <DaySun mark={here[0]?.mark ?? 'rest'} />
                <span aria-hidden="true">{day.slice(0, 3)}</span>
                <span className="visually-hidden">{day}, {here.length ? '' : MARK_WORDS.rest}</span>
              </div>
              <div className="plan-day-body">
                {here.length === 0 && <p className="muted" aria-hidden="true">Rest</p>}
                {here.map((r) => {
                  const words = (
                    <>
                      <span className="strong lead">{r.title}</span>
                      <span className="muted">{r.meta}</span>
                      <span className="visually-hidden">, {MARK_WORDS[r.mark]}</span>
                    </>
                  );
                  return (
                    <div key={r.key} className="plan-session">
                      {r.href ? <a className="plan-link" href={r.href}>{words}</a> : <div className="plan-link">{words}</div>}
                      {r.movable && <IconButton icon="more" className="plan-move" label={`Change day for ${r.title}`} onClick={() => setMoving(r)} />}
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
      {past && rows.length === 0 && <p className="muted">A quiet week.</p>}
      <p className="plan-said" role="status">{said}</p>
      {moved && <Button look="plain" onClick={() => { setOverlay(clearWeekMoves(overlay, monday)); setSaid('Back to the usual days.'); }}>Back to the usual days</Button>}

      <Sheet open={moving !== null} onClose={() => setMoving(null)} title="Change day">
        <div className="stack-s">
          <p className="lead">{moving?.title}</p>
          {DAYS.map((day, i) => {
            const date = addDays(monday, i);
            const now = date === moving?.date;
            return (
              <button key={day} type="button" className={`plan-pick ${now ? 'plan-pick-now' : ''}`} aria-current={now || undefined} onClick={() => move(date)}>
                <span className="strong">{day}</span><span>{now ? 'Here now' : partner(date) ? `Swap with ${partner(date)!.title}` : 'Move here'}</span>
              </button>
            );
          })}
        </div>
      </Sheet>
    </section>
  );
}
