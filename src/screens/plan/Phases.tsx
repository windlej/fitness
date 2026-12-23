import { phaseOf, setPosition, today, useApp } from '../../app/store';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/ui';
import type { Phase } from '../../types';

export function Phases() {
  const state = useApp((s) => s);
  const current = phaseOf(state);
  const at = state.plan.phases.findIndex((p) => p.id === current.id);
  const go = (p: Phase) => { setPosition({ phaseId: p.id, since: today() }); window.scrollTo({ top: 0 }); };

  return (
    <section className="stack" aria-labelledby="plan-path">
      <h2 className="subtitle" id="plan-path">The path</h2>
      <ol className="plan-path">
        {state.plan.phases.map((p, i) => {
          const draft = p.status === 'draft';
          const here = i === at;
          const been = state.logs.some((l) => l.phaseId === p.id);
          const word = here ? 'You’re here' : draft ? 'Coming later' : i < at ? 'Done' : 'Up next';
          const step = here ? 'here' : i < at && !draft ? 'done' : 'later';
          return (
            <li key={p.id} className={`plan-step plan-step-${step}`} aria-current={here ? 'step' : undefined}>
              <span className="plan-dot" aria-hidden="true">{step === 'done' && <Icon name="check" size={16} />}</span>
              <details>
                <summary>
                  <span><span className="strong lead">{p.name}</span><span className="muted">{word}</span></span>
                  <Icon name="down" />
                </summary>
                <p>{p.focus}.</p>
                {draft && <p className="muted">Its sessions will appear when your coach publishes it.</p>}
              </details>
              {!draft && i < at && <Button onClick={() => go(p)}>Go back to {p.name}</Button>}
              {!draft && i > at && been && <Button onClick={() => go(p)}>Return to {p.name}</Button>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
