// Small geometry kit shared by every move. Ported from reference/daylight-figure.js.
export type Pt = [number, number];

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const mix = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
export const add = (a: Pt, x: number, y: number): Pt => [a[0] + x, a[1] + y];
export const DEG = Math.PI / 180;
/** 0 at both ends, 1 in the middle. For arcs, lifts and mid-move leans. */
export const hump = (p: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, p)));

/** Two-bone inverse kinematics: the knee or elbow between a and c. side picks the bend direction. */
export function joint(a: Pt, c: Pt, l1: number, l2: number, side: 1 | -1): Pt {
  const dx = c[0] - a[0], dy = c[1] - a[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.3) || 1;
  const m = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - m * m));
  const n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
  return [a[0] + ux * m - uy * h * side, a[1] + uy * m + ux * h * side];
}

export const fx = (n: number) => n.toFixed(2);

/** One continuous path through pts with every inner joint rounded. rs[i] is the radius at pts[i + 1]. */
export function line(pts: Pt[], rs: number[]): string {
  let d = `M${fx(pts[0][0])} ${fx(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const ra = Math.min(rs[i - 1], la * 0.5), rc = Math.min(rs[i - 1], lc * 0.5);
    const s = mix(b, a, ra / la), e = mix(b, c, rc / lc);
    d += `L${fx(s[0])} ${fx(s[1])}Q${fx(b[0])} ${fx(b[1])} ${fx(e[0])} ${fx(e[1])}`;
  }
  const z = pts[pts.length - 1];
  return `${d}L${fx(z[0])} ${fx(z[1])}`;
}

/** Bone lengths and joint radii every move shares, so she is the same person throughout. */
export const THIGH = 52, SHIN = 52, UPPER_ARM = 35, FOREARM = 35, TORSO = 76, NECK = 32;
/** Joint radii for head, S, M, H, K, A, T. */
export const BODY_RADII = [22, 40, 26, 24, 8];
export const LYING_BOX = '16 -4 300 190';
export const STANDING_BOX = '16 -74 300 256';
/** Top of the mat is y = 169. A 13px line resting on it has its center near y = 162. */
export const FLOOR = 162;
