import * as THREE from "three";
import { RoseAudio } from "./audio";
import {
  buildPetalDefs,
  createCrystalTexture,
  createLeafGeometry,
  createPetalGeometry,
  createStemCurve,
  createStemGeometry,
  evalPetal,
  orientLeaf,
  parallelFrames,
  WATER_Y,
  type PetalDef,
} from "./geom";
import {
  bloomAt,
  budScaleAt,
  clamp,
  leafGrowAt,
  LEAF_A_TIME,
  LEAF_B_TIME,
  lerp,
  smoothstep,
  stemGrowthAt,
} from "./math";
import type { Look } from "./palette";
import { PRESETS } from "./palette";
import * as SH from "./shaders";

export type ProgressHook = (progress: number) => void;

type Mode = "grow" | "idle" | "hold" | "rebloom" | "dissolve";

const ASH = 1400;

export class StellarEngine {
  readonly renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private bg = new THREE.Scene();
  private petals = new THREE.Scene();
  private ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh;
  private curve = createStemCurve();
  private frames;
  private flower = new THREE.Group();
  private defs: PetalDef[] = [];
  private stemMat!: THREE.ShaderMaterial;
  private leafMats: THREE.ShaderMaterial[] = [];
  private petalMat!: THREE.ShaderMaterial;
  private waterMat!: THREE.ShaderMaterial;
  private skyMat!: THREE.ShaderMaterial;
  private gemMats: THREE.ShaderMaterial[] = [];
  private coreMat!: THREE.ShaderMaterial;
  private starMat!: THREE.ShaderMaterial;
  private dustMat!: THREE.ShaderMaterial;
  private mistMat!: THREE.ShaderMaterial;
  private moteMat!: THREE.ShaderMaterial;
  private ashMat!: THREE.ShaderMaterial;
  private copyMat!: THREE.ShaderMaterial;
  private brightMat!: THREE.ShaderMaterial;
  private blurMat!: THREE.ShaderMaterial;
  private compMat!: THREE.ShaderMaterial;
  private beauty!: THREE.WebGLRenderTarget;
  private plate!: THREE.WebGLRenderTarget;
  private bloomA!: THREE.WebGLRenderTarget;
  private bloomB!: THREE.WebGLRenderTarget;
  private bloomC!: THREE.WebGLRenderTarget;
  private spark: THREE.Sprite;
  private motes: THREE.Points;
  private ash: THREE.Points;
  private ashGeo: THREE.BufferGeometry;
  private shared: Record<string, THREE.IUniform>;
  private ripples = [-30, -30, -30, -30];
  private rippleCursor = 0;
  private envTime = 0;
  private growTime = 0;
  private mode: Mode = "grow";
  private bloom = 0;
  private holding = false;
  private pendingHold = false;
  private reT = 0;
  private reFrom = 0;
  private dissT = 0;
  private dissFromT = 0;
  private dissBloom = 0;
  private dissStem = 0;
  private dissLeafA = 0;
  private dissLeafB = 0;
  private lockedStem = 1;
  private lockedLeafA = 1;
  private lockedLeafB = 1;
  private fired = { a: false, b: false, c: false, pulse: false };
  private userYaw = 0;
  private userPitch = 0;
  private zoom = 1;
  private yawVel = 0;
  private pitchVel = 0;
  private userOwned = false;
  private autoHeld = 0;
  private dragging = false;
  private moved = 0;
  private pointers = new Map<number, { x: number; y: number }>();
  private lastX = 0;
  private lastY = 0;
  private pinchDist = 0;
  private pinchZoom = 1;
  private resetT = -1;
  private resetFrom = { yaw: 0, pitch: 0, zoom: 1 };
  private lookTarget = new THREE.Vector3();
  private camPos = new THREE.Vector3();
  private panel = false;
  private mobile = false;
  private offX = 0;
  private offY = 0;
  private pr = 1;
  private pointerWorld = new THREE.Vector3(0, 1, 4);
  private audio = new RoseAudio();
  private onProgress: ProgressHook;
  private sized = "";
  private ro: ResizeObserver | null = null;
  private glowBase = 0.6;
  private disposed = false;
  private last = performance.now();
  private viewTime = 0;
  private warmBoost = 0;
  private sepalMats: THREE.ShaderMaterial[] = [];
  private leafA!: THREE.ShaderMaterial;
  private leafB!: THREE.ShaderMaterial;

