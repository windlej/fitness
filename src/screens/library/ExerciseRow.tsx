import { EQUIPMENT_WORDS, MUSCLE_WORDS } from '../../app/labels';
import { FigureSvg } from '../../components/Figure';
import { figureFrame } from '../../figure/engine';
import type { Exercise, Muscle } from '../../types';
import './row.css';

const COLORS = { ink: 'var(--ink)', far: 'var(--figure-far)', mat: 'var(--figure-mat)', accent: 'var(--effort)' };

export const muscleList = (muscles: Muscle[]) => muscles.map((m, i) => (i ? MUSCLE_WORDS[m].toLowerCase() : MUSCLE_WORDS[m])).join(', ');
export const equipmentList = (e: Exercise) => e.equipment.map((x) => EQUIPMENT_WORDS[x]).join(', ');

/** A small still of the working position, so the list can be read at a glance. */
function FigureThumb({ exercise }: { exercise: Exercise }) {
  const frame = figureFrame({ move: exercise.figure, time: 0, at: 1, ...COLORS });
  // The engine blends heat from hex colors; at full effort it is simply the accent, so name the token.
  return <span className="ex-thumb" aria-hidden="true"><FigureSvg frame={{ ...frame, heat: COLORS.accent }} colors={COLORS} /></span>;
}

/** The inside of a row: picture, name, muscles. The caller supplies the link or button around it. */
export function ExerciseRow({ exercise, equipment }: { exercise: Exercise; equipment?: boolean }) {
  return (
    <>
      <FigureThumb exercise={exercise} />
      <span className="ex-words">
        <span className="strong lead">{exercise.name}</span>
        <span className="muted">{muscleList(exercise.muscles)}</span>
        {equipment && <span className="muted">{equipmentList(exercise)}</span>}
      </span>
    </>
  );
}
