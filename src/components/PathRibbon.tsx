import { phaseOf, today, useApp } from '../app/store';
import { mondayOf } from '../domain/dates';
import { weekNumber, weekOccurrences } from '../domain/schedule';
import './path-ribbon.css';

/** The path at a glance: where she is, and how this week is going. */
export function PathRibbon({ onOpen }: { onOpen: () => void }) {
  const state = useApp((s) => s);
  const { plan, position, overlay, logs } = state;
  const phase = phaseOf(state);
  const at = plan.phases.findIndex((p) => p.id === phase.id);
  const now = today();
  const week = weekNumber(position, now);
  const planned = weekOccurrences(phase, overlay, logs, mondayOf(now), now);
  const done = planned.filter((o) => o.status === 'done').length;

  return (
    <button type="button" className="ribbon" onClick={onOpen}>
      <span className="strong">{phase.name}{week > phase.weeks ? '' : ` · Week ${week} of ${phase.weeks}`}</span>
      <span className="ribbon-line" aria-hidden="true">
        {plan.phases.map((p, i) => <span key={p.id} className={i < at ? 'ribbon-done' : i === at ? 'ribbon-here' : ''} />)}
      </span>
      <span className="muted">{done} of {planned.length} this week</span>
      <span className="visually-hidden">. Phase {at + 1} of {plan.phases.length}. See the path.</span>
    </button>
  );
}