  constructor(canvas: HTMLCanvasElement, onProgress: ProgressHook, initial?: Look) {
    this.onProgress = onProgress;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("需要 WebGL 2");
    this.renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, alpha: false });
    this.renderer.setClearColor(0x070b14, 1);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.autoClear = false;
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.05, 180);
    this.frames = parallelFrames(this.curve, 120);
    const look = initial ?? PRESETS[0];
    this.glowBase = 0.25 + look.glow * 1.15;
    this.shared = {
      uPetal: { value: new THREE.Color(look.petal) },
      uTransmit: { value: new THREE.Color(look.transmit) },
      uRim: { value: new THREE.Color(look.rim) },
      uGrade: { value: look.grade },
      uSkyDark: { value: look.skyDark },
      uWarmGain: { value: look.warmGain },
      uRimAmt: { value: look.rimAmt },
      uGlass: { value: look.glass },
      uGalaxy: { value: look.galaxy },
      uGlow: { value: 0 },
      uExposure: { value: look.exposure },
      uMist: { value: look.mist },
      uRippleAmt: { value: look.ripple },
      uTime: { value: 0 },
      uKeyDir: { value: new THREE.Vector3(0.62, 0.78, 0.28).normalize() },
      uWarmPos: { value: new THREE.Vector3(1.2, 1.8, 0.8) },
      uBreath: { value: 0 },
      uBreathAmp: { value: 0.02 },
      uDissolve: { value: 0 },
      uCorePulse: { value: 0 },
      uPresence: { value: 0 },
      uBloom: { value: 0 },
      uGrow: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uUsePlate: { value: 1 },
      uPlate: { value: null },
      uCrystal: { value: createCrystalTexture() },
      uRippleStart: { value: this.ripples },
      uCam: { value: new THREE.Vector3() },
      uConverge: { value: 0 },
      uDrift: { value: 1 },
      uRush: { value: 0 },
      uPointer: { value: this.pointerWorld },
      uPr: { value: 1 },
      uFade: { value: 0 },
      uSweep: { value: 0 },
      uEmit: { value: 0.2 },
      uAge: { value: 0 },
      uDur: { value: 1.2 },
    };
    this.mobile = Math.min(window.innerWidth, window.innerHeight) < 760;
    this.applyGlow();
    this.buildScene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.compMat);
    this.spark = this.makeSpark();
    this.bg.add(this.spark);
    this.motes = this.makeMotes();
    this.bg.add(this.motes);
    const ash = this.makeAsh();
    this.ash = ash.points;
    this.ashGeo = ash.geo;
    this.petals.add(this.ash);
    this.resize();
    if (typeof ResizeObserver !== "undefined") {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(canvas);
    }
    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointercancel", this.onUp);
    canvas.addEventListener("wheel", this.onWheel, { passive: false });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    window.addEventListener("resize", this.resize);
    this.renderer.setAnimationLoop(this.loop);
  }

  private u(name: string) {
    return this.shared[name];
  }

  private shader(
    vert: string,
    frag: string,
    extra: Record<string, THREE.IUniform> = {},
    opts: Partial<THREE.ShaderMaterialParameters> = {},
  ) {
    return new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { ...this.shared, ...extra },
      ...opts,
    });
  }

  private buildScene() {
    const mobile = Math.min(window.innerWidth, window.innerHeight) < 820;
    this.skyMat = this.shader(SH.skyVert, SH.skyFrag, {}, { side: THREE.BackSide, depthWrite: false, depthTest: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), this.skyMat);
    sky.frustumCulled = false;
    sky.renderOrder = -20;
    this.bg.add(sky);

    this.waterMat = this.shader(SH.waterVert, SH.waterFrag, {});
    const water = new THREE.Mesh(new THREE.CircleGeometry(36, 72), this.waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = WATER_Y;
    water.renderOrder = 0;
    this.bg.add(water);

    this.stemMat = this.shader(SH.stemVert, SH.stemFrag, {}, { transparent: true, depthWrite: true, side: THREE.FrontSide });
    const stem = new THREE.Mesh(createStemGeometry(this.curve, this.frames), this.stemMat);
    stem.renderOrder = 2;
    this.bg.add(stem);

    const leafGeo = createLeafGeometry(0.98, 0.36);
    this.leafA = this.shader(SH.leafVert, SH.leafFrag, { uGrow: { value: 0 }, uSweep: { value: 0 } }, { transparent: true, side: THREE.DoubleSide, depthWrite: true });
    this.leafB = this.shader(SH.leafVert, SH.leafFrag, { uGrow: { value: 0 }, uSweep: { value: 0 } }, { transparent: true, side: THREE.DoubleSide, depthWrite: true });
    this.leafMats.push(this.leafA, this.leafB);
    const leaf0 = new THREE.Mesh(leafGeo, this.leafA);
    const leaf1 = new THREE.Mesh(leafGeo, this.leafB);
    this.placeLeaf(leaf0, 0.245, -1, -0.65);
    this.placeLeaf(leaf1, 0.514, 1, 0.42);
    leaf0.scale.setScalar(0.86);
    leaf1.scale.setScalar(0.86);
    leaf0.renderOrder = 3;
    leaf1.renderOrder = 3;
    this.bg.add(leaf0, leaf1);

    this.gemMats = [];
    const crystalGeo = new THREE.CylinderGeometry(0.05, 0.13, 0.62, 6, 1);
    crystalGeo.translate(0, 0.28, 0);
    const spots: [number, number, number, number][] = [
      [0.92, 0.2, 0.62, 0.85],
      [1.25, -0.15, -0.2, 1.15],
      [-0.88, 0.35, 0.42, 0.7],
      [-1.22, -0.05, -0.48, 1.05],
      [0.28, 0.55, -1.05, 0.62],
    ];
    for (const [x, z, rot, sc] of spots) {
      const mat = this.shader(SH.gemVert, SH.gemFrag, { uDissolve: { value: 0 }, uEmit: { value: 0.12 } }, { transparent: true, depthWrite: true });
      this.gemMats.push(mat);
      const m = new THREE.Mesh(crystalGeo, mat);
      m.position.set(x, WATER_Y, z);
      m.rotation.y = rot;
      m.rotation.z = (x > 0 ? -0.12 : 0.1) + (z - 0.2) * 0.05;
      m.scale.setScalar(sc);
      this.bg.add(m);
    }

    this.buildGalaxy();
    this.buildDust();
    this.buildMist();

    this.defs = buildPetalDefs(mobile);
    const segU = mobile ? 34 : 44;
    const segV = mobile ? 32 : 42;
    this.petalMat = this.shader(
      SH.petalVert,
      SH.petalFrag,
      {},
      { transparent: true, depthWrite: false, side: THREE.FrontSide },
    );
    for (const def of this.defs) {
      const mesh = new THREE.Mesh(createPetalGeometry(def, segU, segV), this.petalMat);
      mesh.renderOrder = 6;
      this.flower.add(mesh);
    }

    this.coreMat = this.shader(
      SH.gemVert,
      SH.gemFrag,
      { uDissolve: this.u("uDissolve"), uEmit: { value: 0.85 } },
      { transparent: true, depthWrite: true },
    );
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), this.coreMat);
    core.position.set(0, 0.2, 0.02);
    core.scale.set(0.85, 1.15, 0.85);
    core.renderOrder = 4;
    this.flower.add(core);

    const sepalGeo = createLeafGeometry(0.46, 0.09);
    for (let i = 0; i < 5; i++) {
      const mat = this.shader(
        SH.leafVert,
        SH.leafFrag,
        { uGrow: { value: 1 }, uSweep: { value: 0 } },
        { transparent: true, side: THREE.DoubleSide, depthWrite: false },
      );
      this.sepalMats.push(mat);
      const m = new THREE.Mesh(sepalGeo, mat);
      const yaw = (i / 5) * Math.PI * 2 + 0.25;
      const dir = new THREE.Vector3(Math.sin(yaw), -0.62, Math.cos(yaw)).normalize();
      m.position.set(Math.sin(yaw) * 0.05, -0.01, Math.cos(yaw) * 0.05);
      orientLeaf(m, dir);
      m.scale.setScalar(0.62);
      m.renderOrder = 5;
      this.flower.add(m);
    }

    const receptacle = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 28, 18),
      this.shader(SH.gemVert, SH.gemFrag, { uDissolve: this.u("uDissolve"), uEmit: { value: 0.18 } }, { transparent: true, depthWrite: true }),
    );
    receptacle.scale.set(1, 0.68, 1);
    receptacle.position.y = -0.02;
    receptacle.renderOrder = 4;
    this.flower.add(receptacle);

    this.curve.getPointAt(0.999, this.flower.position);
    this.flower.rotation.order = "YXZ";
    this.flower.rotation.y = 0.2;
    this.flower.rotation.x = 0.49;
    this.flower.rotation.z = -0.06;
    this.flower.scale.set(0.0001, 0.0001, 0.0001);
    this.petals.add(this.flower);

    this.copyMat = new THREE.ShaderMaterial({
      vertexShader: SH.copyVert,
      fragmentShader: SH.copyFrag,
      uniforms: { uTex: { value: null } },
      depthTest: false,
      depthWrite: false,
    });
    this.brightMat = new THREE.ShaderMaterial({
      vertexShader: SH.copyVert,
      fragmentShader: SH.brightFrag,
      uniforms: { uTex: { value: null }, uThreshold: { value: 0.62 } },
      depthTest: false,
      depthWrite: false,
    });
    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: SH.copyVert,
      fragmentShader: SH.blurFrag,
      uniforms: { uTex: { value: null }, uDir: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
    });
    this.compMat = new THREE.ShaderMaterial({
      vertexShader: SH.copyVert,
      fragmentShader: SH.compFrag,
      uniforms: {
        uScene: { value: null },
        uBloomA: { value: null },
        uBloomB: { value: null },
        uGlow: this.u("uGlow"),
        uExposure: this.u("uExposure"),
        uVignette: { value: 0.85 },
      },
      depthTest: false,
      depthWrite: false,
    });
  }

  private placeLeaf(mesh: THREE.Mesh, arc: number, sideSign: number, lift: number) {
    const u = arc;
    const p = this.curve.getPointAt(u);
    const t = this.curve.getTangentAt(u).normalize();
    const side = new THREE.Vector3().crossVectors(t, new THREE.Vector3(0, 1, 0));
    if (side.lengthSq() < 1e-5) side.set(1, 0, 0);
    side.normalize().multiplyScalar(sideSign);
    side.y += lift;
    side.normalize();
    const radius = lerp(0.087, 0.058, u);
    mesh.position.copy(p).addScaledVector(side, radius * 0.92);
    orientLeaf(mesh, side);
  }

  private buildGalaxy() {
    const count = 16400 + 555 + 10;
    const anchor = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const seed = new Float32Array(count);
    const kind = new Float32Array(count);
    const rng = (function mul() {
      let a = 0x91a77;
      return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    })();
    const axis = new THREE.Vector3(1, 0.78, 0.22).normalize();
    const side = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 1, 0)).normalize();
    const bin = new THREE.Vector3().crossVectors(side, axis).normalize();
    const center = new THREE.Vector3(0.2, 0.2, -1.6);
    const flower = new THREE.Vector3(0, 0.85, 0);
    for (let i = 0; i < 16400; i++) {
      const arm = i % 4;
      const t = Math.pow(rng(), 0.72);
      const along = (t - 0.42) * 52;
      const spiral = along * 0.11 + arm * 1.57 + rng() * 0.4;
      const spread = 0.35 + Math.pow(Math.abs(along) / 26, 1.15) * 3.2;
      const s = (rng() - 0.5) * spread;
      const th = (rng() - 0.5) * (0.25 + spread * 0.35);
      const wobble = Math.sin(spiral) * s * 0.65;
      const p = center
        .clone()
        .addScaledVector(axis, along)
        .addScaledVector(side, Math.cos(spiral) * s + wobble * 0.2)
        .addScaledVector(bin, Math.sin(spiral) * s * 0.45 + th);
      if (p.distanceTo(flower) < 1.55) {
        const push = p.clone().sub(flower);
        if (push.lengthSq() < 1e-4) push.set(1, 0, 0);
        p.addScaledVector(push.normalize(), 1.55 - p.distanceTo(flower) + 0.2);
      }
      anchor[i * 3] = p.x;
      anchor[i * 3 + 1] = p.y;
      anchor[i * 3 + 2] = p.z;
      size[i] = 1.1 + rng() * 2.4;
      seed[i] = rng();
      kind[i] = 0;
    }
    for (let i = 0; i < 555; i++) {
      const k = 16400 + i;
      const rr = 8 + rng() * 46;
      const th = rng() * Math.PI * 2;
      const ph = Math.acos(2 * rng() - 1);
      anchor[k * 3] = Math.sin(ph) * Math.cos(th) * rr;
      anchor[k * 3 + 1] = (Math.cos(ph) * 0.6 + 0.2) * rr * 0.55;
      anchor[k * 3 + 2] = Math.sin(ph) * Math.sin(th) * rr - 2;
      size[k] = 0.8 + rng() * 1.8;
      seed[k] = rng();
      kind[k] = 1;
    }
    for (let i = 0; i < 10; i++) {
      const k = 16400 + 555 + i;
      anchor[k * 3] = (rng() - 0.4) * 30;
      anchor[k * 3 + 1] = rng() * 12 - 2;
      anchor[k * 3 + 2] = -rng() * 20;
      size[k] = 6 + rng() * 6;
      seed[k] = rng();
      kind[k] = 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(anchor.slice(), 3));
    geo.setAttribute("aAnchor", new THREE.BufferAttribute(anchor, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    geo.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
    this.starMat = this.shader(
      SH.starVert,
      SH.starFrag,
      {},
      { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
    );
    const pts = new THREE.Points(geo, this.starMat);
    pts.frustumCulled = false;
    pts.renderOrder = 1;
    this.bg.add(pts);
  }

  private buildDust() {
    const geo = new THREE.PlaneGeometry(46, 7.5, 40, 6);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const axis = new THREE.Vector3(1, 0.78, 0.22).normalize();
    const side = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 1, 0)).normalize();
    const center = new THREE.Vector3(-1.5, -0.4, -2.4);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const p = center.clone().addScaledVector(axis, x).addScaledVector(side, y);
      p.y += Math.sin(x * 0.15) * 0.6;
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    geo.computeVertexNormals();
    this.dustMat = this.shader(
      SH.dustVert,
      SH.dustFrag,
      {},
      { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending },
    );
    const mesh = new THREE.Mesh(geo, this.dustMat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    this.bg.add(mesh);
  }

  private buildMist() {
    const n = 700;
    const base = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    const sign = new Float32Array(n);
    const rng = (seed0: number) => {
      let a = seed0;
      return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    const r = rng(77);
    const joint = this.curve.getPointAt(0.96);
    for (let i = 0; i < n; i++) {
      const front = i < n / 2;
      base[i * 3] = joint.x + (r() - 0.5) * 0.18;
      base[i * 3 + 1] = joint.y - 0.05 + (r() - 0.5) * 0.08;
      base[i * 3 + 2] = joint.z + (front ? 0.06 : -0.08) + (r() - 0.5) * 0.1;
      seed[i] = r();
      sign[i] = front ? 1 : -1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("aBase", new THREE.BufferAttribute(base, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    geo.setAttribute("aSign", new THREE.BufferAttribute(sign, 1));
    this.mistMat = this.shader(
      SH.mistVert,
      SH.mistFrag,
      {},
      { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
    );
    const pts = new THREE.Points(geo, this.mistMat);
    pts.frustumCulled = false;
    pts.renderOrder = 4;
    this.bg.add(pts);
  }

  private makeSpark() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.18, "rgba(255,255,255,0.75)");
    grd.addColorStop(0.45, "rgba(255,255,255,0.18)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.LinearSRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      color: new THREE.Color("#57CEFF"),
    });
    const s = new THREE.Sprite(mat);
    s.position.set(0.02, WATER_Y + 0.05, 0.02);
    s.scale.setScalar(0.42);
    s.renderOrder = 8;
    return s;
  }

  private makeMotes() {
    const n = 160;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.moteMat = this.shader(
      SH.moteVert,
      SH.moteFrag,
      {},
      { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
    );
    const pts = new THREE.Points(geo, this.moteMat);
    pts.frustumCulled = false;
    pts.renderOrder = 7;
    return pts;
  }

  private makeAsh() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ASH * 3), 3));
    geo.setAttribute("aNormal", new THREE.BufferAttribute(new Float32Array(ASH * 3), 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(new Float32Array(ASH), 1));
    geo.setAttribute("aSign", new THREE.BufferAttribute(new Float32Array(ASH), 1));
    this.ashMat = this.shader(
      SH.ashVert,
      SH.ashFrag,
      {},
      { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
    );
    const points = new THREE.Points(geo, this.ashMat);
    points.frustumCulled = false;
    points.visible = false;
    points.renderOrder = 9;
    return { points, geo };
  }

  setLook(look: Look) {
    (this.u("uPetal").value as THREE.Color).set(look.petal);
    (this.u("uTransmit").value as THREE.Color).set(look.transmit);
    (this.u("uRim").value as THREE.Color).set(look.rim);
    this.u("uGrade").value = look.grade;
    this.u("uSkyDark").value = look.skyDark;
    this.u("uWarmGain").value = look.warmGain;
    this.u("uRimAmt").value = look.rimAmt;
    this.u("uGlass").value = look.glass;
    this.u("uGalaxy").value = look.galaxy;
    this.glowBase = 0.25 + look.glow * 1.15;
    this.applyGlow();
    this.u("uExposure").value = look.exposure;
    this.u("uMist").value = look.mist;
    this.u("uRippleAmt").value = look.ripple;
    const sprite = this.spark.material as THREE.SpriteMaterial;
    sprite.color.copy(this.u("uTransmit").value as THREE.Color);
  }

  setChrome(panel: boolean, mobile: boolean) {
    this.panel = panel;
    this.mobile = mobile;
    this.applyGlow();
  }

  private applyGlow() {
    this.u("uGlow").value = this.glowBase * (this.mobile ? 0.62 : 1);
  }

  setSound(on: boolean) {
    void this.audio.setEnabled(on);
  }

  regrow() {
    if (this.mode === "dissolve") return;
    this.holding = false;
    this.pendingHold = false;
    const stem = this.currentStem();
    const bud = this.currentBud();
    if (stem < 0.02 && bud < 0.05) {
      this.startFresh();
      return;
    }
    const fromGrow = this.mode === "grow";
    this.mode = "dissolve";
    this.dissT = 0;
    this.dissFromT = fromGrow ? this.growTime : this.viewTime;
    this.dissBloom = this.bloom;
    this.dissStem = stem;
    this.dissLeafA = this.currentLeaf(0);
    this.dissLeafB = this.currentLeaf(1);
    this.spawnAsh();
    this.audio.chime(620);
  }

  beginHold() {
    if (this.mode === "dissolve") return;
    this.holding = true;
    const budReady = this.currentBud() > 0.92 && (this.mode !== "grow" || this.growTime >= 5.45);
    if (!budReady) {
      this.pendingHold = true;
      return;
    }
    this.enterHold();
  }

  endHold() {
    const wasPending = this.pendingHold && this.mode !== "hold";
    this.holding = false;
    this.pendingHold = false;
    if (wasPending) return;
    if (this.mode === "hold") {
      this.mode = "rebloom";
      this.reT = 0;
      this.reFrom = this.bloom;
      this.audio.chime(740);
    }
  }

  cancelHold() {
    const wasHold = this.mode === "hold";
    this.holding = false;
    this.pendingHold = false;
    if (wasHold) {
      this.mode = "rebloom";
      this.reT = 0;
      this.reFrom = this.bloom;
    }
  }

  resetView() {
    const t = this.cameraScriptTime();
    const pose = this.scriptPose(t);
    const displayedYaw = pose.pathYaw + (this.userOwned ? this.autoHeld : pose.auto) + this.userYaw;
    this.userOwned = false;
    this.userYaw = displayedYaw - pose.pathYaw - pose.auto;
    this.resetFrom = { yaw: this.userYaw, pitch: this.userPitch, zoom: this.zoom };
    this.resetT = 0;
  }

  private enterHold() {
    this.pendingHold = false;
    this.viewTime = this.mode === "grow" ? this.growTime : this.viewTime;
    this.mode = "hold";
  }

  private startFresh() {
    this.mode = "grow";
    this.growTime = 0;
    this.bloom = 0;
    this.reT = 0;
    this.dissT = 0;
    this.warmBoost = 0;
    this.fired = { a: false, b: false, c: false, pulse: false };
    this.userOwned = false;
    this.userYaw = 0;
    this.userPitch = 0;
    this.zoom = 1;
    this.viewTime = 0;
    this.yawVel = 0;
    this.pitchVel = 0;
    this.ash.visible = false;
    this.u("uDissolve").value = 0;
  }

  private modeTime() {
    if (this.mode === "grow") return this.growTime;
    if (this.mode === "dissolve") return this.dissFromT;
    return 10;
  }

  private cameraScriptTime() {
    if (this.mode === "dissolve") {
      const k = smoothstep(0, 1, Math.min(1, this.dissT / 1.2));
      return lerp(this.dissFromT, 0, k * k * (3 - 2 * k));
    }
    if (this.mode === "grow") return this.growTime;
    return this.viewTime;
  }

  private currentStem() {
    if (this.mode === "dissolve") return this.dissStem;
    if (this.mode === "grow") return stemGrowthAt(this.growTime);
    return 1;
  }

  private currentBud() {
    if (this.mode === "dissolve") return budScaleAt(Math.max(this.dissFromT, 4.3));
    if (this.mode === "grow") return budScaleAt(this.growTime);
    return 1;
  }

  private currentLeaf(which: 0 | 1) {
    if (this.mode === "dissolve") return which === 0 ? this.dissLeafA : this.dissLeafB;
    if (this.mode === "grow") return leafGrowAt(this.growTime, which === 0 ? LEAF_A_TIME : LEAF_B_TIME);
    return 1;
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (!Number.isFinite(dt) || dt < 0) dt = 0;
    if (dt > 0.05) dt = 0.05;
    this.frame(dt);
  };

  private frame(dt: number) {
    this.envTime += dt;
    if (this.mode === "grow") {
      this.growTime = Math.min(10, this.growTime + dt);
      this.viewTime = this.growTime;
      if (this.pendingHold && this.holding && this.growTime >= 5.5 && budScaleAt(this.growTime) > 0.92) {
        this.growTime = Math.min(this.growTime, 5.62);
        this.viewTime = this.growTime;
        this.bloom = 0;
        this.enterHold();
      } else if (this.growTime >= 10 && this.mode === "grow") {
        this.mode = "idle";
        this.viewTime = 10;
        this.bloom = 1;
      } else if (this.mode === "grow") {
        this.bloom = bloomAt(this.growTime);
      }
      if (!this.fired.a && this.growTime > 0.18) {
        this.fired.a = true;
        this.spawnRipple();
      }
      if (!this.fired.b && this.growTime > 0.62) {
        this.fired.b = true;
        this.spawnRipple();
      }
      if (!this.fired.c && this.growTime > 1.05) {
        this.fired.c = true;
        this.spawnRipple();
      }
      if (!this.fired.pulse && this.growTime > 7.35) {
        this.fired.pulse = true;
        this.spawnRipple();
        this.audio.chime(988);
      }
    } else if (this.mode === "idle") {
      this.bloom = 1;
    } else if (this.mode === "hold") {
      this.bloom = Math.max(0, this.bloom - dt / 1.15);
    } else if (this.mode === "rebloom") {
      this.reT += dt;
      const k = smoothstep(0, 6.4, Math.min(this.reT, 6.4));
      const s = k * k * (3 - 2 * k);
      this.bloom = lerp(this.reFrom, 1, s);
      if (this.reT > 6.4) {
        const w = clamp((this.reT - 6.4) / 1.6, 0, 1);
        this.warmBoost = Math.sin(w * Math.PI) * 0.4;
      }
      if (this.reT > 8.2) {
        this.mode = "idle";
        this.warmBoost = 0;
        this.bloom = 1;
      }
    } else if (this.mode === "dissolve") {
      this.dissT += dt;
      const k = clamp(this.dissT / 1.2, 0, 1);
      this.u("uDissolve").value = k * k * (3 - 2 * k);
      this.u("uAge").value = this.dissT;
      this.bloom = this.dissBloom;
      if (k >= 1) this.startFresh();
    }

    if (this.resetT >= 0) {
      this.resetT += dt;
      const k = smoothstep(0, 0.85, this.resetT);
      const s = k * k * (3 - 2 * k);
      this.userYaw = lerp(this.resetFrom.yaw, 0, s);
      this.userPitch = lerp(this.resetFrom.pitch, 0, s);
      this.zoom = lerp(this.resetFrom.zoom, 1, s);
      if (this.resetT >= 0.85) this.resetT = -1;
    } else if (!this.dragging) {
      this.userYaw += this.yawVel * dt;
      this.userPitch += this.pitchVel * dt;
      const damp = Math.exp(-3.2 * dt);
      this.yawVel *= damp;
      this.pitchVel *= damp;
    }

    const stem = this.currentStem();
    const bud = this.currentBud();
    const leafA = this.currentLeaf(0);
    const leafB = this.currentLeaf(1);
    this.u("uGrow").value = stem;
    this.stemMat.uniforms.uGrow.value = stem;
    this.leafA.uniforms.uGrow.value = leafA;
    this.leafB.uniforms.uGrow.value = leafB;
    this.leafA.uniforms.uSweep.value = clamp((leafA - 0.78) / 0.22, 0, 1);
    this.leafB.uniforms.uSweep.value = clamp((leafB - 0.78) / 0.22, 0, 1);
    for (const m of this.sepalMats) m.uniforms.uGrow.value = 1;
    this.u("uBloom").value = this.bloom;
    const breatheOn =
      this.mode === "idle" || this.mode === "rebloom" || this.mode === "hold"
        ? 1
        : this.mode === "grow"
          ? smoothstep(9.2, 10, this.growTime)
          : 0.4;
    const breath = Math.sin((this.envTime / 7.2) * Math.PI * 2) * breatheOn;
    this.u("uBreath").value = breath;
    const baseWarm = this.u("uWarmGain").value as number;
    const liveWarm = baseWarm + this.warmBoost + breath * 0.05 * breatheOn;
    this.u("uWarmGain").value = liveWarm;
    const pulse = this.mode === "grow" ? Math.exp(-((this.growTime - 7.55) ** 2) / 0.22) : 0;
    this.u("uCorePulse").value = pulse;
    this.u("uRush").value = pulse;
    this.u("uTime").value = this.envTime;
    this.u("uPresence").value = Math.max(bud, stem * 0.35);
    let conv = 0;
    const gt = this.mode === "grow" ? this.growTime : this.mode === "dissolve" ? 0 : 10;
    if (this.mode === "grow") {
      if (gt < 1.5) conv = gt / 1.5;
      else if (gt < 3.1) conv = 1 - (gt - 1.5) / 1.6;
    }
    this.u("uConverge").value = conv;
    const ang = this.envTime * 0.32;
    const warm = this.u("uWarmPos").value as THREE.Vector3;
    warm.set(Math.cos(ang) * 1.35 + this.pointerWorld.x * 0.15, 1.85, Math.sin(ang) * 1.35);
    (this.u("uCam").value as THREE.Vector3).copy(this.camera.position);

    const sx = 0.64 * 0.94;
    const sy = 0.64 * 0.89;
    const sz = 0.64 * 0.94;
    const sc = Math.max(bud, 0.0001);
    this.flower.scale.set(sx * sc, sy * sc, sz * sc);

    this.updateSpark(stem, bud);
    this.updateMotes(stem);
    this.updateCamera(dt);
    this.render();
    this.u("uWarmGain").value = baseWarm;
    let progress = 0;
    if (this.mode === "dissolve") progress = 1 - clamp(this.dissT / 1.2, 0, 1);
    else if (this.mode === "rebloom") progress = clamp(this.reT / 6.4, 0, 1);
    else if (this.mode === "hold") progress = this.bloom;
    else progress = clamp((this.mode === "grow" ? this.growTime : 10) / 10, 0, 1);
    this.onProgress(progress);
  }

  private spawnRipple() {
    this.ripples[this.rippleCursor % 4] = this.envTime;
    this.rippleCursor++;
    this.u("uRippleStart").value = this.ripples;
  }

  private updateSpark(stem: number, bud: number) {
    const s = this.spark;
    const mat = s.material as THREE.SpriteMaterial;
    if (this.mode === "dissolve") {
      s.visible = this.dissT > 0.85;
      s.position.set(0.02, WATER_Y + 0.06, 0.02);
      const k = clamp((this.dissT - 0.85) / 0.35, 0, 1);
      s.scale.setScalar(0.2 + k * 0.3);
      mat.opacity = k;
      return;
    }
    s.visible = true;
    if (stem <= 0.001 && bud <= 0) {
      const pulse = 0.85 + Math.sin(this.envTime * 5.2) * 0.12;
      s.position.set(0.02, WATER_Y + 0.055, 0.02);
      s.scale.setScalar(0.38 * pulse);
      mat.opacity = 0.95;
      return;
    }
    if (bud < 0.98 && stem < 0.999) {
      const u = clamp(stem, 0.001, 0.999);
      this.curve.getPointAt(u, s.position);
      s.scale.setScalar(0.22 + (1 - stem) * 0.12);
      mat.opacity = 0.9;
      return;
    }
    const budP = this.curve.getPointAt(0.999);
    s.position.copy(budP);
    s.position.y += 0.18;
    const fade = this.mode === "grow" ? 1 - smoothstep(5.3, 6.4, this.growTime) : 0.15;
    mat.opacity = fade;
    s.scale.setScalar(0.18 + Math.sin(this.envTime * 3) * 0.02);
    s.visible = fade > 0.02;
  }

  private updateMotes(stem: number) {
    const attr = this.motes.geometry.getAttribute("position") as THREE.BufferAttribute;
    const show = this.mode === "grow" && stem > 0.02 && stem < 0.995;
    this.motes.visible = show;
    this.u("uFade").value = show ? 0.75 : 0;
    if (!show) return;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < 160; i++) {
      const back = (i / 160) * 0.2;
      const u = clamp(stem - back, 0.001, 0.999);
      const c = this.curve.getPointAt(u);
      const fr = this.frames[Math.round(u * (this.frames.length - 1))];
      const ang = i * 0.72 + this.envTime * 2.4;
      const rad = 0.04 + back * 0.28;
      arr[i * 3] = c.x + (fr.normal.x * Math.cos(ang) + fr.binormal.x * Math.sin(ang)) * rad;
      arr[i * 3 + 1] = c.y + (fr.normal.y * Math.cos(ang) + fr.binormal.y * Math.sin(ang)) * rad;
      arr[i * 3 + 2] = c.z + (fr.normal.z * Math.cos(ang) + fr.binormal.z * Math.sin(ang)) * rad;
    }
    attr.needsUpdate = true;
  }

  private scriptPose(t: number) {
    const tt = clamp(t, 0, 10);
    const stem = stemGrowthAt(tt);
    const tip = this.curve.getPointAt(clamp(stem, 0.001, 0.999));
    const bud = this.curve.getPointAt(0.999).clone();
    bud.y += 0.12;
    const water = new THREE.Vector3(0.02, -2.32, 0.05);
    const hero = new THREE.Vector3(0.02, 0.62, 0.0);
    const intro = 1 - smoothstep(1.25, 1.75, tt);
    const stemW = smoothstep(1.25, 1.85, tt) * (1 - smoothstep(3.95, 4.5, tt));
    const budW = smoothstep(3.95, 4.6, tt) * (1 - smoothstep(8.45, 9.35, tt));
    const heroW = smoothstep(8.45, 9.4, tt);
    const wsum = intro + stemW + budW + heroW || 1;
    const mixV = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) =>
      new THREE.Vector3(
        (a.x * intro + b.x * stemW + c.x * budW + d.x * heroW) / wsum,
        (a.y * intro + b.y * stemW + c.y * budW + d.y * heroW) / wsum,
        (a.z * intro + b.z * stemW + c.z * budW + d.z * heroW) / wsum,
      );
    const target = mixV(water, tip, bud, hero);
    const dist = (5.5 * intro + 3.15 * stemW + 2.15 * budW + 2.95 * heroW) / wsum;
    const pitch = (0.62 * intro + 0.3 * stemW + 0.55 * budW + 0.36 * heroW) / wsum;
    const pathYaw = 0.06;
    const auto = smoothstep(0, 10, tt) * 0.349;
    return { target, dist, pitch, pathYaw, auto };
  }

  private updateCamera(dt: number) {
    const t = this.cameraScriptTime();
    const pose = this.scriptPose(t);
    if (this.dragging && this.moved > 8 && !this.userOwned) {
      this.autoHeld = pose.auto;
      this.userOwned = true;
    }
    const yaw = pose.pathYaw + (this.userOwned ? this.autoHeld : pose.auto) + this.userYaw;
    const w = this.renderer.domElement.clientWidth || window.innerWidth;
    const h = this.renderer.domElement.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);
    const portrait = aspect < 0.9;
    const dist = pose.dist * (portrait ? 0.92 : aspect > 1.7 ? 1.04 : 1) * clamp(this.zoom, 0.68, 2.6);
    const pitch = clamp(pose.pitch + (portrait ? 0.14 : 0) + this.userPitch, -0.2, 1.2);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    this.lookTarget.lerp(pose.target, 1 - Math.exp(-8 * Math.max(dt, 0.001)));
    this.camPos.set(
      this.lookTarget.x + Math.sin(yaw) * cp * dist,
      this.lookTarget.y + sp * dist,
      this.lookTarget.z + Math.cos(yaw) * cp * dist,
    );
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.lookTarget);
    const targetOX = this.panel && !this.mobile ? 169 : 0;
    const targetOY = Math.max(48, h * 0.055) + (this.panel && this.mobile ? h * 0.16 : 0);
    const k = 1 - Math.exp(-6 * Math.max(dt, 0.001));
    this.offX = lerp(this.offX, targetOX, k);
    this.offY = lerp(this.offY, targetOY, k);
    this.camera.setViewOffset(w, h, this.offX, this.offY, w, h);
  }

  private render() {
    if (!this.beauty || !this.plate) return;
    const renderer = this.renderer;
    renderer.setRenderTarget(this.beauty);
    renderer.clear();
    renderer.render(this.bg, this.camera);
    this.copyMat.uniforms.uTex.value = this.beauty.texture;
    renderer.setRenderTarget(this.plate);
    renderer.clear();
    this.quad.material = this.copyMat;
    renderer.render(this.quad, this.ortho);
    this.u("uPlate").value = this.plate.texture;
    renderer.setRenderTarget(this.beauty);
    renderer.render(this.petals, this.camera);

    this.brightMat.uniforms.uTex.value = this.beauty.texture;
    renderer.setRenderTarget(this.bloomA);
    renderer.clear();
    this.quad.material = this.brightMat;
    renderer.render(this.quad, this.ortho);
    const bw = this.bloomA.width;
    const bh = this.bloomA.height;
    this.blurMat.uniforms.uTex.value = this.bloomA.texture;
    (this.blurMat.uniforms.uDir.value as THREE.Vector2).set(1.4 / bw, 0);
    renderer.setRenderTarget(this.bloomB);
    renderer.clear();
    this.quad.material = this.blurMat;
    renderer.render(this.quad, this.ortho);
    this.blurMat.uniforms.uTex.value = this.bloomB.texture;
    (this.blurMat.uniforms.uDir.value as THREE.Vector2).set(0, 1.4 / bh);
    renderer.setRenderTarget(this.bloomA);
    renderer.clear();
    renderer.render(this.quad, this.ortho);

    this.blurMat.uniforms.uTex.value = this.bloomA.texture;
    (this.blurMat.uniforms.uDir.value as THREE.Vector2).set(2.2 / this.bloomC.width, 0);
    renderer.setRenderTarget(this.bloomC);
    renderer.clear();
    renderer.render(this.quad, this.ortho);
    this.blurMat.uniforms.uTex.value = this.bloomC.texture;
    (this.blurMat.uniforms.uDir.value as THREE.Vector2).set(0, 2.2 / this.bloomC.height);
    renderer.setRenderTarget(this.bloomB);
    renderer.clear();
    renderer.render(this.quad, this.ortho);

    this.compMat.uniforms.uScene.value = this.beauty.texture;
    this.compMat.uniforms.uBloomA.value = this.bloomA.texture;
    this.compMat.uniforms.uBloomB.value = this.bloomB.texture;
    renderer.setRenderTarget(null);
    renderer.clear();
    this.quad.material = this.compMat;
    renderer.render(this.quad, this.ortho);
  }

  private spawnAsh() {
    this.flower.updateWorldMatrix(true, true);
    const pos = this.ashGeo.getAttribute("position") as THREE.BufferAttribute;
    const nrm = this.ashGeo.getAttribute("aNormal") as THREE.BufferAttribute;
    const seed = this.ashGeo.getAttribute("aSeed") as THREE.BufferAttribute;
    const sign = this.ashGeo.getAttribute("aSign") as THREE.BufferAttribute;
    const pa = pos.array as Float32Array;
    const na = nrm.array as Float32Array;
    const sa = seed.array as Float32Array;
    const ga = sign.array as Float32Array;
    const tmp = new THREE.Vector3();
    const ntmp = new THREE.Vector3();
    let s = (Math.floor(this.envTime * 1000) ^ 0x9e3779b9) >>> 0;
    const rnd = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const canPetal = this.currentBud() > 0.12;
    const canStem = this.dissStem > 0.04;
    const canA = this.dissLeafA > 0.2;
    const canB = this.dissLeafB > 0.2;
    for (let i = 0; i < ASH; i++) {
      const r = rnd();
      tmp.set(0.02, WATER_Y, 0.02);
      ntmp.set(0, 1, 0);
      if (canPetal && r < 0.62) {
        const def = this.defs[Math.floor(rnd() * this.defs.length)];
        const u = rnd() * 2 - 1;
        const v = rnd();
        evalPetal(def, u, v, this.dissBloom, tmp);
        evalPetal(def, u + 0.03, v, this.dissBloom, ntmp);
        ntmp.sub(tmp).normalize();
        tmp.applyMatrix4(this.flower.matrixWorld);
        ntmp.transformDirection(this.flower.matrixWorld);
      } else if (canStem && r < 0.84) {
        const u = rnd() * this.dissStem;
        this.curve.getPointAt(clamp(u, 0.001, 0.999), tmp);
        const fr = this.frames[Math.round(u * (this.frames.length - 1))];
        const ang = rnd() * Math.PI * 2;
        ntmp.copy(fr.normal).multiplyScalar(Math.cos(ang)).addScaledVector(fr.binormal, Math.sin(ang));
        tmp.addScaledVector(ntmp, lerp(0.087, 0.058, u));
      } else if ((canA || canB) && r < 0.97) {
        const useA = canA && (!canB || rnd() < 0.5);
        const arc = useA ? 0.245 : 0.514;
        this.curve.getPointAt(arc, tmp);
        tmp.y += rnd() * 0.4;
        tmp.x += (rnd() - 0.5) * 0.35;
        ntmp.set(useA ? -1 : 1, 0.2, 0).normalize();
      }
      pa[i * 3] = tmp.x;
      pa[i * 3 + 1] = tmp.y;
      pa[i * 3 + 2] = tmp.z;
      na[i * 3] = ntmp.x;
      na[i * 3 + 1] = ntmp.y;
      na[i * 3 + 2] = ntmp.z;
      sa[i] = rnd();
      ga[i] = rnd() < 0.5 ? -1 : 1;
    }
    pos.needsUpdate = true;
    nrm.needsUpdate = true;
    seed.needsUpdate = true;
    sign.needsUpdate = true;
    this.ash.visible = true;
    this.u("uAge").value = 0;
  }

  resize = () => {
    const canvas = this.renderer.domElement;
    const w = Math.round(canvas.clientWidth || window.innerWidth);
    const h = Math.round(canvas.clientHeight || window.innerHeight);
    if (w < 2 || h < 2) return;
    const dpr = window.devicePixelRatio || 1;
    const phone = Math.min(w, h) < 760;
    const cap = Math.min(dpr, 2);
    let pr = cap;
    const budget = phone ? 1_700_000 : 3_600_000;
    if (w * h * pr * pr > budget) pr = Math.sqrt(budget / (w * h));
    pr = clamp(pr, phone ? 1.35 : 1, cap);
    const key = `${w}x${h}@${pr.toFixed(3)}`;
    if (key === this.sized && this.beauty) return;
    this.sized = key;
    this.pr = pr;
    this.u("uPr").value = this.pr;
    this.renderer.setPixelRatio(this.pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const bw = this.renderer.domElement.width;
    const bh = this.renderer.domElement.height;
    (this.u("uResolution").value as THREE.Vector2).set(bw, bh);
    const opt = (type: THREE.TextureDataType, depth: boolean): THREE.RenderTargetOptions => ({
      type,
      depthBuffer: depth,
      magFilter: THREE.LinearFilter,
      minFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });
    const make = (rw: number, rh: number, depth: boolean) => {
      let rt: THREE.WebGLRenderTarget;
      try {
        rt = new THREE.WebGLRenderTarget(Math.max(2, rw), Math.max(2, rh), opt(THREE.HalfFloatType, depth));
      } catch {
        rt = new THREE.WebGLRenderTarget(Math.max(2, rw), Math.max(2, rh), opt(THREE.UnsignedByteType, depth));
      }
      rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
      return rt;
    };
    this.beauty?.dispose();
    this.plate?.dispose();
    this.bloomA?.dispose();
    this.bloomB?.dispose();
    this.bloomC?.dispose();
    this.beauty = make(bw, bh, true);
    this.plate = make(bw, bh, false);
    this.bloomA = make(Math.floor(bw / 2), Math.floor(bh / 2), false);
    this.bloomB = make(Math.floor(bw / 2), Math.floor(bh / 2), false);
    this.bloomC = make(Math.floor(bw / 4), Math.floor(bh / 4), false);
  };

  private onDown = (e: PointerEvent) => {
    this.renderer.domElement.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 1) {
      this.dragging = true;
      this.moved = 0;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.yawVel = 0;
      this.pitchVel = 0;
    } else if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      this.pinchZoom = this.zoom;
      this.dragging = false;
    }
  };

  private onMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    this.pointerWorld.copy(ray.ray.at(4, new THREE.Vector3()));
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.pinchDist > 1) this.zoom = clamp(this.pinchZoom * (this.pinchDist / d), 0.68, 2.6);
      return;
    }
    if (!this.dragging) return;
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    this.moved += Math.hypot(dx, dy);
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    if (this.moved > 8) {
      this.userYaw -= dx * 0.005;
      this.userPitch = clamp(this.userPitch + dy * 0.0035, -0.9, 0.9);
      this.yawVel = -dx * 0.005 * 40;
      this.pitchVel = dy * 0.0035 * 40;
    }
  };

  private onUp = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.dragging = this.pointers.size === 1;
    if (this.pointers.size === 0) this.dragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    this.zoom = clamp(this.zoom * Math.exp(delta * 0.0011), 0.68, 2.6);
  };

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointerdown", this.onDown);
    canvas.removeEventListener("pointermove", this.onMove);
    canvas.removeEventListener("pointerup", this.onUp);
    canvas.removeEventListener("pointercancel", this.onUp);
    canvas.removeEventListener("wheel", this.onWheel);
    window.removeEventListener("resize", this.resize);
    this.ro?.disconnect();
    this.ro = null;
    this.audio.dispose();
    this.beauty?.dispose();
    this.plate?.dispose();
    this.bloomA?.dispose();
    this.bloomB?.dispose();
    this.bloomC?.dispose();
    this.renderer.dispose();
  }
}
