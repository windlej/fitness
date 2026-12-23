// Daylight moving figure. figureFrame({ move, time, still, ink, far, mat, accent })
// returns SVG path data and colors for one frame. Call it on every animation frame.
// move: 'breathe' | 'bridge' | 'birddog' | 'sit' | 'hinge'. time: seconds. still: true for reduced motion.
// SVG template ({{ name }} = a returned value):
/*
<svg role="img" aria-label="{{ label }}" viewBox="{{ box }}" style="display: block; width: 100%; height: auto">
<rect x="24" y="169" width="284" height="9" rx="4.5" fill="{{ mat }}"></rect>
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="{{ prop }}" stroke="{{ mat }}" stroke-width="8"></path>
<path d="{{ farArm }}" stroke="{{ far }}" stroke-width="12"></path>
<path d="{{ farLeg }}" stroke="{{ far }}" stroke-width="12"></path>
<path d="{{ body }}" stroke="{{ ink }}" stroke-width="13"></path>
<path d="{{ glow }}" pathLength="100" stroke="{{ heat }}" stroke-width="13" stroke-dasharray="{{ dash }}" stroke-dashoffset="{{ dashAt }}"></path>
<path d="{{ arm }}" stroke="{{ ink }}" stroke-width="11"></path>
</g>
<circle cx="{{ hx }}" cy="{{ hy }}" r="16" fill="{{ ink }}"></circle>
</svg>
*/
function wave(t) {
const e = (x) => x * x * x * (x * (6 * x - 15) + 10);
const u = ((t % 6) + 6) % 6;
if (u < 0.5) return 0;
if (u < 2.4) return e((u - 0.5) / 1.9);
if (u < 3.3) return 1;
if (u < 5.6) return 1 - e((u - 3.3) / 2.3);
return 0;
}
export function figureFrame(options = {}) {
const move = options.move ?? 'bridge';
const still = options.still ?? false;
const t = options.time ?? 0;
const breath = move === 'breathe';
const bw = (x) => { const u = ((x % 10) + 10) % 10; return u < 4 ? (1 - Math.cos(Math.PI * u / 4)) / 2 : (1 + Math.cos(Math.PI * (u - 4) / 6)) / 2; };
const p = still ? 1 : breath ? bw(t) : wave(t);
const q = still ? 1 : breath ? p : wave(t - 0.16);
const L = (a, b, k) => a + (b - a) * k;
const P = (a, b, k) => [L(a[0], b[0], k), L(a[1], b[1], k)];
const add = (a, x, y) => [a[0] + x, a[1] + y];
const joint = (a, c, l1, l2, side) => {
const dx = c[0] - a[0], dy = c[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.3) || 1;
const m = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - m * m));
const n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
return [a[0] + ux * m - uy * h * side, a[1] + uy * m + ux * h * side];
};
const f = (n) => n.toFixed(2);
const line = (pts, rs) => {
let d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
for (let i = 1; i < pts.length - 1; i++) {
const a = pts[i - 1], b = pts[i], c = pts[i + 1];
const la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
const ra = Math.min(rs[i - 1], la * 0.5), rc = Math.min(rs[i - 1], lc * 0.5);
const s = P(b, a, ra / la), e = P(b, c, rc / lc);
d += 'L' + f(s[0]) + ' ' + f(s[1]) + 'Q' + f(b[0]) + ' ' + f(b[1]) + ' ' + f(e[0]) + ' ' + f(e[1]);
}
const z = pts[pts.length - 1];
return d + 'L' + f(z[0]) + ' ' + f(z[1]);
};
let head, S, H, M, K, A, T, hand, elbow, farLeg = '', farArm = '', glow = '', prop = '', nearLeg, box = '16 -4 300 190';
const R = [22, 40, 26, 24, 8];
const deg = Math.PI / 180;
if (move === 'bridge' || breath) {
S = [94, 158]; head = [62, 154]; A = [214, 157]; T = [233, 162];
H = breath ? [168, 160] : P([168, 160], [163, 126], p);
M = breath ? [131, 160] : [(S[0] + H[0]) / 2, (S[1] + H[1]) / 2 + 9 * Math.sin(Math.PI * p)];
K = joint(H, A, 52, 52, -1);
const A2 = add(A, 13, 0), H2 = add(H, 4, 0);
farLeg = line([H2, joint(H2, A2, 52, 52, -1), A2, add(T, 13, 0)], [22, 7]);
if (breath) {
const top = 154 - 30 * p;
glow = 'M104 156Q134 ' + f(top - 6) + ' 164 158';
hand = [136, 148 - 13 * p]; elbow = [112, 141 - 5 * p];
} else {
hand = [160, 163]; elbow = [126, 164];
}
} else if (move === 'birddog') {
S = [116, 100 - 1.5 * p]; H = [192, 106 - 2 * p]; head = [87, 107 - 5 * q]; M = [154, 106 - 4 * p];
const rest = [246, 160], out = [292, 94];
A = [L(rest[0], out[0], q), L(rest[1], out[1], q) - 6 * Math.sin(Math.PI * q)];
K = joint(H, A, 52, 54, 1); T = add(A, L(17, 14, q), L(3, -8, q));
hand = [L(114, 50, p) - 14 * Math.sin(Math.PI * p), L(163, 80, p)]; elbow = joint(S, hand, 34, 34, -1);
const kn = [194, 158];
farLeg = line([H, kn, [246, 160], [263, 163]], [14, 7]);
farArm = line([S, [118, 131], [116, 163]], [20]);
} else if (move === 'sit') {
box = '16 -74 300 256';
A = [184, 157]; T = [203, 162];
H = [L(130, 178, p) , L(110, 57, p) - 3 * Math.sin(Math.PI * p)];
const th = (6 - 4 * p + 36 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, p * 1.02))), 1.2)) * deg;
S = add(H, 76 * Math.sin(th), -76 * Math.cos(th));
const hh = th * 0.55; head = add(S, 32 * Math.sin(hh) + 2, -32 * Math.cos(hh));
M = add(P(H, S, 0.5), -3, 0); K = joint(H, A, 52, 52, -1);
const w = Math.sin(Math.PI * p);
hand = add(P([172, 100], [184, 52], p), 34 * w, -22 * w); elbow = joint(S, hand, 35, 35, 1);
const A2 = add(A, 12, 0), H2 = add(H, 3, 0);
farLeg = line([H2, joint(H2, A2, 52, 52, -1), A2, add(T, 12, 0)], [22, 7]);
prop = 'M98 58Q94 90 100 124H152M106 124L100 164M146 124L152 164';
} else {
box = '16 -74 300 256';
A = [156, 157]; T = [175, 162];
H = P([155, 56], [122, 68], p);
const th = (2 + 70 * q) * deg;
S = add(H, 76 * Math.sin(th), -76 * Math.cos(th));
const hh = (2 + 64 * q) * deg; head = add(S, 32 * Math.sin(hh), -32 * Math.cos(hh));
M = P(H, S, 0.5); K = joint(H, A, 52, 52, -1);
hand = [L(S[0] + 6, S[0] - 1, q), S[1] + 67]; elbow = joint(S, hand, 35, 35, 1);
const A2 = add(A, 12, 0), H2 = add(H, 3, 0);
farLeg = line([H2, joint(H2, A2, 52, 52, -1), A2, add(T, 12, 0)], [22, 7]);
}
const u = ((t % 6) + 6) % 6;
const words = { bridge: ['Breathe out, lift', 'Hold', 'Breathe in, lower'], birddog: ['Breathe out, reach', 'Hold steady', 'Breathe in, return'], sit: ['Breathe out, stand', 'Stand tall', 'Breathe in, sit'], hinge: ['Breathe in, hips back', 'Pause', 'Breathe out, stand'] }[move];
const say = breath ? (((t % 10) + 10) % 10 < 4 ? 'Breathe in' : 'Breathe out') : still ? words[0] : (u < 2.4 ? words[0] : u < 3.3 ? words[1] : words[2]);
const body = line([head, S, M, H, K, A, T], R);
const zone = { bridge: [40, 18], birddog: [19, 25], sit: [50, 16], hinge: [37, 20], breathe: [0, 100] }[move];
const ink = options.ink ?? '#12303f', accent = options.accent ?? '#f4694c';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const a0 = rgb(ink), a1 = rgb(accent);
const heat = 'rgb(' + a0.map((v, i) => Math.round(L(v, a1[i], breath ? 1 : p))).join(',') + ')';
return {
box, prop, farLeg, farArm, body, glow: breath ? glow : body, heat, dash: breath ? '100 0' : zone[1] + ' 200', dashAt: breath ? 0 : -zone[0],
 arm: line([S, elbow, hand], [breath ? 12 : 20]),
hx: f(head[0]), hy: f(head[1]),
say, ink, far: options.far ?? '#5d8093', mat: options.mat ?? '#ffffff',
label: { bridge: 'Glute bridge', birddog: 'Bird dog', sit: 'Sit to stand', hinge: 'Hip hinge', breathe: 'Belly breathing' }[move] + ' demonstration'
};
}
