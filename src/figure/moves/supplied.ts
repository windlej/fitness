// The five supplied moves, ported from reference/daylight-figure.js with their behavior unchanged.
import { add, DEG, joint, lerp, line, LYING_BOX, mix, STANDING_BOX, type Pt } from '../geometry';
import type { Move } from '../types';

const lyingFarLeg = (H: Pt, A: Pt, T: Pt) => {
  const A2 = add(A, 13, 0), H2 = add(H, 4, 0);
  return line([H2, joint(H2, A2, 52, 52, -1), A2, add(T, 13, 0)], [22, 7]);
};
const standingFarLeg = (H: Pt, A: Pt, T: Pt) => {
  const A2 = add(A, 12, 0), H2 = add(H, 3, 0);
  return line([H2, joint(H2, A2, 52, 52, -1), A2, add(T, 12, 0)], [22, 7]);
};

export const breathe: Move = {
  id: 'breathe', label: 'Belly breathing', words: ['Breathe in', 'Breathe in', 'Breathe out'],
  effort: { on: 'custom', zone: [0, 100] }, breath: true,
  pose(p) {
    const S: Pt = [94, 158], H: Pt = [168, 160], A: Pt = [214, 157], T: Pt = [233, 162];
    const top = 154 - 30 * p;
    return {
      box: LYING_BOX, head: [62, 154], S, M: [131, 160], H, K: joint(H, A, 52, 52, -1), A, T,
      hand: [136, 148 - 13 * p], elbow: [112, 141 - 5 * p], elbowRadius: 12,
      farLeg: lyingFarLeg(H, A, T), farArm: '', prop: '',
      glow: `M104 156Q134 ${(top - 6).toFixed(2)} 164 158`,
    };
  },
};

export const bridge: Move = {
  id: 'bridge', label: 'Glute bridge', words: ['Breathe out, lift', 'Hold', 'Breathe in, lower'],
  effort: { on: 'body', zone: [40, 18] },
  pose(p) {
    const S: Pt = [94, 158], A: Pt = [214, 157], T: Pt = [233, 162];
    const H = mix([168, 160], [163, 126], p);
    return {
      box: LYING_BOX, head: [62, 154], S, M: [(S[0] + H[0]) / 2, (S[1] + H[1]) / 2 + 9 * Math.sin(Math.PI * p)],
      H, K: joint(H, A, 52, 52, -1), A, T, hand: [160, 163], elbow: [126, 164],
      farLeg: lyingFarLeg(H, A, T), farArm: '', prop: '',
    };
  },
};

export const birddog: Move = {
  id: 'birddog', label: 'Bird dog', words: ['Breathe out, reach', 'Hold steady', 'Breathe in, return'],
  effort: { on: 'body', zone: [19, 25] },
  pose(p, q) {
    const S: Pt = [116, 100 - 1.5 * p], H: Pt = [192, 106 - 2 * p];
    const A: Pt = [lerp(246, 292, q), lerp(160, 94, q) - 6 * Math.sin(Math.PI * q)];
    const hand: Pt = [lerp(114, 50, p) - 14 * Math.sin(Math.PI * p), lerp(163, 80, p)];
    return {
      box: LYING_BOX, head: [87, 107 - 5 * q], S, M: [154, 106 - 4 * p], H,
      K: joint(H, A, 52, 54, 1), A, T: add(A, lerp(17, 14, q), lerp(3, -8, q)),
      hand, elbow: joint(S, hand, 34, 34, -1),
      farLeg: line([H, [194, 158], [246, 160], [263, 163]], [14, 7]),
      farArm: line([S, [118, 131], [116, 163]], [20]), prop: '',
    };
  },
};

export const sit: Move = {
  id: 'sit', label: 'Sit to stand', words: ['Breathe out, stand', 'Stand tall', 'Breathe in, sit'],
  effort: { on: 'body', zone: [50, 16] },
  pose(p) {
    const A: Pt = [184, 157], T: Pt = [203, 162];
    const H: Pt = [lerp(130, 178, p), lerp(110, 57, p) - 3 * Math.sin(Math.PI * p)];
    const th = (6 - 4 * p + 36 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, p * 1.02))), 1.2)) * DEG;
    const S = add(H, 76 * Math.sin(th), -76 * Math.cos(th));
    const w = Math.sin(Math.PI * p);
    const hand = add(mix([172, 100], [184, 52], p), 34 * w, -22 * w);
    return {
      box: STANDING_BOX, head: add(S, 32 * Math.sin(th * 0.55) + 2, -32 * Math.cos(th * 0.55)), S,
      M: add(mix(H, S, 0.5), -3, 0), H, K: joint(H, A, 52, 52, -1), A, T,
      hand, elbow: joint(S, hand, 35, 35, 1),
      farLeg: standingFarLeg(H, A, T), farArm: '',
      prop: 'M98 58Q94 90 100 124H152M106 124L100 164M146 124L152 164',
    };
  },
};

export const hinge: Move = {
  id: 'hinge', label: 'Hip hinge', words: ['Breathe in, hips back', 'Pause', 'Breathe out, stand'],
  effort: { on: 'body', zone: [37, 20] },
  pose(p, q) {
    const A: Pt = [156, 157], T: Pt = [175, 162];
    const H = mix([155, 56], [122, 68], p);
    const th = (2 + 70 * q) * DEG, hh = (2 + 64 * q) * DEG;
    const S = add(H, 76 * Math.sin(th), -76 * Math.cos(th));
    const hand: Pt = [lerp(S[0] + 6, S[0] - 1, q), S[1] + 67];
    return {
      box: STANDING_BOX, head: add(S, 32 * Math.sin(hh), -32 * Math.cos(hh)), S, M: mix(H, S, 0.5), H,
      K: joint(H, A, 52, 52, -1), A, T, hand, elbow: joint(S, hand, 35, 35, 1),
      farLeg: standingFarLeg(H, A, T), farArm: '', prop: '',
    };
  },
};
