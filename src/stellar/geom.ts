import * as THREE from "three";
import { cubic, lerp, mulberry32, smoothstep } from "./math";

export const WATER_Y = -2.48;
export const STEM_POINTS = [
  new THREE.Vector3(0.016, -2.48, 0.01),
  new THREE.Vector3(-0.084, -1.87, -0.072),
  new THREE.Vector3(0.126, -0.9, 0.062),
  new THREE.Vector3(-0.04, 0.43, -0.022),
  new THREE.Vector3(0, 1.01, 0),
];

export type Frame = { tangent: THREE.Vector3; normal: THREE.Vector3; binormal: THREE.Vector3 };

export function createStemCurve() {
  return new THREE.CatmullRomCurve3(STEM_POINTS, false, "catmullrom", 0.45);
}

export function parallelFrames(curve: THREE.Curve<THREE.Vector3>, n: number): Frame[] {
  const frames: Frame[] = [];
  let normal = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const tangent = curve.getTangentAt(Math.min(u, 0.9999)).normalize();
    if (i === 0) {
      const up = Math.abs(tangent.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      normal = new THREE.Vector3().crossVectors(tangent, up).normalize();
    } else {
      const prevT = frames[i - 1].tangent;
      const axis = new THREE.Vector3().crossVectors(prevT, tangent);
      const s = axis.length();
      if (s > 1e-6) {
        axis.multiplyScalar(1 / s);
        const ang = Math.atan2(s, prevT.dot(tangent));
        normal = frames[i - 1].normal.clone().applyAxisAngle(axis, ang);
      } else {
        normal = frames[i - 1].normal.clone();
      }
      normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
    }
    const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();
    frames.push({ tangent: tangent.clone(), normal: normal.clone(), binormal });
  }
  return frames;
}

export type PetalDef = {
  yaw: number;
  layerT: number;
  layer: number;
  seed: number;
  delay: number;
  len: number;
  wid: number;
  cup: number;
  rollC: number;
  rollO: number;
  bendC: number;
  bendO: number;
  pitchC: number;
  pitchO: number;
  rim: number;
  twist: number;
  asym: number;
  attach: number;
  attachY: number;
  tip: number;
  guard: boolean;
};

