import { useId } from 'react';
import { MUSCLE_WORDS } from '../app/labels';
import type { Muscle } from '../types';
import './muscle-bars.css';

const listWords = (words: string[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);

/** Sets per muscle area, busiest first. The text carries the meaning; the bars are a picture of it. */
export function MuscleBars({ data, caption }: { data: { muscle: Muscle; sets: number }[]; caption: string }) {
  const id = useId();
  const worked = data.filter((d) => d.sets > 0).sort((a, b) => b.sets - a.sets);
  const rest = data.filter((d) => d.sets <= 0).map((d) => MUSCLE_WORDS[d.muscle].toLowerCase());
  const most = worked[0]?.sets ?? 1;
  return (
    <div className="mbars">
      <p className="muted" id={id}>{caption}</p>
      {worked.length > 0 && (
        <ul className="mbars-list" aria-labelledby={id}>
          {worked.map((d) => (
            <li key={d.muscle}>
              <span className="mbars-name">{MUSCLE_WORDS[d.muscle]}</span>
              <span className="mbars-count num">{d.sets} {d.sets === 1 ? 'set' : 'sets'}</span>
              <span className="mbars-bar" style={{ width: `${(100 * d.sets) / most}%` }} aria-hidden="true" />
            </li>
          ))}
        </ul>
      )}
      {rest.length > 0 && <p className="mbars-rest">No sets yet for {listWords(rest)}.</p>}
    </div>
  );
}
