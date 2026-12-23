// Wall, counter and band moves for the upper body.
import { add, DEG, hump, joint, line, lerp, LYING_BOX, mix, STANDING_BOX, type Pt } from '../geometry';
import type { Move } from '../types';
import { TALL_BOX } from './standing-legs';

const armOf = (S: Pt, hand: Pt, side: 1 | -1 = 1) => line([S, joint(S, hand, 35, 35, side), hand], [20]);
const legOf = (H: Pt, A: Pt, T: Pt, side: 1 | -1 = -1) => line([H, joint(H, A, 52, 52, side), A, T], [24, 8]);
/** A point length away from a, th radians forward of straight up. */
const up = (a: Pt, length: number, th: number): Pt => add(a, length * Math.sin(th), -length * Math.cos(th));

export const wallAngel: Move = {
  id: 'wall-angel', label: 'Wall angel', words: ['Breathe out, reach up', 'Hold', 'Breathe in, lower'],
  effort: { on: 'arm', zone: [0, 100] },
  // Seen from the front: she stands with her back to the wall.
  pose(_p, q) {
    const H: Pt = [166, 57], S: Pt = [166, -19];
    const A: Pt = [184, 157], T: Pt = [196, 162];
    const hand = mix([S[0] + 40, S[1] - 27], [S[0] + 33, S[1] - 60], q);
    const mirror = ([x, y]: Pt): Pt => [2 * S[0] - x, y];
    const elbow = joint(S, hand, 35, 35, 1);
    const K = joint(H, A, 52, 52, -1);
    return {
      box: TALL_BOX, head: add(S, 0, -32), S, M: mix(H, S, 0.5), H, K, A, T, hand, elbow,
      farLeg: line([H, mirror(K), mirror(A), mirror(T)], [24, 8]),
      farArm: line([S, mirror(elbow), mirror(hand)], [20]),
      prop: 'M94 165V-92H238V165',
    };
  },
};

export const bandRow: Move = {
  id: 'band-row', label: 'Band row', words: ['Breathe out, pull', 'Squeeze back', 'Breathe in, reach'],
  effort: { on: 'arm', zone: [0, 100] },
  pose(p, q) {
    const H: Pt = [124, 161], A: Pt = [220, 160], T: Pt = [229, 143];
    const th = lerp(3, -2, p) * DEG;
    const S = up(H, 76, th);
    const hand = mix(add(S, 66, 21), add(S, 13, 45), p);
    const farHand = add(hand, 8, -4);
    const sole: Pt = [234, 150];
    const band = (from: Pt) => `M${from[0].toFixed(2)} ${from[1].toFixed(2)}L${sole[0]} ${sole[1]}`;
    return {
      box: LYING_BOX, head: up(S, 32, lerp(4, 0, q) * DEG), S, M: add(mix(H, S, 0.5), -2, 0), H,
      K: joint(H, A, 52, 52, -1), A, T, hand, elbow: joint(S, hand, 35, 35, 1),
      farLeg: legOf(add(H, 4, 0), add(A, 10, 0), add(T, 10, 0)),
      farArm: armOf(add(S, 4, 0), farHand),
      prop: `${band(hand)}${band(farHand)}M234 150Q241 141 232 137`,
    };
  },
};

export const wallPushUp: Move = {
  id: 'wall-push-up', label: 'Wall push-up', words: ['Breathe in, lower', 'Pause', 'Breathe out, push'],
  effort: { on: 'arm', zone: [0, 100] },
  pose(p) {
    const A: Pt = [138, 157], T: Pt = [157, 162];
    // One straight line from ankle to head, pivoting on the planted feet.
    const th = lerp(11.5, 22.5, p) * DEG;
    const H = up(A, 103.4, th), S = up(H, 76, th);
    const hand: Pt = [243, -13];
    return {
      box: STANDING_BOX, head: up(S, 32, th), S, M: mix(H, S, 0.5), H,
      K: joint(H, A, 52, 52, -1), A, T, hand, elbow: joint(S, hand, 35, 35, 1),
      farLeg: legOf(add(H, 6, 0), add(A, 11, 0), add(T, 11, 0)),
      farArm: armOf(add(S, 3, 0), add(hand, 0, -9)), prop: 'M252 -66V165',
    };
  },
};

// Incline plank shared by the push-up and the shoulder tap. Hands rest on a counter.
const PLANK_A: Pt = [76, 144], PLANK_T: Pt = [83, 162];
const GRIP: Pt = [240, 94];
const COUNTER = 'M234 103H308M297 103V165';
function plank(deg: number) {
  const th = (90 - deg) * DEG;
  const H = up(PLANK_A, 103.4, th), S = up(H, 76, th);
  return {
    box: STANDING_BOX, head: up(S, 32, th), S, M: mix(H, S, 0.5), H,
    K: joint(H, PLANK_A, 52, 52, -1), A: PLANK_A, T: PLANK_T,
    farLeg: legOf(add(H, 7, 0), add(PLANK_A, 11, 0), add(PLANK_T, 11, 0)),
    farArm: armOf(add(S, 3, 0), add(GRIP, 13, 0)), prop: COUNTER,
  };
}

export const inclinePushUp: Move = {
  id: 'incline-push-up', label: 'Incline push-up', words: ['Breathe in, lower', 'Pause', 'Breathe out, push'],
  effort: { on: 'arm', zone: [0, 100] },
  pose(p) {
    const body = plank(lerp(39.5, 25, p));
    return { ...body, hand: GRIP, elbow: joint(body.S, GRIP, 35, 35, 1) };
  },
};

export const shoulderTap: Move = {
  id: 'shoulder-tap', label: 'Incline shoulder tap', words: ['Breathe out, tap', 'Hips still', 'Breathe in, place'],
  effort: { on: 'arm', zone: [0, 100] },
  pose(p) {
    const body = plank(39.5);
    const hand = add(mix(GRIP, add(body.S, -15, 14), p), 6 * hump(p), -4 * hump(p));
    return { ...body, hand, elbow: joint(body.S, hand, 35, 35, -1), elbowRadius: 12 };
  },
};
