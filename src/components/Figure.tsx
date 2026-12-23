import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion, useTheme } from '../app/theme';
import { figureFrame, phrase, type FigureColors, type FigureFrame } from '../figure/engine';
import type { FigureId } from '../types';
import { Icon } from './Icon';

const COLORS: Record<'day' | 'evening', FigureColors> = {
  day: { ink: '#12303f', far: '#5d8093', mat: '#ffffff', accent: '#f4694c' },
  evening: { ink: '#f2f6fa', far: '#8fa6bf', mat: '#4d6687', accent: '#f4694c' },
};

/** One frame as SVG. Every number comes from the engine. */
export function FigureSvg({ frame, colors, refs }: { frame: FigureFrame; colors: FigureColors; refs?: (part: string) => (el: SVGElement | null) => void }) {
  const r = refs ?? (() => () => {});
  const glow = <path ref={r('glow')} d={frame.glow} pathLength={100} stroke={frame.heat} strokeWidth={frame.glowWidth} strokeDasharray={frame.dash} strokeDashoffset={frame.dashAt} />;
  return (
    <svg role="img" aria-label={frame.label} viewBox={frame.box}>
      <rect x="24" y="169" width="284" height="9" rx="4.5" fill={colors.mat} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path ref={r('prop')} d={frame.prop} stroke={colors.mat} strokeWidth="8" />
        <path ref={r('farArm')} d={frame.farArm} stroke={colors.far} strokeWidth="12" />
        <path ref={r('farLeg')} d={frame.farLeg} stroke={colors.far} strokeWidth="12" />
        <path ref={r('body')} d={frame.body} stroke={colors.ink} strokeWidth="13" />
        {!frame.glowOverArm && glow}
        <path ref={r('arm')} d={frame.arm} stroke={colors.ink} strokeWidth="11" />
        {frame.glowOverArm && glow}
      </g>
      <circle ref={r('head')} cx={frame.hx} cy={frame.hy} r="16" fill={colors.ink} />
    </svg>
  );
}

interface Props {
  move: FigureId;
  range?: number;
  /** Stops the loop from outside, for example while the workout is paused. */
  held?: boolean;
  /** Show the breathing words and the pause button under the figure. */
  words?: boolean;
}

/** The looping figure. With reduced motion it shows the start and end positions side by side instead. */
export function Figure({ move, range = 1, held = false, words = true }: Props) {
  const colors = COLORS[useTheme()];
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const clock = useRef(0);
  const parts = useRef<Record<string, SVGElement | null>>({});
  const [say, setSay] = useState(() => phrase(move, 0));
  const running = !paused && !held && !reduced;

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const first = useMemo(() => { clock.current = 0; return figureFrame({ move, range, time: 0, ...colors }); }, [move, range, colors]);

  useEffect(() => {
    setSay(phrase(move, clock.current));
    if (!running) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      // Clamp so a backgrounded tab does not jump the figure ahead.
      clock.current += Math.min(100, now - last) / 1000;
      last = now;
      const f = figureFrame({ move, range, time: clock.current, ...colors });
      const p = parts.current;
      p.prop?.setAttribute('d', f.prop); p.farArm?.setAttribute('d', f.farArm); p.farLeg?.setAttribute('d', f.farLeg);
      p.body?.setAttribute('d', f.body); p.arm?.setAttribute('d', f.arm);
      p.glow?.setAttribute('d', f.glow); p.glow?.setAttribute('stroke', f.heat);
      p.head?.setAttribute('cx', f.hx); p.head?.setAttribute('cy', f.hy);
      setSay(f.say);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [move, range, colors, running]);

  if (reduced) {
    return (
      <div className="figure">
        <div className="figure-pair">
          {([0, 1] as const).map((at) => (
            <figure key={at}>
              <FigureSvg frame={figureFrame({ move, range, time: 0, at, ...colors })} colors={colors} />
              <figcaption>{at ? 'Finish' : 'Start'}</figcaption>
            </figure>
          ))}
        </div>
        {words && <p className="figure-say">{phrase(move, 0, 1)}</p>}
      </div>
    );
  }
  return (
    <div className="figure">
      <FigureSvg frame={first} colors={colors} refs={(part) => (el) => { parts.current[part] = el; }} />
      {words && (
        <div className="figure-say">
          <span>{say}</span>
          <button type="button" className="btn btn-quiet btn-icon" aria-label={paused ? 'Play the figure' : 'Pause the figure'} onClick={() => setPaused(!paused)}>
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
        </div>
      )}
    </div>
  );
}
