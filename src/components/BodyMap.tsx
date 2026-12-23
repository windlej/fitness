import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { MUSCLE_WORDS } from '../app/labels';
import type { Muscle } from '../types';
import { Segmented } from './ui';
import './body-map.css';

type Side = 'front' | 'back';
/** shape draws one area; a pair is drawn on the left and mirrored, so both sides always match. */
interface Area { muscle: Muscle; pair?: boolean; shape: ReactNode }

const shoulders: Area = { muscle: 'shoulders', pair: true, shape: <path d="M104 90C88 90 76 99 75 113c0 9 4 15 9 16 7 1 13-6 17-15 3-8 7-15 7-20 0-3-1-4-4-4z" /> };
const arms: Area = { muscle: 'arms', pair: true, shape: <path d="M71 134c8-1 16 4 16 13-1 12-5 22-9 32-3 10-5 21-10 31-3 6-13 5-13-3 1-12 2-22 4-33 2-14 3-27 5-34 1-4 3-6 7-6z" /> };

// Listed top to bottom, which is also the keyboard order.
const AREAS: Record<Side, Area[]> = {
  front: [
    shoulders,
    { muscle: 'chest', pair: true, shape: <path d="M137 96c-10-4-20-3-25 3-5 7-9 16-7 22 3 7 12 9 20 8 8 0 12-4 12-9z" /> },
    arms,
    { muscle: 'obliques', pair: true, shape: <path d="M99 136c7 1 14 4 15 11 2 16 2 33-2 47-3 6-12 6-13-1 2-13 2-24-1-35-2-8-4-14-3-19 1-2 2-3 4-3z" /> },
    { muscle: 'deep-core', shape: <path d="M140 136c13 0 20 6 21 18 1 15 0 28-4 39-3 7-9 10-17 10s-14-3-17-10c-4-11-5-24-4-39 1-12 8-18 21-18z" /> },
    { muscle: 'pelvic-floor', shape: <path d="M108 208c10 3 21 4 32 4s22-1 32-4c4-1 6 2 5 6-5 14-20 25-37 25s-32-11-37-25c-1-4 1-7 5-6z" /> },
    { muscle: 'quads', pair: true, shape: <path d="M98 243c12-1 25 5 34 10 3 24-1 50-9 71-3 8-15 8-17 0-7-22-13-46-13-72 0-6 1-9 5-9z" /> },
  ],
  back: [
    shoulders,
    { muscle: 'upper-back', shape: <path d="M140 88c13 0 24 2 30 8 6 7 7 15 4 24-4 13-11 23-18 28-5 3-10 3-16 3s-11 0-16-3c-7-5-14-15-18-28-3-9-2-17 4-24 6-6 17-8 30-8z" /> },
    arms,
    { muscle: 'lower-back', shape: <path d="M117 158c14 5 32 5 46 0 4-1 6 1 6 5 0 9 1 17 3 25 1 4-1 7-5 8-17 5-37 5-54 0-4-1-6-4-5-8 2-8 3-16 3-25 0-4 2-6 6-5z" /> },
    { muscle: 'glutes', pair: true, shape: <path d="M112 203c13 0 25 5 25 18v10c0 12-9 18-21 18-14 0-24-8-24-21 0-15 7-25 20-25z" /> },
    { muscle: 'hamstrings', pair: true, shape: <path d="M99 255c11 3 22 3 32 0 2 23-2 47-9 68-3 8-14 8-16 0-6-20-11-42-12-63 0-4 1-6 5-5z" /> },
    { muscle: 'calves', pair: true, shape: <path d="M113 338c8 0 13 6 14 15 1 16-3 32-8 44-2 6-9 6-11 0-5-13-9-29-8-44 1-9 5-15 13-15z" /> },
  ],
};

const MIRROR = 'translate(280 0) scale(-1 1)';

/** One soft silhouette: the left half, mirrored, with the same round head as the moving figure. */
function Body() {
  const half = 'M142 58h-14v17c-3 7-13 8-25 9-17 1-31 11-33 28-2 14-5 26-7 40-3 20-7 36-10 56-4 6-8 14-7 22 2 10 14 11 18 2 2-6 3-13 4-20 7-16 12-32 16-48 2-7 4-13 6-18 3 10 5 20 5 30 0 14-5 26-8 40-3 16-1 30 1 46 3 22 9 42 11 62-3 14-3 28 0 44 2 14 4 28 3 40-5 4-13 7-14 14 0 6 5 8 12 8h20c6 0 9-4 8-10-1-20 4-38 6-56 1-14 0-26-3-38 4-18 9-36 11-56l2-30z';
  return (
    <g className="bm-body" aria-hidden="true">
      <circle cx="140" cy="36" r="28" />
      <path d={half} /><path d={half} transform={MIRROR} />
    </g>
  );
}

/** The bare silhouette, for places that only picture the map. */
export function BodyOutline() {
  return <svg className="bm-svg" viewBox="36 4 208 442"><Body /></svg>;
}

interface Props {
  selected: Muscle | null;
  onSelect: (m: Muscle | null) => void;
  /** Shades each area from 0 (nothing yet) to 3. */
  levels?: Record<Muscle, number>;
  /** What a screen reader says for an area, when its name alone isn't enough. */
  describe?: (m: Muscle) => string;
}

export function BodyMap({ selected, onSelect, levels, describe }: Props) {
  const has = (side: Side, m: Muscle | null) => AREAS[side].some((a) => a.muscle === m);
  const [side, setSide] = useState<Side>(selected && !has('front', selected) ? 'back' : 'front');
  const [last, setLast] = useState(selected);
  // A muscle picked from the list turns the figure around to show it.
  if (last !== selected) {
    setLast(selected);
    if (selected && !has(side, selected)) setSide(side === 'front' ? 'back' : 'front');
  }

  const toggle = (m: Muscle) => onSelect(selected === m ? null : m);
  const onKey = (m: Muscle) => (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    toggle(m);
  };

  return (
    <div className="bm">
      <Segmented label="Side of the body" hideLabel value={side} onChange={setSide}
        options={[{ value: 'front', label: 'Front' }, { value: 'back', label: 'Back' }]} />
      <svg className="bm-svg" viewBox="36 4 208 442" role="group" aria-label={`Muscles, ${side} view`}>
        <Body />
        {AREAS[side].map((a) => (
          <g key={`${side}-${a.muscle}`} className="bm-area" role="button" tabIndex={0} aria-label={describe?.(a.muscle) ?? MUSCLE_WORDS[a.muscle]} data-level={levels?.[a.muscle]}
            aria-pressed={selected === a.muscle} onClick={() => toggle(a.muscle)} onKeyDown={onKey(a.muscle)}>
            <title>{MUSCLE_WORDS[a.muscle]}</title>
            {/* An unseen wider edge makes small areas easier to tap. The list below does the same job. */}
            <g className="bm-hit">{a.shape}{a.pair && <g transform={MIRROR}>{a.shape}</g>}</g>
            <g className="bm-pad">{a.shape}{a.pair && <g transform={MIRROR}>{a.shape}</g>}</g>
          </g>
        ))}
      </svg>
    </div>
  );
}
