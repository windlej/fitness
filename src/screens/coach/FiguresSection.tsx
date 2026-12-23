import { useState } from 'react';
import { Figure, FigureSvg } from '../../components/Figure';
import { Button, Switch } from '../../components/ui';
import { figureFrame, type FigureColors } from '../../figure/engine';
import { MOVES } from '../../figure/moves';
import { FIGURES, type Exercise, type FigureId } from '../../types';
import { exerciseDraft } from './drafts';

// Theme tokens instead of fixed colors. The engine can only mix hex values, so the heat is mixed here.
const COLORS: FigureColors = { ink: 'var(--ink)', far: 'var(--figure-far)', mat: 'var(--figure-mat)', accent: 'var(--effort)' };
const FRAMES = [{ at: 0, label: 'Start' }, { at: 0.5, label: 'Middle' }, { at: 1, label: 'End' }];

function still(move: FigureId, at: number) {
  const warmth = MOVES[move].breath ? 100 : at * 100;
  return { ...figureFrame({ move, time: 0, at, ...COLORS }), heat: `color-mix(in srgb, var(--effort) ${warmth}%, var(--ink))` };
}

export function FiguresSection({ exercises }: { exercises: Exercise[] }) {
  // Order is fixed on arrival so a card does not jump away when you check it.
  const [order] = useState(() => {
    const unchecked = (f: FigureId) => exercises.some((e) => e.figure === f && !e.formChecked);
    return [...FIGURES].sort((a, b) => Number(unchecked(b)) - Number(unchecked(a)));
  });
  const [playing, setPlaying] = useState<FigureId | null>(null);
  const [large, setLarge] = useState<FigureId | null>(null);
  const check = (id: string, formChecked: boolean) => exerciseDraft.set(exercises.map((e) => (e.id === id ? { ...e, formChecked } : e)));
  const left = exercises.filter((e) => !e.formChecked).length;

  return (
    <div className="stack">
      <div>
        <p className="lead">A published phase can only use checked figures.</p>
        <p className="muted" aria-live="polite">{left ? `${left} still to check.` : 'All checked.'} Checks are saved in your exercise draft. <a href="#/coach/exercises">Publish exercises</a> to keep them.</p>
      </div>
      <div className="coach-figures">
        {order.map((move) => {
          const using = exercises.filter((e) => e.figure === move);
          return (
            <section key={move} className="card stack" aria-labelledby={`fig-${move}`}>
              <h2 className="subtitle" id={`fig-${move}`}>{MOVES[move].label}</h2>
              {playing === move ? <div className="coach-figure"><Figure move={move} /></div> : (
                <div className={`coach-frames ${large === move ? 'coach-frames-large' : ''}`}>
                  {FRAMES.map((f) => (
                    <figure key={f.label} className="figure">
                      <FigureSvg frame={still(move, f.at)} colors={COLORS} />
                      <figcaption>{f.label}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
              <div className="coach-actions">
                <Button icon={playing === move ? 'close' : 'play'} aria-pressed={playing === move}
                  aria-label={`${playing === move ? 'Stop' : 'Play'} ${MOVES[move].label}`}
                  onClick={() => setPlaying(playing === move ? null : move)}>{playing === move ? 'Stop' : 'Play'}</Button>
                {playing !== move && (
                  <Button className="coach-narrow" aria-pressed={large === move} aria-label={`Larger frames of ${MOVES[move].label}`}
                    onClick={() => setLarge(large === move ? null : move)}>{large === move ? 'Side by side' : 'Larger'}</Button>
                )}
              </div>
              {using.map((e) => (
                <div key={e.id} className="stack-s">
                  {using.length > 1 && <h3 className="strong lead">{e.name}</h3>}
                  <ul className="coach-cues">{e.cues.map((c, i) => <li key={i}>{c}</li>)}</ul>
                  <Switch label="Form checked" hint={using.length > 1 ? undefined : e.name} checked={e.formChecked} onChange={(v) => check(e.id, v)} />
                </div>
              ))}
              {!using.length && <p className="muted">No exercise uses this figure.</p>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