export function buildPetalDefs(mobile: boolean): PetalDef[] {
  const rng = mulberry32(0x5e11a1);
  const layers = mobile
    ? [
        { n: 4, guard: true },
        { n: 5, guard: false },
        { n: 5, guard: false },
        { n: 5, guard: false },
        { n: 4, guard: false },
      ]
    : [
        { n: 4, guard: true },
        { n: 5, guard: false },
        { n: 5, guard: false },
        { n: 6, guard: false },
        { n: 5, guard: false },
        { n: 4, guard: false },
      ];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const defs: PetalDef[] = [];
  let idx = 0;
  layers.forEach((layer, li) => {
    for (let i = 0; i < layer.n; i++) {
      const seed = rng();
      const layerT = layers.length === 1 ? 0 : li / (layers.length - 1);
      const yaw = layer.guard ? (i / layer.n) * Math.PI * 2 + 0.38 : idx * golden + 0.55;
      const delay = Math.min(0.52, layerT * 0.5 + (seed - 0.5) * 0.08);
      defs.push({
        yaw: yaw + (seed - 0.5) * 0.12,
        layerT,
        layer: li,
        seed,
        delay,
        len: lerp(1.22, 1.5, layerT) * lerp(0.94, 1.06, seed),
        wid: lerp(0.9, 0.28, Math.pow(layerT, 0.82)) * lerp(0.94, 1.05, seed) * (layer.guard ? 1.08 : 1),
        cup: lerp(0.48, 0.15, layerT),
        rollC: lerp(1.45, 2.2, layerT),
        rollO: lerp(0.2, 1.12, layerT),
        bendC: lerp(0.78, 1.18, layerT),
        bendO: lerp(-0.28, 0.48, layerT),
        pitchC: lerp(0.46, 0.16, layerT),
        pitchO: lerp(1.12, 0.26, layerT) * (layer.guard ? 1.04 : 1),
        rim: lerp(0.78, 0.16, layerT),
        twist: (seed - 0.5) * lerp(0.4, 0.12, layerT),
        asym: (seed - 0.5) * 0.9,
        attach: lerp(0.12, 0.012, Math.pow(layerT, 0.85)),
        attachY: lerp(layer.guard ? -0.05 : -0.01, 0.22, layerT),
        tip: (seed - 0.5) * 0.06,
        guard: layer.guard,
      });
      idx++;
    }
  });
  return defs;
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

export function evalPetal(def: PetalDef, u: number, v: number, open: number, target = new THREE.Vector3()) {
  const len = def.len;
  const env = Math.sin(Math.PI * Math.pow(Math.max(v, 0), 0.6)) * (1 - v * 0.06);
  const edge = Math.abs(u);
  const serr = Math.sin(v * 24 + def.seed * 6.2) * 0.012 * Math.pow(edge, 1.5) * Math.max(env, 0);
  const half = def.wid * (0.12 + 0.88 * Math.max(env, 0));
  const x = u * (half + serr);
  const y1 = len * 0.26;
  const y2 = len * 0.64;
  const y3 = len * (0.97 + def.tip);
  const z1 = lerp(0.01, def.cup * 0.4, open);
  const z2 = lerp(-0.02, def.cup * 0.95, open);
  const z3 = lerp(-0.055 * len, def.cup * 0.2, open);
  let y = cubic(v, 0, y1, y2, y3);
  let z = cubic(v, 0, z1, z2, z3);
  z -= (1 - u * u) * def.cup * 0.36 * open * Math.sin(Math.PI * Math.min(1, v * 1.02));
  z += Math.sin(u * Math.PI * 2.6 + v * 9.0 + def.seed * 4.0) * 0.011 * Math.pow(edge, 1.2) * v;

  const bend =
    Math.pow(v, 1.08) * lerp(def.bendC, def.bendO, open) +
    smoothstep(0.6, 1, v) * def.rim * open * (0.5 + 0.5 * u * u);
  const cb = Math.cos(bend);
  const sb = Math.sin(bend);
  const yb = y * cb - z * sb;
  const zb = y * sb + z * cb;

  const roll = u * lerp(def.rollC, def.rollO, open) * (0.3 + 0.7 * v);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const xr = x * cr + zb * sr;
  const zr = -x * sr + zb * cr;

  const tw = def.twist * v * v + def.asym * 0.05;
  const ct = Math.cos(tw);
  const st = Math.sin(tw);
  const xt = xr * ct - zr * st;
  const zt = xr * st + zr * ct;
  const yt = yb + def.asym * v * v * len * 0.05;

  const pitch = lerp(def.pitchC, def.pitchO, open);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const py = yt * cp - zt * sp;
  const pz = yt * sp + zt * cp;
  const yaw = def.yaw;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const attach = def.attach * lerp(0.88, 1.12, open);
  target.set(xt * cy + pz * sy + Math.sin(yaw) * attach, py + def.attachY, -xt * sy + pz * cy + Math.cos(yaw) * attach);
  return target;
}

function thicknessAt(u: number, v: number) {
  const x = u;
  const t = v;
  return (0.004 + 0.051 * (1 - t * t) * (0.96 - 0.72 * x * x)) * 0.58;
}

export function createPetalGeometry(def: PetalDef, segU: number, segV: number) {
  const W = segU + 1;
  const H = segV + 1;
  const grid = W * H;
  const count = grid * 2;
  const closed = new Float32Array(count * 3);
  const open = new Float32Array(count * 3);
  const nC = new Float32Array(count * 3);
  const nO = new Float32Array(count * 3);
  const aT = new Float32Array(count);
  const aX = new Float32Array(count);
  const aLayer = new Float32Array(count);
  const aDelay = new Float32Array(count);
  const aSeed = new Float32Array(count);
  const aSide = new Float32Array(count);
  const aThick = new Float32Array(count);

  const pc: THREE.Vector3[] = [];
  const po: THREE.Vector3[] = [];
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const u = (i / (W - 1)) * 2 - 1;
      const v = j / (H - 1);
      pc.push(evalPetal(def, u, v, 0, new THREE.Vector3()));
      po.push(evalPetal(def, u, v, 1, new THREE.Vector3()));
    }
  }
  const nc: THREE.Vector3[] = [];
  const no: THREE.Vector3[] = [];
  const tmpN = (gridPts: THREE.Vector3[], i: number, j: number) => {
    const i0 = Math.max(i - 1, 0);
    const i1 = Math.min(i + 1, W - 1);
    const j0 = Math.max(j - 1, 0);
    const j1 = Math.min(j + 1, H - 1);
    _a.subVectors(gridPts[j * W + i1], gridPts[j * W + i0]);
    _b.subVectors(gridPts[j1 * W + i], gridPts[j0 * W + i]);
    const n = new THREE.Vector3().crossVectors(_a, _b);
    if (n.lengthSq() < 1e-10) n.set(0, 1, 0);
    return n.normalize();
  };
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      nc.push(tmpN(pc, i, j));
      no.push(tmpN(po, i, j));
    }
  }

  const write = (dst: Float32Array, index: number, v: THREE.Vector3) => {
    dst[index * 3] = v.x;
    dst[index * 3 + 1] = v.y;
    dst[index * 3 + 2] = v.z;
  };

  for (let k = 0; k < grid; k++) {
    const i = k % W;
    const j = (k / W) | 0;
    const u = (i / (W - 1)) * 2 - 1;
    const v = j / (H - 1);
    const thick = thicknessAt(u, v);
    write(closed, k, pc[k]);
    write(open, k, po[k]);
    write(nC, k, nc[k]);
    write(nO, k, no[k]);
    const innerC = pc[k].clone().addScaledVector(nc[k], -thick);
    const innerO = po[k].clone().addScaledVector(no[k], -thick);
    write(closed, grid + k, innerC);
    write(open, grid + k, innerO);
    write(nC, grid + k, nc[k].clone().multiplyScalar(-1));
    write(nO, grid + k, no[k].clone().multiplyScalar(-1));
    for (const slot of [k, grid + k]) {
      aT[slot] = v;
      aX[slot] = u;
      aLayer[slot] = def.layerT;
      aDelay[slot] = def.delay;
      aSeed[slot] = def.seed;
      aSide[slot] = slot < grid ? 1 : -1;
      aThick[slot] = thick;
    }
  }

  const quads: number[] = [];
  const addTri = (a: number, b: number, c: number) => {
    quads.push(a, b, c);
  };
  for (let j = 0; j < H - 1; j++) {
    for (let i = 0; i < W - 1; i++) {
      const a = j * W + i;
      const b = a + 1;
      const c = a + W;
      const d = c + 1;
      addTri(a, b, c);
      addTri(b, d, c);
      addTri(grid + a, grid + c, grid + b);
      addTri(grid + b, grid + c, grid + d);
    }
  }
  const wall = (outerA: number, outerB: number) => {
    const ia = grid + outerA;
    const ib = grid + outerB;
    addTri(outerA, ia, outerB);
    addTri(outerB, ia, ib);
  };
  for (let j = 0; j < H - 1; j++) {
    wall(j * W, (j + 1) * W);
    wall(j * W + (W - 1), (j + 1) * W + (W - 1));
  }
  for (let i = 0; i < W - 1; i++) {
    wall(i, i + 1);
    wall((H - 1) * W + i, (H - 1) * W + i + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(open, 3));
  geo.setAttribute("aClosed", new THREE.BufferAttribute(closed, 3));
  geo.setAttribute("aOpen", new THREE.BufferAttribute(open, 3));
  geo.setAttribute("aNC", new THREE.BufferAttribute(nC, 3));
  geo.setAttribute("aNO", new THREE.BufferAttribute(nO, 3));
  geo.setAttribute("aT", new THREE.BufferAttribute(aT, 1));
  geo.setAttribute("aX", new THREE.BufferAttribute(aX, 1));
  geo.setAttribute("aLayer", new THREE.BufferAttribute(aLayer, 1));
  geo.setAttribute("aDelay", new THREE.BufferAttribute(aDelay, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(aSeed, 1));
  geo.setAttribute("aSide", new THREE.BufferAttribute(aSide, 1));
  geo.setAttribute("aThick", new THREE.BufferAttribute(aThick, 1));
  geo.setIndex(quads);
  geo.computeBoundingSphere();
  return geo;
}

export function createStemGeometry(curve: THREE.Curve<THREE.Vector3>, frames: Frame[]) {
  const seg = frames.length - 1;
  const radial = 8;
  const rings = seg + 1;
  const count = rings * (radial + 1);
  const center = new Float32Array(count * 3);
  const radialA = new Float32Array(count * 3);
  const aU = new Float32Array(count);
  let p = 0;
  for (let i = 0; i < rings; i++) {
    const u = i / seg;
    const c = curve.getPointAt(Math.min(u, 0.999));
    const radius = lerp(0.087, 0.058, u);
    const fr = frames[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const rx = Math.cos(a) * radius;
      const ry = Math.sin(a) * radius;
      const o = p * 3;
      center[o] = c.x;
      center[o + 1] = c.y;
      center[o + 2] = c.z;
      radialA[o] = fr.normal.x * rx + fr.binormal.x * ry;
      radialA[o + 1] = fr.normal.y * rx + fr.binormal.y * ry;
      radialA[o + 2] = fr.normal.z * rx + fr.binormal.z * ry;
      aU[p] = u;
      p++;
    }
  }
  const idx: number[] = [];
  const stride = radial + 1;
  for (let i = 0; i < seg; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(center.slice(), 3));
  geo.setAttribute("aCenter", new THREE.BufferAttribute(center, 3));
  geo.setAttribute("aRadial", new THREE.BufferAttribute(radialA, 3));
  geo.setAttribute("aU", new THREE.BufferAttribute(aU, 1));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

export function createLeafGeometry(len: number, wid: number) {
  const W = 15;
  const H = 26;
  const count = W * H;
  const pos = new Float32Array(count * 3);
  const nrm = new Float32Array(count * 3);
  const aAlong = new Float32Array(count);
  const aSide = new Float32Array(count);
  const aEdge = new Float32Array(count);
  const pts: THREE.Vector3[] = [];
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const u = (i / (W - 1)) * 2 - 1;
      const v = j / (H - 1);
      const pet = smoothstep(0, 0.16, v);
      const env = Math.sin(Math.PI * Math.pow(v, 0.72)) * (1 - v * 0.12);
      const width = v < 0.16 ? lerp(0.012, wid * 0.16, v / 0.16) : wid * Math.max(env, 0.02) * lerp(0.35, 1, pet);
      const serr = Math.sin(v * Math.PI * 9.0) * 0.012 * Math.pow(Math.abs(u), 1.4) * env;
      const x = u * (width + serr);
      const y = v * len;
      const z = -Math.abs(u) * 0.045 * env + u * u * 0.03 + Math.sin(v * 5.0) * 0.008;
      pts.push(new THREE.Vector3(x, y, z));
    }
  }
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const k = j * W + i;
      const i0 = Math.max(i - 1, 0);
      const i1 = Math.min(i + 1, W - 1);
      const j0 = Math.max(j - 1, 0);
      const j1 = Math.min(j + 1, H - 1);
      _a.subVectors(pts[j * W + i1], pts[j * W + i0]);
      _b.subVectors(pts[j1 * W + i], pts[j0 * W + i]);
      const n = new THREE.Vector3().crossVectors(_a, _b).normalize();
      if (n.z < 0) n.multiplyScalar(-1);
      pos[k * 3] = pts[k].x;
      pos[k * 3 + 1] = pts[k].y;
      pos[k * 3 + 2] = pts[k].z;
      nrm[k * 3] = n.x;
      nrm[k * 3 + 1] = n.y;
      nrm[k * 3 + 2] = n.z;
      aAlong[k] = j / (H - 1);
      aSide[k] = (i / (W - 1)) * 2 - 1;
      aEdge[k] = Math.abs(aSide[k]);
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < H - 1; j++) {
    for (let i = 0; i < W - 1; i++) {
      const a = j * W + i;
      idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute("aAlong", new THREE.BufferAttribute(aAlong, 1));
  geo.setAttribute("aSide", new THREE.BufferAttribute(aSide, 1));
  geo.setAttribute("aEdge", new THREE.BufferAttribute(aEdge, 1));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

export function createCrystalTexture() {
  const size = 384;
  const rng = mulberry32(0x51e11a);
  const data = new Uint8Array(size * size * 4);
  const cracks = Array.from({ length: 14 }, () => ({
    x: rng(),
    y: rng(),
    dx: (rng() - 0.5) * 0.2,
    dy: 0.45 + rng() * 0.55,
    w: 0.0016 + rng() * 0.0022,
  }));
  const dots = Array.from({ length: 48 }, () => ({
    x: rng(),
    y: rng(),
    r: 0.004 + rng() * 0.012,
    s: 0.35 + rng() * 0.65,
  }));
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = Math.sin(u * 16.0 + v * 2.2) * 0.01;
      const f1 = Math.pow(Math.abs(Math.sin((u + warp) * 150.0)), 22.0);
      const f2 = Math.pow(Math.abs(Math.sin((u * 0.5 + v) * 80.0)), 28.0) * 0.45;
      const micro = Math.pow(Math.abs(Math.sin(v * 360.0 + u * 18.0)), 36.0) * 0.3;
      let crack = 0;
      for (const c of cracks) {
        const px = u - c.x;
        const py = v - c.y;
        const len2 = c.dx * c.dx + c.dy * c.dy;
        const t = Math.min(1, Math.max(0, (px * c.dx + py * c.dy) / len2));
        const dx = px - c.dx * t;
        const dy = py - c.dy * t;
        const d2 = dx * dx + dy * dy;
        crack = Math.max(crack, Math.exp(-d2 / (c.w * c.w)));
      }
      let inc = 0;
      for (const p of dots) {
        const dx = u - p.x;
        const dy = v - p.y;
        inc = Math.max(inc, Math.exp(-(dx * dx + dy * dy) / (p.r * p.r)) * p.s);
      }
      const o = (y * size + x) * 4;
      data[o] = Math.min(255, (f1 * 0.9 + f2) * 255);
      data[o + 1] = Math.min(255, inc * 255);
      data[o + 2] = Math.min(255, crack * 255);
      data[o + 3] = Math.min(255, (f1 * 0.7 + micro + inc * 0.35) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function orientLeaf(mesh: THREE.Object3D, dir: THREE.Vector3) {
  const side = dir.clone().normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const xAxis = new THREE.Vector3().crossVectors(up, side);
  if (xAxis.lengthSq() < 1e-6) xAxis.set(1, 0, 0);
  xAxis.normalize();
  const zAxis = new THREE.Vector3().crossVectors(side, xAxis).normalize();
  const m = new THREE.Matrix4().makeBasis(xAxis, side, zAxis);
  mesh.quaternion.setFromRotationMatrix(m);
}
