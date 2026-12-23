import { useState } from 'react';
import { uid } from '../app/uid';
import { addForToday, today, useApp, todaysSession } from '../app/store';
import type { Exercise } from '../types';
import { Button } from './ui';

/** Adds a move to today only. The weekly plan stays as it is. */
export function AddToToday({ exercise, big }: { exercise: Exercise; big?: boolean }) {
  const state = useApp((s) => s);
  const [said, setSaid] = useState('');
  const has = todaysSession(state, today()).session.items.some((i) => i.exerciseId === exercise.id);
  const add = () => {
    addForToday(exercise, `mine-${uid()}`);
    setSaid(state.active ? 'Added for today. It won’t change a session already under way.' : 'Added for today.');
  };
  return (
    <>
      <Button look={big ? 'main' : 'quiet'} big={big} wide disabled={has} onClick={add}>{has ? 'In today’s session' : 'Add to today'}</Button>
      <span className="visually-hidden" role="status">{said}</span>
    </>
  );
}
