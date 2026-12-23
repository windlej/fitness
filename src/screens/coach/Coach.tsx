import { useState } from 'react';
import { useApp } from '../../app/store';
import { Icon } from '../../components/Icon';
import { exerciseDraft } from './drafts';
import { ExerciseSection } from './ExerciseSection';
import { FiguresSection } from './FiguresSection';
import { PlanSection, type Selection } from './PlanSection';
import './coach.css';

const SECTIONS = [
  { id: undefined, href: '#/coach', label: 'Plan' },
  { id: 'exercises', href: '#/coach/exercises', label: 'Exercises' },
  { id: 'figures', href: '#/coach/figures', label: 'Figures' },
];

export default function Coach({ section }: { section?: string }) {
  const published = useApp((s) => s.plan);
  const publishedExercises = useApp((s) => s.exercises);
  const exercises = exerciseDraft.use() ?? publishedExercises;
  // Kept here so switching sections does not lose your place.
  const [selected, setSelected] = useState<Selection>({});
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const at = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];

  return (
    <main className="page coach">
      <a className="coach-back" href="#/today"><Icon name="back" />Back to the app</a>
      <h1 className="display" tabIndex={-1}>Coach</h1>
      <p className="muted">A convenience for writing plans, not a protected area.</p>
      <nav className="coach-nav" aria-label="Coach sections">
        {SECTIONS.map((s) => <a key={s.label} href={s.href} aria-current={s === at ? 'page' : undefined}>{s.label}</a>)}
      </nav>
      {at.id === 'exercises' ? <ExerciseSection published={publishedExercises} exercises={exercises} plan={published} openId={exerciseId} onOpen={setExerciseId} />
        : at.id === 'figures' ? <FiguresSection exercises={exercises} />
        : <PlanSection published={published} publishedExercises={publishedExercises} exercises={exercises} selected={selected} onSelect={setSelected} />}
    </main>
  );
}
