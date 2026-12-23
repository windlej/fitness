import { useState, type KeyboardEvent } from 'react';
import { DaySun, MARK_WORDS } from '../../components/DaySun';
import type { HeatDay, HeatState, HeatWeek } from '../../domain/consistency';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const WORDS: Record<Exclude<HeatState, 'blank'>, string> = {
  done: MARK_WORDS.done, stopped: MARK_WORDS.stopped, rest: MARK_WORDS.rest, open: 'open', today: 'today',
};
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

const format = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00`).toLocaleDateString('en-US', options);
const shortDate = (iso: string) => format(iso, { month: 'short', day: 'numeric' });

function detail(day: HeatDay) {
  const when = format(day.date, { weekday: 'short', month: 'short', day: 'numeric' });
  const what = day.titles.join(' and ');
  if (day.state === 'done') return `${when}: ${what}`;
  if (day.state === 'rest') return `${when}: rest day`;
  return `${when}: ${what}, ${WORDS[day.state as 'open' | 'stopped' | 'today']}`;
}

/** Weeks of small marks. Each state has its own shape, so none of it depends on color. */
export function HeatStrip({ weeks }: { weeks: HeatWeek[] }) {
  const days = weeks.flatMap((w) => w.days);
  const [picked, setPicked] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  // One stop in the tab order: the day last visited, else the latest one.
  const stop = focus ?? days.filter((d) => d.state !== 'blank').at(-1)?.date;
  const chosen = days.find((d) => d.date === picked && d.state !== 'blank');
  const done = days.filter((d) => d.state === 'done').length;

  const onKey = (date: string) => (e: KeyboardEvent<HTMLTableElement | HTMLButtonElement>) => {
    const step = STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    const next = days[days.findIndex((d) => d.date === date) + step];
    if (!next || next.state === 'blank') return;
    setFocus(next.date);
    e.currentTarget.closest('table')?.querySelector<HTMLButtonElement>(`[data-date="${next.date}"]`)?.focus();
  };

  return (
    <div className="stack-s">
      <table className="prog-heat">
        <caption className="visually-hidden">{`Sessions on ${done} ${done === 1 ? 'day' : 'days'} in the last ${weeks.length} weeks`}</caption>
        <thead>
          <tr>
            <th scope="col"><span className="visually-hidden">Week of</span></th>
            {DAYS.map((d) => <th key={d} scope="col" abbr={d}><span aria-hidden="true">{d[0]}</span><span className="visually-hidden">{d}</span></th>)}
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.monday}>
              <th scope="row">{shortDate(w.monday)}</th>
              {w.days.map((day) => (
                <td key={day.date}>
                  {day.state === 'blank' ? <span className="prog-heat-blank" aria-hidden="true" /> : (
                    <button type="button" data-date={day.date} tabIndex={day.date === stop ? 0 : -1} aria-pressed={picked === day.date}
                      aria-label={`${format(day.date, { weekday: 'long', month: 'long', day: 'numeric' })}, ${WORDS[day.state]}`}
                      onClick={() => { setPicked(day.date); setFocus(day.date); }} onKeyDown={onKey(day.date)}>
                      <DaySun mark={day.state} size={20} />
                    </button>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p role="status">{chosen ? detail(chosen) : <span className="muted">Tap a day to see it.</span>}</p>
      <ul className="prog-legend muted">
        {(['done', 'rest', 'open', 'stopped'] as const).map((s) => (
          <li key={s}><DaySun mark={s} size={18} />{{ done: 'Done', rest: 'Rest', open: 'Open', stopped: 'Stopped to take care' }[s]}</li>
        ))}
      </ul>
    </div>
  );
}
