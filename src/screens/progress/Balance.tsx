import { useState } from 'react';
import { MUSCLE_WORDS } from '../../app/labels';
import { BodyMap } from '../../components/BodyMap';
import { MuscleBars } from '../../components/MuscleBars';
import type { Muscle } from '../../types';

const STEPS = ['Not yet', 'Some', 'A good share', 'Most'];
const setWords = (n: number) => `${n} ${n === 1 ? 'set' : 'sets'}`;

/** Where her attention has gone, relative to the area she worked most. */
export function Balance({ data }: { data: { muscle: Muscle; sets: number }[] }) {
  const [selected, setSelected] = useState<Muscle | null>(null);
  const most = Math.max(1, ...data.map((d) => d.sets));
  const sets = Object.fromEntries(data.map((d) => [d.muscle, d.sets])) as Record<Muscle, number>;
  const levels = Object.fromEntries(data.map((d) => [d.muscle, Math.ceil((d.sets / most) * 3)])) as Record<Muscle, number>;
  const shown = selected ?? data.reduce((a, b) => (b.sets > a.sets ? b : a)).muscle;

  return (
    <div className="stack">
      <p className="muted">Finished sets in the last 4 weeks. Tap an area.</p>
      <BodyMap selected={selected} onSelect={setSelected} levels={levels}
        describe={(m) => `${MUSCLE_WORDS[m]}, ${STEPS[levels[m]].toLowerCase()}, ${setWords(sets[m])}`} />
      <ul className="prog-legend muted">
        {STEPS.map((s, i) => <li key={s}><span className={`prog-swatch prog-swatch-${i}`} aria-hidden="true" />{s}</li>)}
      </ul>
      <p role="status">
        <span className="strong">{MUSCLE_WORDS[shown]}: </span>
        {sets[shown] ? `you’ve been giving this area attention. ${setWords(sets[shown])}.` : 'no sets here in the last 4 weeks.'}
      </p>
      <details className="prog-as-list">
        <summary>See as a list</summary>
        <MuscleBars data={data} caption="Finished sets in the last 4 weeks" />
      </details>
    </div>
  );
}
