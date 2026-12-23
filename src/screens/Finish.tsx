import { useEffect, useState } from 'react';
import { cueEnd } from '../app/cues';
import { go } from '../app/router';
import { decide, endWorkout, getState, useApp } from '../app/store';
import { Icon } from '../components/Icon';
import { Sky } from '../components/Sky';
import { Button } from '../components/ui';
import { suggestEasier, suggestHarder, type Suggestion } from '../domain/progression';
import { sessionsDone } from '../domain/stats';
import type { Rating } from '../types';
import './finish.css';

const RATINGS: { value: Rating; label: string }[] = [
  { value: 'easy', label: 'Easy' }, { value: 'right', label: 'Just right' }, { value: 'hard', label: 'Hard' },
];

interface Saved { offers: Suggestion[]; gentle: boolean; count: number }

export function Finish() {
  const active = useApp((s) => s.active);
  const [rating, setRating] = useState<Rating | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [answered, setAnswered] = useState('');

  // Saving clears the active workout, so from then on this screen lives on its own state.
  const away = !saving && active?.stage !== 'finished';
  useEffect(() => {
    if (away) go(active ? '/workout' : '/today', true);
  }, [away, active]);

  if (away) return null;

  const save = async () => {
    setSaving(true);
    await endWorkout('done', rating, note);
    const { exercises, logs, decisions } = getState();
    const easier = suggestEasier(exercises, logs);
    const offers = easier.length ? easier : suggestHarder(exercises, logs, decisions);
    setSaved({ offers: offers.slice(0, 2), gentle: easier.length > 0, count: sessionsDone(logs) });
    cueEnd();
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  };

  const answer = (s: Suggestion, choice: 'accepted' | 'declined') => {
    decide(s, choice);
    setSaved((v) => v && { ...v, offers: v.offers.filter((o) => o !== s) });
    setAnswered(choice === 'accepted' ? `${s.name} it is, next time.` : 'Staying with this one.');
  };

  return (
    <main className="finish">
      <div className="finish-sun" aria-hidden="true" />
      <div className="page finish-body stack-l">
        <h1 className="display" tabIndex={-1}>{saved ? 'Saved.' : 'You showed up.'}</h1>

        {!saved ? (
          <>
            <fieldset className="stack-s">
              <legend className="subtitle">How did that feel?</legend>
              <div className="finish-rating">
                {RATINGS.map((r) => (
                  <button key={r.value} type="button" className="btn" aria-pressed={rating === r.value}
                    onClick={() => setRating(rating === r.value ? null : r.value)}>{r.label}</button>
                ))}
              </div>
            </fieldset>
            <label className="field">
              Anything to remember? Only on this phone.
              <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <Button look="main" big wide disabled={saving} onClick={() => void save()}>Save</Button>
          </>
        ) : (
          <>
            <p className="lead">{saved.count === 1 ? 'That’s your first session done.' : `That’s ${saved.count} sessions done.`}</p>
            {saved.offers.map((s) => (
              <section key={s.exerciseId} className="finish-offer stack-s">
                <h2 className="subtitle">{saved.gentle ? `An easier option: ${s.name}` : `Ready when you are: ${s.name}`}</h2>
                <p className="lead">{s.how}</p>
                <div className="finish-answers">
                  <Button onClick={() => answer(s, 'accepted')}>Try it next time</Button>
                  <Button look="plain" onClick={() => answer(s, 'declined')}>Stay with this</Button>
                </div>
              </section>
            ))}
            <p className="lead" role="status">{answered && <><Icon name="check" />{answered}</>}</p>
            <Button look="main" big wide onClick={() => go('/today')}>Back to Today</Button>
          </>
        )}
      </div>
      <Sky sun={false} className="finish-hills" />
    </main>
  );
}
