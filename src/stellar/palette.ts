export type Look = {
  id: string | null;
  name: string;
  petal: string;
  transmit: string;
  rim: string;
  grade: number;
  skyDark: number;
  warmGain: number;
  rimAmt: number;
  glass: number;
  galaxy: number;
  glow: number;
  exposure: number;
  mist: number;
  ripple: number;
  nacht: number; // 深海调色强度（去洋红 / 压黑 / 暖高光）
  band: number;  // 银河带强度
  amb: number;   // 氛围压黑（0=通透 1=深空）
  cool: number;  // 冷偏（0=暖 1=纯冷蓝）
  swatch: string;
};

const base = {
  nacht: 0,
  band: 0,
  amb: 0.1,
  cool: 0.16,
  rimAmt: 0.65,
  glass: 0.8,
  galaxy: 0.45,
  glow: 0.35,
  exposure: 0.4,
  mist: 0.5,
  ripple: 0.5,
};

export const PRESETS: Look[] = [
  {
    id: "ice",
    name: "星河冰蓝",
    petal: "#285BDA",
    transmit: "#57CEFF",
    rim: "#FFD296",
    grade: 0,
    skyDark: 0,
    warmGain: 1.15,
    ...base,
    amb: 0.08,
    cool: 0.18,
    exposure: 0.46,
    glow: 0.44,
    galaxy: 0.5,
    swatch: "radial-gradient(circle at 32% 30%, #e7f8ff 0%, #57ceff 28%, #285bda 62%, #16357a 100%)",
  },
  {
    id: "bluegold",
    name: "星河蓝金",
    petal: "#285BDA",
    transmit: "#57CEFF",
    rim: "#FFD296",
    grade: 0.7,
    skyDark: 1,
    warmGain: 1.75,
    ...base,
    nacht: 0.34,
    band: 0.16,
    glass: 0.74,
    mist: 0.42,
    ripple: 0.46,
    amb: 0.16,
    cool: 0.2,
    exposure: 0.42,
    glow: 0.42,
    galaxy: 0.45,
    swatch:
      "radial-gradient(circle at 32% 28%, #f0d7a4 0%, #24508a 26%, #0c1c38 58%, #070b14 100%)",
  },
  {
    id: "amethyst",
    name: "紫晶幻梦",
    petal: "#853EE2",
    transmit: "#DE9FFF",
    rim: "#FFB9A9",
    grade: 0.5,
    skyDark: 0.48,
    warmGain: 1.22,
    ...base,
    nacht: 0.2,
    rimAmt: 0.55,
    amb: 0.08,
    cool: 0.08,
    exposure: 0.45,
    glow: 0.48,
    galaxy: 0.55,
    swatch: "radial-gradient(circle at 32% 30%, #f6e4ff, #de9fff 30%, #853ee2 68%, #3a1468)",
  },
  {
    id: "jade",
    name: "翡翠秘境",
    petal: "#0EAD78",
    transmit: "#62F7DD",
    rim: "#FFE3A1",
    grade: 0.6,
    skyDark: 0.42,
    warmGain: 1.2,
    ...base,
    nacht: 0.24,
    rimAmt: 0.58,
    amb: 0.08,
    cool: 0.04,
    exposure: 0.47,
    glow: 0.46,
    galaxy: 0.5,
    swatch: "radial-gradient(circle at 32% 30%, #e7fff6, #62f7dd 30%, #0ead78 66%, #064e38)",
  },
  {
    id: "crimson",
    name: "绯红之心",
    petal: "#CF123D",
    transmit: "#FF667B",
    rim: "#FFBD79",
    grade: 0.7,
    skyDark: 0.55,
    warmGain: 1.28,
    ...base,
    nacht: 0.3,
    rimAmt: 0.55,
    amb: 0.12,
    cool: 0.06,
    exposure: 0.43,
    glow: 0.42,
    galaxy: 0.45,
    swatch: "radial-gradient(circle at 32% 30%, #ffe0e4, #ff667b 32%, #cf123d 68%, #4a0616)",
  },
  {
    id: "rose",
    name: "粉晶蔷薇",
    petal: "#F36FA6",
    transmit: "#FFBDDC",
    rim: "#FFE2CC",
    grade: 0.6,
    skyDark: 0.32,
    warmGain: 1.18,
    ...base,
    nacht: 0.16,
    rimAmt: 0.53,
    amb: 0.05,
    cool: 0.05,
    exposure: 0.47,
    glow: 0.42,
    galaxy: 0.48,
    swatch: "radial-gradient(circle at 32% 30%, #fff0f6, #ffbddc 34%, #f36fa6 70%, #7a3154)",
  },
  {
    id: "moon",
    name: "月光流银",
    petal: "#ABC9E7",
    transmit: "#E4F8FF",
    rim: "#BDDFFF",
    grade: 0.5,
    skyDark: 0.28,
    warmGain: 1.05,
    ...base,
    nacht: 0.3,
    band: 0.1,
    amb: 0.1,
    cool: 0.3,
    exposure: 0.5,
    glow: 0.48,
    galaxy: 0.6,
    swatch: "radial-gradient(circle at 32% 30%, #ffffff, #e4f8ff 36%, #abc9e7 70%, #4d6278)",
  },
  {
    id: "amber",
    name: "琥珀星辰",
    petal: "#EB8719",
    transmit: "#FFD985",
    rim: "#FFF1D3",
    grade: 0.75,
    skyDark: 0.5,
    warmGain: 1.32,
    ...base,
    nacht: 0.28,
    rimAmt: 0.58,
    mist: 0.4,
    amb: 0.05,
    cool: 0.0,
    exposure: 0.58,
    glow: 0.48,
    galaxy: 0.6,
    swatch: "radial-gradient(circle at 32% 30%, #fff6e4, #ffd985 32%, #eb8719 68%, #5a3208)",
  },
  {
    id: "deep",
    name: "深空银河",
    petal: "#1F4BC4",
    transmit: "#BDE6FF",
    rim: "#FFD9A0",
    grade: 0.2,
    skyDark: 0.55,
    warmGain: 1.35,
    ...base,
    nacht: 0.55,
    band: 0.42,
    rimAmt: 0.7,
    glass: 0.84,
    mist: 0.26,
    ripple: 0.4,
    amb: 0.42,
    cool: 0.44,
    exposure: 0.36,
    glow: 0.3,
    galaxy: 0.42,
    swatch: "radial-gradient(circle at 32% 30%, #fff4dc 0%, #9ed4ff 26%, #1f4bc4 62%, #05070f 100%)",
  },
];

