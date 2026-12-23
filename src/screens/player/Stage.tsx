import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../app/theme';
import { Figure } from '../../components/Figure';
import { Icon } from '../../components/Icon';
import { RaySun } from '../../components/RaySun';
import { BREATH_LOOP, breathWave } from '../../figure/engine';
import type { FigureId } from '../../types';
import { seconds } from './useTimer';

interface SunProps {
  move: FigureId;
  range: number;
  rays: number;
  lit: number;
  paused: boolean;
  /** What tapping the sun does, in words. */
  label: string;
  onTap: () => void;
}

/** The sun is the button; the figure stands in front of it and lets taps through. */
export function SunStage({ move, range, rays, lit, paused, label, onTap }: SunProps) {
  return (
    <div className="player-stage">
      <button type="button" className="player-sun" aria-label={label} onClick={onTap}><RaySun count={rays} lit={lit} /></button>
      <Figure move={move} range={range} held={paused} words={!paused} />
      {paused && <p className="player-say">Paused</p>}
    </div>
  );
}

/** Belly breathing: the sun grows for 4 seconds and shrinks for 6, and each full breath counts itself. */
export function BreathStage({ move, range, rays, lit, paused, label, onTap, onBreath }: SunProps & { onBreath: () => void }) {
  const reduced = useReducedMotion();
  const [held, setHeld] = useState(false);
  const [breathingIn, setIn] = useState(true);
  const disc = useRef<SVGCircleElement>(null);
  const clock = useRef(0);
  const counted = useRef(false);
  const breathe = useRef(onBreath);
  breathe.current = onBreath;
  const running = !paused && !held;

  useEffect(() => {
    if (!running) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      // Same clamp as the Figure, so the two stay in step.
      const was = clock.current;
      clock.current += Math.min(100, now - last) / 1000;
      last = now;
      if (Math.floor(clock.current / BREATH_LOOP) > Math.floor(was / BREATH_LOOP)) {
        if (counted.current) counted.current = false; else breathe.current();
      }
      if (!reduced) disc.current?.setAttribute('r', String(52 + 20 * breathWave(clock.current)));
      setIn(clock.current % BREATH_LOOP < 4);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, reduced]);

  return (
    <div className="player-stage player-breath">
      <button type="button" className="player-sun" aria-label={label} onClick={() => { if (!paused) counted.current = true; onTap(); }}>
        <RaySun count={rays} lit={lit} discRef={disc} />
      </button>
      <p className="player-breath-word" aria-hidden="true">{breathingIn ? 'Breathe in' : 'Breathe out'}</p>
      <Figure move={move} range={range} held={!running} words={false} />
      <div className="player-say">
        {paused ? <p>Paused</p> : !reduced && (
          <button type="button" className="btn btn-quiet btn-icon" aria-label={held ? 'Play the figure' : 'Pause the figure'} onClick={() => setHeld(!held)}>
            <Icon name={held ? 'play' : 'pause'} />
          </button>
        )}
      </div>
    </div>
  );
}

export function RestStage({ move, range, left, paused }: { move: FigureId; range: number; left: number; paused: boolean }) {
  return (
    <div className="player-stage player-rest">
      <div className="player-rest-sun" role="timer" aria-label={`Rest, ${seconds(left)} seconds left`}>
        <RaySun count={12} lit={0} />
        <p aria-hidden="true">
          <span className="player-count num">{seconds(left)}</span>
          <span className="strong">{paused ? 'Paused' : 'Rest'}</span>
        </p>
      </div>
      <div className="player-rest-next"><Figure move={move} range={range} held words={false} /></div>
    </div>
  );
}
