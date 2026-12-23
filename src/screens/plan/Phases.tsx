import { useState } from 'react';
import { phaseOf, setPosition, today, useApp } from '../../app/store';
import { DaySun, type DayMark } from '../../components/DaySun';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/ui';
import { weekNumber } from '../../domain/schedule';
import { estimateMinutes } from '../../domain/workout';
import type { Phase } from '../../types';

export function Phases() {
  const state = useApp((s) => s);
  const { plan, position, logs, exercises } = state;
  const current = phaseOf(state);
  const at = plan.phases.findIndex((p) => p.id === current.id);
  const week = weekNumber(position, today());
  const [open, setOpen] = useState<string | null>(null);
  const go = (p: Phase) => { setPosition({ phaseId: p.id, since: today() }); window.scrollTo({ top: 0 }); };

  const facts = (p: Phase) => {
    const minutes = p.sessions.map((s) => estimateMinutes(s.items, exercises));
    const typical = minutes.length ? Math.round(minutes.reduce((a, b) => a + b, 0) / minutes.length) : 0;
    return [`${p.weeks} weeks`, p.sessions.length && `${p.sessions.length} a week`, typical && `about ${typical} minutes`].filter(Boolean).join(' · ');
  };

  return (
    <section className="card stack" aria-labelledby="plan-path">
      <h2 className="subtitle" id="plan-path">The path</h2>
      <ol>
        {plan.phases.map((p, i) => {
          const draft = p.status === 'draft';
          const here = i === at;
          const passed = i < at && !draft;
          const been = logs.some((l) => l.phaseId === p.id);
          const word = here ? 'You’re here' : draft ? 'Coming later' : i < at ? 'Done' : 'Up next';
          const mark: DayMark = here ? 'today' : passed ? 'done' : draft ? 'rest' : 'open';
          const next = plan.phases[i + 1];
          const sofar = logs.filter((l) => l.phaseId === p.id && l.status === 'done').length;
          const expanded = open === p.id;
          return (
            <li key={p.id} className={`plan-step ${passed ? 'plan-step-done' : ''}`} aria-current={here ? 'step' : undefined}>
              <span className="plan-dot"><DaySun mark={mark} size={28} /></span>
              <div className="stack-s">
                <button type="button" className="plan-node" aria-expanded={expanded} aria-controls={`phase-${p.id}`} onClick={() => setOpen(expanded ? null : p.id)}>
                  <span><span className="strong lead">{p.name}</span><span className="muted">{word}</span></span>
                  <Icon name={expanded ? 'up' : 'down'} />
                </button>
                {here && (
                  <div className="stack-s">
                    <span className="plan-bar" aria-hidden="true"><span style={{ width: `${Math.min(1, week / p.weeks) * 100}%` }} /></span>
                    <p>{week > p.weeks ? 'Stay as long as you like.' : `Week ${week} of ${p.weeks}`} · {sofar} {sofar === 1 ? 'session' : 'sessions'} so far</p>
                  </div>
                )}
                {expanded && (
                  <div id={`phase-${p.id}`} className="stack-s plan-more">
                    <p>{p.focus}.</p>
                    <p className="muted">{facts(p)}</p>
                    {next && <p>What’s new next, in {next.name}: {next.focus.charAt(0).toLowerCase() + next.focus.slice(1)}.</p>}
                    {draft
                      ? <p className="muted">Its sessions will appear when your coach publishes it.</p>
                      : <ul className="plan-sessions">{p.sessions.map((s) => <li key={s.id}><span className="strong">{s.title}</span><span className="muted">{s.focus}</span></li>)}</ul>}
                    {!draft && i < at && <Button onClick={() => go(p)}>Go back to {p.name}</Button>}
                    {!draft && i > at && been && <Button onClick={() => go(p)}>Return to {p.name}</Button>}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