export const STORAGE_KEY = "stellar-rose-look-v1";

const HEX = /^#?[0-9a-fA-F]{6}$/;

export function normHex(value: string) {
  const v = value.trim();
  if (!HEX.test(v)) return null;
  return ("#" + v.replace("#", "")).toUpperCase();
}

function num(v: unknown, fallback: number) {
  return typeof v === "number" && Number.isFinite(v) ? clamp01ish(v) : fallback;
}

function clamp01ish(v: number) {
  return Math.min(1, Math.max(0, v));
}

export function cloneLook(look: Look): Look {
  return { ...look };
}

export function lerpLook(a: Look, b: Look, t: number): Look {
  return {
    id: t > 0.999 ? b.id : a.id,
    name: t > 0.5 ? b.name : a.name,
    petal: lerpHex(a.petal, b.petal, t),
    transmit: lerpHex(a.transmit, b.transmit, t),
    rim: lerpHex(a.rim, b.rim, t),
    grade: a.grade + (b.grade - a.grade) * t,
    skyDark: a.skyDark + (b.skyDark - a.skyDark) * t,
    warmGain: a.warmGain + (b.warmGain - a.warmGain) * t,
    rimAmt: a.rimAmt + (b.rimAmt - a.rimAmt) * t,
    glass: a.glass + (b.glass - a.glass) * t,
    galaxy: a.galaxy + (b.galaxy - a.galaxy) * t,
    glow: a.glow + (b.glow - a.glow) * t,
    exposure: a.exposure + (b.exposure - a.exposure) * t,
    mist: a.mist + (b.mist - a.mist) * t,
    ripple: a.ripple + (b.ripple - a.ripple) * t,
    nacht: a.nacht + (b.nacht - a.nacht) * t,
    band: a.band + (b.band - a.band) * t,
    amb: a.amb + (b.amb - a.amb) * t,
    cool: a.cool + (b.cool - a.cool) * t,
    swatch: t > 0.5 ? b.swatch : a.swatch,
  };
}

function lerpHex(a: string, b: string, t: number) {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * t);
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * t);
  const bl = Math.round(pa[2] + (pb[2] - pa[2]) * t);
  return rgbToHex(r, g, bl);
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHex(r: number, g: number, b: number) {
  const h = (n: number) => n.toString(16).padStart(2, "0");
  return ("#" + h(r) + h(g) + h(b)).toUpperCase();
}

export type HSV = { h: number; s: number; v: number };

export function hexToHsv(hex: string): HSV {
  const [r, g, b] = hexToRgb(hex).map((n) => n / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

export function hsvToHex(hsv: HSV) {
  const h = ((hsv.h % 360) + 360) % 360;
  const s = clamp01ish(hsv.s);
  const v = clamp01ish(hsv.v);
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (h < 60) [rp, gp, bp] = [c, x, 0];
  else if (h < 120) [rp, gp, bp] = [x, c, 0];
  else if (h < 180) [rp, gp, bp] = [0, c, x];
  else if (h < 240) [rp, gp, bp] = [0, x, c];
  else if (h < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return rgbToHex(Math.round((rp + m) * 255), Math.round((gp + m) * 255), Math.round((bp + m) * 255));
}

export function readSaved(): Look | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<Look>;
    const petal = typeof data.petal === "string" ? normHex(data.petal) : null;
    const transmit = typeof data.transmit === "string" ? normHex(data.transmit) : null;
    const rim = typeof data.rim === "string" ? normHex(data.rim) : null;
    if (!petal || !transmit || !rim) return null;
    const preset = PRESETS.find((p) => p.id === data.id) ?? null;
    return {
      id: preset ? preset.id : null,
      name: preset ? preset.name : "我的配色",
      petal,
      transmit,
      rim,
      grade: num(data.grade, preset?.grade ?? 1),
      skyDark: num(data.skyDark, preset?.skyDark ?? 0.4),
      warmGain:
        typeof data.warmGain === "number" && data.warmGain > 0.4 && data.warmGain < 3
          ? data.warmGain
          : (preset?.warmGain ?? 1.2),
      rimAmt: num(data.rimAmt, 0.65),
      glass: num(data.glass, 0.8),
      galaxy: num(data.galaxy, 0.45),
      glow: num(data.glow, 0.35),
      exposure: num(data.exposure, 0.4),
      mist: num(data.mist, preset?.mist ?? 0.5),
      ripple: num(data.ripple, preset?.ripple ?? 0.5),
      nacht: num(data.nacht, 0),
      band: num(data.band, 0),
      amb: num(data.amb, preset?.amb ?? 0.1),
      cool: num(data.cool, preset?.cool ?? 0.16),
      swatch: preset?.swatch ?? `linear-gradient(135deg, ${petal}, ${transmit})`,
    };
  } catch {
    return null;
  }
}

export function writeSaved(look: Look) {
  try {
    const payload = { ...look, swatch: undefined };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}
