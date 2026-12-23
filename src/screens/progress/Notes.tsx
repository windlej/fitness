import { useState } from 'react';
import { Button } from '../../components/ui';
import type { Rating } from '../../types';
import { Paged, RATING_WORDS } from './History';
import { dayWords } from './words';

interface Note { at: string; title: string; note: string; rating: Rating | null }
const SEARCH_FROM = 5;

export function Notes({ notes }: { notes: Note[] }) {
  const [query, setQuery] = useState('');
  const [rating, setRating] = useState<Rating | 'all'>('all');
  const wanted = query.trim().toLowerCase();
  const found = notes.filter((n) => (rating === 'all' || n.rating === rating) && `${n.note} ${n.title}`.toLowerCase().includes(wanted));
  const clear = () => { setQuery(''); setRating('all'); };

  return (
    <>
      {notes.length >= SEARCH_FROM && (
        <div className="stack-s">
          <label className="field"><span className="visually-hidden">Search your notes</span>
            <input type="search" value={query} placeholder="Search your notes" onChange={(e) => setQuery(e.target.value)} />
          </label>
          <div className="chips" role="group" aria-label="How it felt">
            {(['all', 'easy', 'right', 'hard'] as const).map((r) => (
              <button key={r} type="button" className="chip" aria-pressed={rating === r} onClick={() => setRating(r)}>{r === 'all' ? 'All' : RATING_WORDS[r]}</button>
            ))}
          </div>
        </div>
      )}
      {found.length ? (
        // A new search starts again from the top of the list.
        <Paged key={`${wanted}-${rating}`} items={found} label="notes">
          {(n) => (
            <li key={n.at} className="prog-row">
              <p className="lead prog-note">{n.note}</p>
              <span className="muted">{n.title} · {dayWords(n.at)}</span>
            </li>
          )}
        </Paged>
      ) : (
        <div className="stack-s" role="status">
          <p>No notes match that.</p>
          <Button onClick={clear}>Clear</Button>
        </div>
      )}
    </>
  );
}
