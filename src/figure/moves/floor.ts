// Four floor moves: heel slide, dead bug, side plank from knees, prone W raise.
import { add, DEG, joint, lerp, line, LYING_BOX, mix, type Pt } from '../geometry';
import type { Move } from '../types';

/** A point len away from a, at deg degrees (0 = right, negative = up). */
const polar = (a: Pt, len: number, deg: number): Pt => add(a, len * Math.cos(deg * DEG), len * Math.sin(deg * DEG));

export const heelSlide: Move = {
  id: 'heel-slide', label: 'Heel slide', words: ['Breathe out, slide', 'Stay long', 'Breathe in, return'],
  effort: { on: 'body', zone: [33, 12] },
  pose(p) {
    // Trunk and far leg never move. Only the near heel travels, staying on the mat.
    const S: Pt = [94, 158], H: Pt = [168, 160];
    const A: Pt = [lerp(214, 270, p), 157];
    const farH = add(H, 4, 0), farA: Pt = [227, 157];
    return {
      box: LYING_BOX, head: [62, 154], S, M: [131, 160], H, K: joint(H, A, 52, 52, -1), A,
      T: add(A, lerp(19, 11, p), lerp(5, -13, p)),
      // Hand resting on the lower belly, arched clear of the body so the core highlight shows.
      hand: [150, 150], elbow: joint(S, [150, 150], 35, 35, -1), elbowRadius: 14,
      farLeg: line([farH, joint(farH, farA, 52, 52, -1), farA, [246, 162]], [22, 7]), farArm: '', prop: '',
    };
  },
};

export const deadBug: Move = {
  id: 'dead-bug', label: 'Dead bug', words: ['Breathe out, reach', 'Hold', 'Breathe in, return'],
  effort: { on: 'body', zone: [33, 12] },
  pose(p, q) {
    const S: Pt = [94, 158], H: Pt = [168, 160];
    // Near leg: tabletop to long and low. It moves with the opposite (far) arm.
    const A: Pt = [lerp(220, 270, p), lerp(108, 143, p)];
    // Far arm: from the ceiling to back past the head.
    const farS = add(S, 5, -1), deg = lerp(-86, -160, q);
    return {
      box: LYING_BOX, head: [62, 154], S, M: [131, 160], H, K: joint(H, A, 52, 52, -1), A,
      T: add(A, lerp(9, 15, p), lerp(-16, -11, p)), elbow: [93, 123], hand: [92, 88],
      farLeg: line([add(H, 4, 0), [181, 108], [233, 108], [243, 92]], [22, 7]),
      farArm: line([farS, polar(farS, 35, deg), polar(farS, 70, deg)], [20]), prop: '',
    };
  },
};

export const sidePlank: Move = {
  id: 'side-plank', label: 'Side plank from knees', words: ['Breathe out, lift', 'Hold, keep breathing', 'Breathe in, lower'],
  effort: { on: 'body', zone: [26, 17] },
  pose(p, q) {
    // Elbow, forearm and knees stay planted. The hip rises into line with shoulder and knee.
    const E: Pt = [90, 163], K: Pt = [213.4, 162];
    // Feet rest lifted behind her, so the knees clearly read as the point of support.
    const A = polar(K, 52, -32), T = add(A, 16, -8);
    const H = joint(K, mix([161.5, 162], [163.3, 148.2], p), 52, 0.01, 1);
    const S = joint(E, H, 35, 76, -1);
    const u: Pt = [(S[0] - H[0]) / 76, (S[1] - H[1]) / 76];
    // Top hand rests on the hip, elbow pointing to the ceiling.
    const topS = add(S, 2, -2), hip = add(mix(S, H, 0.92), 0, -8 - (q - p) * 4);
    return {
      box: LYING_BOX, head: add(S, 32 * u[0], 32 * u[1] - 2 * q), S, M: mix(S, H, 0.5), H, K, A, T,
      elbow: E, hand: [55, 164], elbowRadius: 9,
      farLeg: line([H, add(K, 7, -6), add(A, 7, -6), add(T, 7, -7)], [22, 7]),
      farArm: line([topS, joint(topS, hip, 35, 35, -1), hip], [14]), prop: '',
    };
  },
};

export const proneW: Move = {
  id: 'prone-w', label: 'Prone W raise', words: ['Breathe out, lift', 'Hold', 'Breathe in, lower'],
  effort: { on: 'body', zone: [15, 14] },
  pose(p, q) {
    // Hips and legs stay heavy on the mat while the chest peels up a little.
    const H: Pt = [186, 161], A: Pt = [289.8, 160], T: Pt = [308, 163];
    const S = polar(H, 76, 181.5 + 8.5 * p);
    const head = polar(S, 32, 189 + 6 * q);
    // Elbows draw back and up; forearms stay long and forward, so the arm makes a W.
    const upper = lerp(-20, -48, q), fore = lerp(150, 178, q);
    const elbow = polar(S, 35, upper);
    const farS = add(S, -5, -2), farElbow = polar(farS, 35, upper - 6);
    return {
      box: LYING_BOX, head, S, M: add(mix(S, H, 0.5), 0, 2 * p), H, K: joint(H, A, 52, 52, -1), A, T,
      elbow, hand: polar(elbow, 35, fore), elbowRadius: 10,
      farLeg: line([add(H, 2, -3), [240, 155], [293, 154], [309, 157]], [14, 7]),
      farArm: line([farS, farElbow, polar(farElbow, 35, fore)], [10]), prop: '',
    };
  },
};

export const floorMoves: Move[] = [heelSlide, deadBug, sidePlank, proneW];
