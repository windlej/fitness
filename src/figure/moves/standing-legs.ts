// Standing leg moves. She faces right, as in sit and hinge.
import { add, DEG, hump, joint, lerp, line, mix, STANDING_BOX, type Pt } from '../geometry';
import type { Move } from '../types';

/** STANDING_BOX shape, a little taller, for moves that reach above standing height. */
export const TALL_BOX = '1 -100 330 282';

const leg = (H: Pt, A: Pt, T: Pt) => line([H, joint(H, A, 52, 52, -1), A, T], [24, 8]);
/** The far leg: same shape, set slightly forward. */
const farLegOf = (H: Pt, A: Pt, T: Pt) => leg(add(H, 3, 0), add(A, 12, 0), add(T, 12, 0));
const armOf = (S: Pt, hand: Pt, side: 1 | -1 = 1) => line([S, joint(S, hand, 35, 35, side), hand], [20]);
/** A point length away from a, th radians forward of straight up. */
const up = (a: Pt, length: number, th: number): Pt => add(a, length * Math.sin(th), -length * Math.cos(th));

export const squat: Move = {
  id: 'squat', label: 'Squat', words: ['Breathe in, lower', 'Pause', 'Breathe out, stand'],
  effort: { on: 'body', zone: [48, 18] },
  pose(p, q) {
    const A: Pt = [170, 157], T: Pt = [189, 162];
    const H = mix([169, 56], [138, 101], p);
    const th = (2 + 36 * p) * DEG;
    const S = up(H, 76, th);
    // Arms swing from hanging to straight out in front, on an arc so the elbows stay long.
    const reach = (4 + 84 * q) * DEG;
    const hand = add(S, 68 * Math.sin(reach), 68 * Math.cos(reach));
    return {
      box: STANDING_BOX, head: up(S, 32, (2 + 22 * q) * DEG), S, M: mix(H, S, 0.5), H,
      K: joint(H, A, 52, 52, -1), A, T, hand, elbow: joint(S, hand, 35, 35, 1),
      farLeg: farLegOf(H, A, T), farArm: armOf(add(S, 3, 0), add(hand, 9, -3)), prop: '',
    };
  },
};

export const splitSquat: Move = {
  id: 'split-squat', label: 'Supported split squat', words: ['Breathe in, lower', 'Pause', 'Breathe out, stand'],
  effort: { on: 'body', zone: [48, 18] },
  pose(p, q) {
    const A: Pt = [196, 157], T: Pt = [215, 162];
    // Back foot stays up on the ball of the foot.
    const backA: Pt = [106, 146], backT: Pt = [117, 162];
    const H = mix([154, 63], [154, 97], p);
    const S = up(H, 76, 3 * DEG);
    const hand: Pt = [203, 40];
    return {
      box: STANDING_BOX, head: up(S, 32, (3 + 2 * q) * DEG), S, M: mix(H, S, 0.5), H,
      K: joint(H, A, 52, 52, -1), A, T, hand, elbow: joint(S, hand, 35, 35, 1),
      farLeg: leg(H, backA, backT), farArm: '',
      prop: 'M208 46Q212 82 208 124H262M213 124L209 165M256 124L261 165',
    };
  },
};

export const stepUp: Move = {
  id: 'step-up', label: 'Step-up', words: ['Breathe out, step up', 'Stand tall', 'Breathe in, step down'],
  effort: { on: 'body', zone: [42, 24] },
  pose(p, q) {
    // Step top is y = 143, 26 above the mat. The near foot never leaves it.
    const A: Pt = [188, 131], T: Pt = [207, 136];
    // The hips go forward over the front foot first, then drive up.
    const H: Pt = [lerp(134, 182, 1 - Math.pow(1 - p, 1.7)), lerp(61, 30, Math.pow(p, 1.5))];
    const th = (7 + 17 * hump(p) - 5 * p) * DEG;
    const S = up(H, 76, th);
    // Far foot: the heel peels up, then the foot swings over the step edge and lands beside the near one.
    const push = Math.min(1, p / 0.3);
    const swing = Math.max(0, (p - 0.3) / 0.7);
    const toe = mix([138, 162], [218, 136], swing * swing * (3 - 2 * swing));
    toe[1] -= 30 * hump(swing);
    const heel = (15 + 45 * push * (1 - swing) - 0.3) * DEG;
    let ankle: Pt = add(toe, -19.6 * Math.cos(heel), -19.6 * Math.sin(heel));
    // Keep the far ankle within reach of the hip.
    const far = add(H, 3, 0);
    const d = Math.hypot(ankle[0] - far[0], ankle[1] - far[1]);
    if (d > 103.5) ankle = mix(far, ankle, 103.5 / d);
    const swingArm = (14 + 10 * hump(q)) * DEG;
    const hand = add(S, 68 * Math.sin(swingArm), 68 * Math.cos(swingArm));
    return {
      box: TALL_BOX, head: up(S, 32, (5 + 8 * hump(q)) * DEG), S, M: mix(H, S, 0.5), H,
      K: joint(H, A, 52, 52, -1), A, T, hand, elbow: joint(S, hand, 35, 35, 1),
      farLeg: leg(far, ankle, add(toe, ankle[0] - (toe[0] - 19.6 * Math.cos(heel)), ankle[1] - (toe[1] - 19.6 * Math.sin(heel)))),
      farArm: '', prop: 'M169 147H250V165H169ZM173 156H246',
    };
  },
};

export const calfRaise: Move = {
  id: 'calf-raise', label: 'Calf raise', words: ['Breathe out, rise', 'Hold', 'Breathe in, lower'],
  effort: { on: 'body', zone: [70, 19] },
  pose(p, q) {
    const T: Pt = [181, 162];
    // The ankle circles up over the planted toes.
    const rise = 5 + 14 * p;
    const A: Pt = [T[0] - Math.sqrt(19.65 * 19.65 - rise * rise), T[1] - rise];
    const H = add(A, 1, -103.4);
    const S = up(H, 76, 1 * DEG);
    const hand: Pt = [221, 4];
    return {
      box: TALL_BOX, head: up(S, 32, (1 + q) * DEG), S, M: mix(H, S, 0.5), H,
      K: joint(H, A, 52, 52, -1), A, T, hand, elbow: joint(S, hand, 35, 35, 1),
      farLeg: farLegOf(H, A, T), farArm: '', prop: 'M230 -66V165',
    };
  },
};
