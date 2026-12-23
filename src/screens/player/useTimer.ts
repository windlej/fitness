import { useEffect, useState } from 'react';
import { cueEnd, cueTick } from '../../app/cues';
import { dispatch, getState } from '../../app/store';
import { remaining } from '../../domain/workout';
import type { Timer } from '../../types';

export const seconds = (ms: number) => Math.ceil(ms / 1000);

/** Milliseconds left, derived from the saved timer. Also ends it, saves it each second and plays the cues. */
export function useTimer(timer: Timer | null): number {
  const [, tick] = useState(0);
  const running = timer !== null && timer.startedAt !== null;

  useEffect(() => {
    if (!running) return;
    let last = -1;
    const step = () => {
      const t = getState().active?.timer;
      if (!t || t.startedAt === null) return;
      const now = Date.now();
      const left = remaining(t, now);
      if (left === 0) {
        // Silent if it ran out while she was away.
        if (!document.hidden && now - t.startedAt - t.remainingMs < 1500) cueEnd();
        dispatch({ type: 'timerDone' });
        return;
      }
      const s = seconds(left);
      if (s !== last) {
        if (last !== -1 && s <= 3 && !document.hidden) cueTick();
        last = s;
      }
      if (now - t.startedAt >= 1000) dispatch({ type: 'checkpoint' });
      tick((n) => n + 1);
    };
    step();
    const id = setInterval(step, 200);
    return () => clearInterval(id);
  }, [running, timer?.kind]);

  return timer ? remaining(timer, Date.now()) : 0;
}
