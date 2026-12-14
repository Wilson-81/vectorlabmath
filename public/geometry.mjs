export const add = (a, b) => a.map((value, i) => value + b[i]);
export const sub = (a, b) => a.map((value, i) => value - b[i]);
export const scale = (a, k) => a.map(value => value * k);
export const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
export const cross = ([x,y,z], [a,b,c]) => [y*c-z*b, z*a-x*c, x*b-y*a];
export const length = a => Math.hypot(...a);
export const unit = a => scale(a, 1 / length(a));
export const O = [0,0,0];
const ANGLE_EPS = 1e-10;
const gapTolerance = q => Math.max(length(q), 1) * 1e-10;
const degrees = radians => radians * 180 / Math.PI;
const clamp = x => Math.max(-1, Math.min(1, x));
const validDirection = a => length(a) >= 1e-12;

export function solve(mode, f) {
  const required = {
    skew: [['u','方向向量 u'], ['v','方向向量 v']],
    common: [['u','方向向量 u'], ['v','方向向量 v']],
    point: [['u','方向向量 u']],
    projection: [['b','投影方向 b']],
    angle: [['u','直线方向向量 u'], ['n','平面法向量 n']],
  }[mode];
  for (const [key, label] of required) {
    if (!validDirection(f[key])) return { error: label + '的长度须至少为 10⁻¹²。' };
  }

  if (mode === 'point') {
    const q = sub(f.P, f.A);
    const t = dot(q, f.u) / dot(f.u, f.u);
    const H = add(f.A, scale(f.u, t));
    const d = length(cross(q, unit(f.u)));
    return { q, t, H, d, type: d <= gapTolerance(q) ? 'on-line' : 'off-line' };
  }
  if (mode === 'projection') {
    const scalar = dot(f.a, unit(f.b));
    const factor = scalar / length(f.b);
    return { scalar, factor, H: scale(unit(f.b), scalar),
      type: Math.abs(scalar) <= length(f.a)*ANGLE_EPS ? 'zero' : scalar > 0 ? 'positive' : 'negative' };
  }
  if (mode === 'angle') {
    const U = unit(f.u);
    const N = unit(f.n);
    const cosine = clamp(dot(U,N));
    const alongPlane = sub(U, scale(N, cosine));
    const theta = degrees(Math.atan2(Math.abs(cosine), length(alongPlane)));
    const beta = degrees(Math.atan2(length(alongPlane), cosine));
    const offset = dot(f.A,N) - f.k / length(f.n);
    const foot = sub(f.A, scale(N, offset));
    const isParallel = Math.abs(cosine) <= ANGLE_EPS;
    const isNormal = length(alongPlane) <= ANGLE_EPS;
    const T = isParallel ? null : sub(f.A, scale(U, offset/cosine));
    return { theta, beta, foot, T, U, N, alongPlane, isNormal,
      type: isParallel ? Math.abs(offset) <= gapTolerance(f.A) ? 'contained' : 'parallel-plane' : isNormal ? 'normal' : 'inclined' };
  }

  const q = sub(f.B, f.A);
  const U = unit(f.u), V = unit(f.v);
  const crossUnit = cross(U,V);
  const sine = length(crossUnit);
  const n = cross(f.u, f.v);
  if (sine <= ANGLE_EPS) {
    const H = f.A;
    const s = dot(sub(H,f.B), V) / length(f.v);
    const K = add(f.B, scale(f.v,s));
    const d = length(cross(q,U));
    return { q,n,t:0,s,H,K,d,type:d <= gapTolerance(q) ? 'coincident' : 'parallel' };
  }
  const N = unit(crossUnit);
  const t = dot(cross(q,V), N) / (sine*length(f.u));
  const s = dot(cross(q,U), N) / (sine*length(f.v));
  const H = add(f.A, scale(f.u,t));
  const K = add(f.B, scale(f.v,s));
  const d = Math.abs(dot(q,N));
  return { q,n,t,s,H,K,d,type:d <= gapTolerance(q) ? 'intersect' : 'skew' };
}

export function format(value, decimals = 3) {
  const abs = Math.abs(value);
  if (abs >= 1e6 || (abs > 0 && abs < 10 ** -decimals)) return value.toExponential(2);
  return Number(value.toFixed(decimals)).toString();
}
export const vec = (a, digits = 3) => '(' + a.map(v => format(v,digits)).join(', ') + ')';
