import { useEffect, useRef, useState } from 'react';
import type { ActiveWorkout } from '../../types';

/** One polite message at a time for screen readers: only the moments that matter. */
export function useAnnounce(w: ActiveWorkout | null, name: string, left: number): string {
  const [message, setMessage] = useState('');
  const item = w?.items[w.index];
  const kind = w?.timer?.kind;
  const before = useRef({ id: '', setsDone: 0, side: 0, kind, left });

  useEffect(() => {
    if (!item) return;
    const was = before.current;
    const id = `${item.itemId}:${item.exerciseId}`;
    const said: string[] = [];
    if (was.id === id && item.setsDone > was.setsDone) said.push('Set complete.');
    if (was.id && was.id !== id) said.push(`Now: ${name}.`);
    if (was.id === id && item.side === 1 && was.side === 0) said.push('Right side.');
    if (kind === 'rest' && was.kind !== 'rest') said.push('Rest started.');
    if (kind === 'hold' && was.kind !== 'hold') said.push('Hold started.');
    const s = Math.ceil(left / 1000), half = Math.ceil((w?.timer?.totalMs ?? 0) / 2000);
    if (kind === 'hold' && s === half && was.left > s * 1000 && s > 5) said.push('Halfway.');
    if (kind && s === 5 && was.left > 5000) said.push('5 seconds left.');
    before.current = { id, setsDone: item.setsDone, side: item.side, kind, left };
    if (said.length) setMessage(said.join(' '));
  });

  return message;
}
