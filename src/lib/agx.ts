/**
 * The inverse of three's AgX tone mapping (the post chain's last step).
 *
 * AgX deliberately desaturates strong colours, which is right for light and
 * wrong for paint: a brand scarlet comes out salmon. agxInverse returns the
 * linear-sRGB value to *render* so that, after AgX, the screen shows the
 * colour asked for (or the nearest AgX can reach). Components may come out
 * negative; that is intended and survives the float render targets.
 *
 * Mirrors three/src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment,
 * assuming toneMappingExposure = 1.
 */

type V = [number, number, number];
type M = [V, V, V]; // GLSL mat3: three columns

const mul = (m: M, v: V): V => [
  m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2],
  m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2],
  m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2],
];

function inv(m: M): M {
  // Work in row-major: r[i][j] = m[j][i].
  const a = [0, 1, 2].map((i) => [0, 1, 2].map((j) => m[j][i]));
  const det =
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
    a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
    a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const c = (i: number, j: number) => {
    const r = [0, 1, 2].filter((k) => k !== i);
    const s = [0, 1, 2].filter((k) => k !== j);
    const minor = a[r[0]][s[0]] * a[r[1]][s[1]] - a[r[0]][s[1]] * a[r[1]][s[0]];
    return ((i + j) % 2 ? -1 : 1) * minor;
  };
  // Row-major inverse R[i][j] = cofactor[j][i] / det. Column j of R, read
  // down its rows i, is cofactor[j][i] / det.
  return [0, 1, 2].map((j) => [0, 1, 2].map((i) => c(j, i) / det)) as M;
}

const SRGB_TO_2020: M = [
  [0.6274, 0.0691, 0.0164],
  [0.3293, 0.9195, 0.088],
  [0.0433, 0.0113, 0.8956],
];
const B2020_TO_SRGB: M = [
  [1.6605, -0.1246, -0.0182],
  [-0.5876, 1.1329, -0.1006],
  [-0.0728, -0.0083, 1.1187],
];
const INSET: M = [
  [0.856627153315983, 0.137318972929847, 0.11189821299995],
  [0.0951212405381588, 0.761241990602591, 0.0767994186031903],
  [0.0482516061458583, 0.101439036467562, 0.811302368396859],
];
const OUTSET: M = [
  [1.1271005818144368, -0.1413297634984383, -0.14132976349843826],
  [-0.11060664309660323, 1.157823702216272, -0.11060664309660294],
  [-0.016493938717834573, -0.016493938717834257, 1.2519364065950405],
];
const MIN_EV = -12.47393;
const MAX_EV = 4.026069;

const sigmoid = (x: number) => {
  const x2 = x * x;
  const x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
};
const S0 = sigmoid(0);
const S1 = sigmoid(1);
/** The sigmoid is monotonic on [0, 1]: invert it by bisection. */
const unsigmoid = (y: number) => {
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 40; k++) {
    const mid = (lo + hi) / 2;
    if (sigmoid(mid) < y) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
};

/** Forward AgX on a linear-sRGB colour, as the shader does it. */
export function agx(c: V): V {
  let v = mul(INSET, mul(SRGB_TO_2020, c));
  v = v.map((x) => Math.min(1, Math.max(0, (Math.log2(Math.max(x, 1e-10)) - MIN_EV) / (MAX_EV - MIN_EV)))) as V;
  v = mul(OUTSET, v.map(sigmoid) as V);
  v = v.map((x) => Math.pow(Math.max(0, x), 2.2)) as V;
  return mul(B2020_TO_SRGB, v).map((x) => Math.min(1, Math.max(0, x))) as V;
}

const toLinear = (s: number) => (s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4));

/** Linear-sRGB input that AgX turns into the given sRGB hex colour. */
export function agxInverse(hex: string): V {
  const n = parseInt(hex.replace("#", ""), 16);
  const target: V = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => toLinear(x / 255)) as V;
  let v = mul(inv(B2020_TO_SRGB), target);
  v = v.map((x) => Math.pow(Math.max(0, x), 1 / 2.2)) as V;
  v = mul(inv(OUTSET), v);
  // Past what the sigmoid can produce is out of AgX's gamut: take the nearest.
  v = v.map((y) => unsigmoid(Math.min(S1, Math.max(S0, y)))) as V;
  v = v.map((x) => Math.pow(2, x * (MAX_EV - MIN_EV) + MIN_EV)) as V;
  return mul(inv(SRGB_TO_2020), mul(inv(INSET), v));
}
