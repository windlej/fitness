import type { FigureId } from '../types';
import type { Pt } from './geometry';

export interface Pose {
  box: string;
  head: Pt;
  /** Shoulder, mid-spine, hip, knee, ankle, toe. */
  S: Pt; M: Pt; H: Pt; K: Pt; A: Pt; T: Pt;
  elbow: Pt; hand: Pt;
  /** Far limbs as finished paths, or '' when hidden. */
  farLeg: string; farArm: string;
  /** Chair, wall, step or band, drawn behind her in the mat color. */
  prop: string;
  /** Only for a glow that is not on the body or arm line (belly breathing). */
  glow?: string;
  elbowRadius?: number;
  bodyRadii?: number[];
}

export interface Move {
  id: FigureId;
  label: string;
  /** Working phase, hold, return. */
  words: [string, string, string];
  /** Which line warms to coral, and where along it: [start, length] out of 100. */
  effort: { on: 'body' | 'arm' | 'custom'; zone: [number, number] };
  /** Breathing uses a 4 s in, 6 s out rhythm instead of 2 up, 1 hold, 2.3 down, 0.7 rest. */
  breath?: boolean;
  /** p drives hips and feet; q is the same wave about 0.15 s later, for head and hands. Both 0 to 1. */
  pose(p: number, q: number): Pose;
}
