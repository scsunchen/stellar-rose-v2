export function clamp(v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v));
}

export function clamp01(v: number) {
  return clamp(v, 0, 1);
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function cubic(t: number, p0: number, p1: number, p2: number, p3: number) {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

/** Monotone cubic Hermite. xs must be strictly increasing. */
export function makeHermite(xs: number[], ys: number[]) {
  const n = xs.length;
  const d = new Array<number>(n - 1);
  const m = new Array<number>(n);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  }
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]) < 1e-8) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    return h00 * ys[i] + h10 * h * m[i] + h01 * ys[i + 1] + h11 * h * m[i + 1];
  };
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stem growth 0–1 across the 1.50s–4.30s window. Slow, then fast, then ease into the tip. */
const stemEase = makeHermite([0, 0.46, 0.73, 0.9, 1], [0, 0.245, 0.514, 0.86, 1]);

export function stemGrowthAt(time: number) {
  if (time <= 1.5) return 0;
  if (time >= 4.3) return 1;
  return clamp01(stemEase((time - 1.5) / 2.8));
}

export function budScaleAt(time: number) {
  if (time <= 4.3) return 0;
  if (time >= 5.55) return 1;
  return smootherstep(4.3, 5.55, time);
}

/** Global bloom morph 0 = closed bud, 1 = designed half-open pose (not a flat flower). */
export function bloomAt(time: number) {
  if (time <= 5.8) return 0;
  if (time >= 8.8) return 1;
  return smootherstep(5.8, 8.8, time);
}

export function timeWhenStemReaches(target: number) {
  let lo = 1.5;
  let hi = 4.3;
  for (let i = 0; i < 28; i++) {
    const m = (lo + hi) / 2;
    if (stemGrowthAt(m) < target) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

export const LEAF_A_TIME = timeWhenStemReaches(0.245);
export const LEAF_B_TIME = timeWhenStemReaches(0.514);

export function leafGrowAt(time: number, start: number, duration = 1.22) {
  if (time <= start) return 0;
  return smootherstep(start, start + duration, time);
}
