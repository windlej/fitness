// Turns a move and a moment in time into SVG path data. Pure, so it is easy to test and to freeze.
import type { FigureId } from '../types';
import { BODY_RADII, fx, lerp, line } from './geometry';
import { MOVES } from './moves';

export interface FigureColors { ink: string; far: string; mat: string; accent: string }
export interface FigureOptions extends FigureColors {
  move: FigureId;
  /** Seconds since the loop began. */
  time: number;
  /** Freeze at this effort, 0 (start) to 1 (end). Used for reduced motion and form checks. */
  at?: number;
  /** Scales the range of motion for easier versions. */
  range?: number;
}

export interface FigureFrame {
  box: string; label: string; say: string;
  prop: string; farArm: string; farLeg: string; body: string; arm: string;
  glow: string; glowWidth: number; glowOverArm: boolean; dash: string; dashAt: number;
  heat: string; hx: string; hy: string;
}

const ease = (x: number) => x * x * x * (x * (6 * x - 15) + 10);
const mod = (t: number, n: number) => ((t % n) + n) % n;
export const LOOP = 6;
export const BREATH_LOOP = 10;

/** 0.5 s of rest, 1.9 s up, 0.9 s hold, 2.3 s down, 0.4 s of rest. */
export function wave(t: number): number {
  const u = mod(t, LOOP);
  if (u < 0.5) return 0;
  if (u < 2.4) return ease((u - 0.5) / 1.9);
  if (u < 3.3) return 1;
  if (u < 5.6) return 1 - ease((u - 3.3) / 2.3);
  return 0;
}
/** Grows for 4 seconds, shrinks for 6. */
export function breathWave(t: number): number {
  const u = mod(t, BREATH_LOOP);
  return u < 4 ? (1 - Math.cos((Math.PI * u) / 4)) / 2 : (1 + Math.cos((Math.PI * (u - 4)) / 6)) / 2;
}

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.trim().slice(i, i + 2), 16));

export function phrase(move: FigureId, time: number, at?: number): string {
  const m = MOVES[move];
  if (m.breath) return at === undefined ? (mod(time, BREATH_LOOP) < 4 ? 'Breathe in' : 'Breathe out') : at >= 1 ? 'Breathe in' : 'Breathe out';
  if (at !== undefined) return m.words[0];
  const u = mod(time, LOOP);
  return u < 2.4 ? m.words[0] : u < 3.3 ? m.words[1] : m.words[2];
}

export function figureFrame(o: FigureOptions): FigureFrame {
  const m = MOVES[o.move];
  const range = o.range ?? 1;
  const p = (o.at ?? (m.breath ? breathWave(o.time) : wave(o.time))) * range;
  const q = o.at !== undefined || m.breath ? p : wave(o.time - 0.16) * range;
  const pose = m.pose(p, q);
  const body = line([pose.head, pose.S, pose.M, pose.H, pose.K, pose.A, pose.T], pose.bodyRadii ?? BODY_RADII);
  const arm = line([pose.S, pose.elbow, pose.hand], [pose.elbowRadius ?? 20]);
  const { on, zone } = m.effort;
  const a = rgb(o.ink), b = rgb(o.accent), k = m.breath ? 1 : p;
  return {
    box: pose.box, label: `${m.label} demonstration`, say: phrase(o.move, o.time, o.at),
    prop: pose.prop, farArm: pose.farArm, farLeg: pose.farLeg, body, arm,
    glow: on === 'custom' ? pose.glow ?? '' : on === 'arm' ? arm : body,
    glowWidth: on === 'arm' ? 11 : 13, glowOverArm: on === 'arm',
    dash: on === 'custom' ? '100 0' : `${zone[1]} 200`, dashAt: on === 'custom' ? 0 : -zone[0],
    heat: `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`,
    hx: fx(pose.head[0]), hy: fx(pose.head[1]),
  };
}
