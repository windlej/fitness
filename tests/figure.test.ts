import { describe, expect, it } from 'vitest';
import { figureFrame } from '../src/figure/engine';
import { MOVES } from '../src/figure/moves';
import { FIGURES } from '../src/types';

const colors = { ink: '#12303f', far: '#5d8093', mat: '#ffffff', accent: '#f4694c' };
const steps = Array.from({ length: 21 }, (_, i) => i / 20);
const gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe.each(FIGURES)('%s', (id) => {
  const move = MOVES[id];

  it('draws a finished frame at every point, for full and easier range', () => {
    for (const at of steps) for (const range of [1, 0.5]) {
      const f = figureFrame({ move: id, time: 0, at, range, ...colors });
      expect(`${f.body}${f.arm}${f.farLeg}${f.farArm}${f.prop}${f.glow}`).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it('stays inside its frame and above the floor', () => {
    for (const at of steps) {
      const pose = move.pose(at, at);
      const [x, y, w] = pose.box.split(' ').map(Number);
      for (const [px, py] of [pose.head, pose.S, pose.H, pose.K, pose.A, pose.T, pose.elbow, pose.hand]) {
        expect(px).toBeGreaterThanOrEqual(x + 5);
        expect(px).toBeLessThanOrEqual(x + w - 5);
        expect(py).toBeGreaterThanOrEqual(y + 5);
        expect(py).toBeLessThanOrEqual(165);
      }
    }
  });

  it('keeps its leg bones the same length', () => {
    for (const at of steps) {
      const { H, K, A } = move.pose(at, at);
      expect(gap(H, K)).toBeCloseTo(52, 0);
      expect(Math.abs(gap(K, A) - 52)).toBeLessThan(2.5);
    }
  });
});
