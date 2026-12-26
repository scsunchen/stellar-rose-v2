import { useEffect, useRef, useState } from "react";
import { clickKernel, mountRoseKernel } from "@/rose/mount-kernel";
import "@/rose/kernel-stage.css";
import {
  PRESETS,
  cloneLook,
  hexToHsv,
  hsvToHex,
  lerpLook,
  normHex,
  readSaved,
  writeSaved,
  type HSV,
  type Look,
} from "@/stellar/palette";
import type { StellarEngine } from "@/stellar/engine";

const CHANNELS = [
  { key: "petal", label: "花瓣主色" },
  { key: "transmit", label: "折射光色" },
  { key: "rim", label: "边缘光色" },
] as const;

type Channel = (typeof CHANNELS)[number]["key"];

type Tone = "galaxy" | "sea" | "origin";
const NEXT_TONE: Record<Tone, Tone> = { galaxy: "origin", origin: "sea", sea: "galaxy" };

export function StellarApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<StellarEngine | null>(null);
  const lookRef = useRef<Look>(cloneLook(PRESETS[0]));
  const ringRef = useRef<SVGCircleElement>(null);
  const rafRef = useRef(0);
  const pressRef = useRef<{ id: number; t: number; x: number; y: number; long: boolean; pointer: boolean } | null>(null);
  const timerRef = useRef(0);
  const [look, setLook] = useState<Look>(cloneLook(PRESETS[0]));
  const [panel, setPanel] = useState(false);
  const [picker, setPicker] = useState<Channel | null>(null);
  const [sound, setSound] = useState(false);
  const [fs, setFs] = useState(false);
  const [label, setLabel] = useState("重新生长");
  const [hint, setHint] = useState("拖动旋转 · 滚轮缩放 · 双击推近");
  const [mobile, setMobile] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [note, setNote] = useState("");
  const [tone, setTone] = useState<Tone>("galaxy");
  const [booted, setBooted] = useState(false);
  const [savedShot, setSavedShot] = useState(false);

  useEffect(() => {
    const saved = readSaved();
    const initial = saved ?? cloneLook(PRESETS[0]);
    lookRef.current = initial;
    setLook(initial);
    setSavedOk(Boolean(saved));
    const coarse =
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(hover: none)").matches ||
      navigator.maxTouchPoints > 0;
    setHint(coarse ? "拖动旋转 · 双击推近" : "拖动旋转 · 滚轮缩放 · 双击推近");
    const mq = window.matchMedia("(max-width: 760px)");
    const onMq = () => setMobile(mq.matches);
    onMq();
    mq.addEventListener("change", onMq);
    let dead = false;
    let savedTone: Tone = "galaxy";
    try {
      const raw = localStorage.getItem("stellar-rose-tone");
      if (raw === "origin" || raw === "sea" || raw === "galaxy") savedTone = raw;
    } catch {
      /* 忽略 */
    }
    try {
      const shared = new URLSearchParams(location.search).get("tone");
      if (shared === "origin" || shared === "sea" || shared === "galaxy") savedTone = shared;
    } catch {
      /* 忽略 */
    }
    setTone(savedTone);
    void mountRoseKernel().then(() => {
      applyTone(savedTone);
      window.setTimeout(() => applyTone(savedTone), 1600);
      window.setTimeout(() => setBooted(true), 900);
    });

    // 陀螺仪微视差：首次触摸时（iOS 需手势内）申请权限
    const win = window as unknown as {
      __roseTilt?: { x: number; y: number };
      DeviceOrientationEvent?: { requestPermission?: () => Promise<string> };
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      win.__roseTilt = { x: clamp((e.gamma ?? 0) / 40), y: clamp(-((e.beta ?? 45) - 45) / 40) };
    };
    let listening = false;
    const listen = () => {
      if (listening) return;
      listening = true;
      window.addEventListener("deviceorientation", onOrient);
    };
    const askTilt = () => {
      const api = win.DeviceOrientationEvent;
      if (api && typeof api.requestPermission === "function") {
        void api.requestPermission().then((state) => state === "granted" && listen()).catch(() => undefined);
      } else {
        listen();
      }
    };
    window.addEventListener("pointerdown", askTilt, { once: true });
    const onFs = () => setFs(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      dead = true;
      mq.removeEventListener("change", onMq);
      document.removeEventListener("fullscreenchange", onFs);
      cancelAnimationFrame(rafRef.current);
      window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setChrome(panel, mobile);
  }, [panel, mobile]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
      if (e.key === "Escape") {
        if (picker) {
          setPicker(null);
          return;
        }
        if (panel) setPanel(false);
        return;
      }
      if (e.code !== "Space" || typing) return;
      e.preventDefault();
      if (e.type === "keydown") {
        if (e.repeat || pressRef.current) return;
        armPress(-1, false, 0, 0);
      } else if (pressRef.current && !pressRef.current.pointer) {
        releasePress();
      }
    };
    const onBlur = () => cancelPress();
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
    };
  }, [panel, picker]);

  const TONES: Record<Tone, { name: string; pal: number[]; sky: number[]; levels: Record<string, number> }> = {
    galaxy: {
      name: "银河秘境",
      pal: [0.55, 1.2, 0.98, 0.34],
      sky: [1.5, 1.35, 1.4, 1.0],
      levels: { mistLevel: 0.22, floorLevel: 0.06, galaxyLevel: 0.55, glowLevel: 0.28 },
    },
    sea: {
      name: "海报深海",
      pal: [0.9, 1.65, 0.9, 0.3],
      sky: [0, 0, 0, 0],
      levels: { mistLevel: 0.24, floorLevel: 0.22, galaxyLevel: 0.55, glowLevel: 0.32 },
    },
    origin: { name: "星河原色", pal: [0, 0, 0, 0], sky: [0, 0, 0, 0], levels: { mistLevel: 1, floorLevel: 1, galaxyLevel: 1, glowLevel: 1 } },
  };

  function applyTone(name: Tone) {
    setTone(name);
    try {
      localStorage.setItem("stellar-rose-tone", name);
    } catch {
      /* 隐私模式下忽略 */
    }
    const win = window as unknown as {
      __roseSetPalette?: (v: number[]) => void;
      __roseSetSky?: (v: number[]) => void;
      __roseDebug?: { uniforms: Record<string, { value: number }> };
    };
    const conf = TONES[name];
    try {
      const url = new URL(location.href);
      if (name === "galaxy") url.searchParams.delete("tone");
      else url.searchParams.set("tone", name);
      history.replaceState(null, "", url.toString());
    } catch {
      /* 忽略 */
    }
    win.__roseSetPalette?.([...conf.pal]);
    win.__roseSetSky?.([...conf.sky]);
    const uniforms = win.__roseDebug?.uniforms;
    if (uniforms) for (const [k, v] of Object.entries(conf.levels)) if (uniforms[k]) uniforms[k].value = v;
  }

  function pushLook(next: Look) {
    lookRef.current = next;
    setLook(next);
    engineRef.current?.setLook(next);
  }

  function stopTween() {
    cancelAnimationFrame(rafRef.current);
  }

  function tweenTo(target: Look) {
    stopTween();
    const from = cloneLook(lookRef.current);
    const t0 = performance.now();
    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / 1200);
      const k = u * u * (3 - 2 * u);
      const next = lerpLook(from, target, k);
      if (u >= 1) {
        next.id = target.id;
        next.name = target.name;
        next.swatch = target.swatch;
      }
      pushLook(next);
      if (u < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }

  function edit(partial: Partial<Look>) {
    stopTween();
    pushLook({ ...lookRef.current, ...partial, id: null, name: "自定义" });
  }

  function armPress(id: number, pointer: boolean, x: number, y: number) {
    window.clearTimeout(timerRef.current);
    pressRef.current = { id, t: performance.now(), x, y, long: false, pointer };
    timerRef.current = window.setTimeout(() => {
      if (!pressRef.current) return;
      pressRef.current.long = true;
      setLabel("松开绽放");
      engineRef.current?.beginHold();
    }, 500);
  }

  function releasePress() {
    const press = pressRef.current;
    pressRef.current = null;
    window.clearTimeout(timerRef.current);
    setLabel("重新生长");
    if (!press) return;
    if (press.long || performance.now() - press.t >= 500) engineRef.current?.endHold();
    else engineRef.current?.regrow();
  }

  function cancelPress() {
    const press = pressRef.current;
    if (!press) return;
    pressRef.current = null;
    window.clearTimeout(timerRef.current);
    setLabel("重新生长");
    if (press.long) engineRef.current?.cancelHold();
  }

  function saveWallpaper() {
    const shot = (window as unknown as { __roseShot?: (t?: string) => string | null }).__roseShot?.("image/png");
    if (!shot) return;
    const a = document.createElement("a");
    a.href = shot;
    a.download = `星河玫瑰-${tone}-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setSavedShot(true);
    window.setTimeout(() => setSavedShot(false), 1800);
  }

  return (
    <main className={panel ? "stage panel-open" : "stage"} onPointerDown={() => navigator.vibrate?.(6)}>
      <div className="hud">
        <header className="brand">
          <h1>星河玫瑰</h1>
          <p>STELLAR ROSE</p>
        </header>
        <div className="tools">
          <button
            className="icon-btn"
            aria-label={`配色：${TONES[tone].name}，点按切换`}
            aria-pressed={tone !== "origin"}
            title={`配色：${TONES[tone].name}`}
            onClick={() => applyTone(NEXT_TONE[tone])}
          >
            <ToneIcon />
          </button>
          <button className="icon-btn" aria-label="调色" aria-pressed={panel} onClick={() => clickKernel("palette")}>
            <PaletteIcon />
          </button>
          <button
            className="icon-btn"
            aria-label={sound ? "关闭声音" : "打开声音"}
            aria-pressed={sound}
            onClick={() => {
              const audio = (window as unknown as { __roseAudio?: { enabled: boolean; t: (on: boolean) => void } }).__roseAudio;
              if (audio?.t) audio.t(!audio.enabled);
              else clickKernel("audio");
              setSound(Boolean((window as unknown as { __roseAudio?: { enabled: boolean } }).__roseAudio?.enabled));
            }}
          >
            {sound ? <VolumeIcon /> : <MuteIcon />}
          </button>
          <button className="icon-btn" aria-label="保存壁纸" onClick={saveWallpaper}>
            {savedShot ? <CheckIcon /> : <DownloadIcon />}
          </button>
          <button className="icon-btn" aria-label={fs ? "退出全屏" : "全屏"} onClick={() => void toggleFullscreen()}>
            <FullIcon />
          </button>
        </div>
        <p className="hint">{hint}</p>
      </div>
      <div className={booted ? "boot done" : "boot"} aria-hidden={booted}>
        <div className="boot-inner">
          <span className="boot-mark">星河玫瑰</span>
          <span className="boot-bar" />
        </div>
      </div>
      <aside className={panel ? "panel open" : "panel"} aria-hidden={!panel}>
        <h2>光影调色</h2>
        <p className="en">LIGHT & COLOR</p>
        <div className="gems" role="listbox" aria-label="预设">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              className={look.id === preset.id ? "gem on" : "gem"}
              style={{ background: preset.swatch }}
              role="option"
              aria-selected={look.id === preset.id}
              aria-label={preset.name}
              onClick={() => tweenTo(cloneLook(preset))}
            />
          ))}
        </div>
        <p className="preset-name">{look.name}</p>
        {CHANNELS.map((ch) => (
          <div key={ch.key}>
            <button className="swatch-row" type="button" onClick={() => setPicker((cur) => (cur === ch.key ? null : ch.key))}>
              <span>{ch.label}</span>
              <i style={{ background: look[ch.key] }} />
            </button>
            {picker === ch.key ? (
              <ColorPad
                hex={look[ch.key]}
                onChange={(hex) => edit({ [ch.key]: hex })}
              />
            ) : null}
          </div>
        ))}
        <Slider label="边缘光强度" value={look.rimAmt} onChange={(v) => edit({ rimAmt: v })} />
        <Slider label="玻璃通透度" value={look.glass} onChange={(v) => edit({ glass: v })} />
        <Slider label="银河亮度" value={look.galaxy} onChange={(v) => edit({ galaxy: v })} />
        <Slider label="辉光强度" value={look.glow} onChange={(v) => edit({ glow: v })} />
        <Slider label="环境曝光" value={look.exposure} onChange={(v) => edit({ exposure: v })} />
        <p className="env-title">环境设置</p>
        <Slider label="花间薄雾" value={look.mist} onChange={(v) => edit({ mist: v })} />
        <Slider label="水面涟漪" value={look.ripple} onChange={(v) => edit({ ripple: v })} />
        <div className="actions">
          <button
            type="button"
            onClick={() => {
              const ok = writeSaved(lookRef.current);
              setSavedOk(ok);
              setNote(ok ? "已保存到这台设备" : "无法写入存储，调色仍可继续");
            }}
          >
            保存配色
          </button>
          <button
            type="button"
            disabled={!savedOk}
            onClick={() => {
              const saved = readSaved();
              if (saved) tweenTo(saved);
            }}
          >
            我的配色
          </button>
          <button type="button" onClick={() => tweenTo(cloneLook(PRESETS[0]))}>
            恢复默认
          </button>
        </div>
        {note ? <p className="note">{note}</p> : null}
      </aside>
    </main>
  );
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="slider">
      <span>{label}</span>
      <span>{Math.round(value * 100)}%</span>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
      />
    </label>
  );
}

function ColorPad({ hex, onChange }: { hex: string; onChange: (hex: string) => void }) {
  const hsv = hexToHsv(hex);
  const pad = useRef<HTMLDivElement>(null);
  const hue = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(hex);

  useEffect(() => setDraft(hex), [hex]);

  function apply(next: HSV) {
    const value = hsvToHex(next);
    setDraft(value);
    onChange(value);
  }

  function pickSV(clientX: number, clientY: number) {
    const rect = pad.current?.getBoundingClientRect();
    if (!rect) return;
    const s = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const v = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
    apply({ ...hsv, s, v });
  }

  function pickHue(clientX: number) {
    const rect = hue.current?.getBoundingClientRect();
    if (!rect) return;
    const h = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * 360;
    apply({ ...hsv, h });
  }

  return (
    <div className="picker">
      <div
        className="sv"
        ref={pad}
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hsvToHex({ h: hsv.h, s: 1, v: 1 })})` }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pickSV(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) pickSV(e.clientX, e.clientY);
        }}
      >
        <span style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }} />
      </div>
      <div
        className="hue"
        ref={hue}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pickHue(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) pickHue(e.clientX);
        }}
      >
        <span style={{ left: `${(hsv.h / 360) * 100}%`, top: "50%" }} />
      </div>
      <input
        className="hex"
        value={draft}
        spellCheck={false}
        aria-label="十六进制颜色"
        onChange={(e) => {
          const raw = e.target.value;
          setDraft(raw);
          const next = normHex(raw);
          if (next) onChange(next);
        }}
      />
    </div>
  );
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    /* fullscreen can be denied */
  }
}

function PaletteIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 4a8 8 0 1 0 0 16h1.2a1.8 1.8 0 0 0 0-3.6h-.7a1.5 1.5 0 0 1 0-3h.2A6.4 6.4 0 0 0 12 4z" />
      <circle cx="8" cy="10" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="10.2" cy="7.6" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="13.6" cy="7.8" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ToneIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="7.2" />
      <path d="M12 4.8a7.2 7.2 0 0 1 0 14.4z" fill="currentColor" stroke="none" opacity="0.55" />
    </svg>
  );
}

function VolumeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 10h3l4-3v10l-4-3H5z" />
      <path d="M16 9.5a3.5 3.5 0 0 1 0 5" />
      <path d="M18 7a6.5 6.5 0 0 1 0 10" />
    </svg>
  );
}

function MuteIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 10h3l4-3v10l-4-3H5z" />
      <path d="M16 10l4 4M20 10l-4 4" />
    </svg>
  );
}

function FullIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 4H4v4M16 4h4v4M4 16v4h4M20 16v4h-4" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 4v10" />
      <path d="M8.4 10.6L12 14.2l3.6-3.6" />
      <path d="M5 17.4h14" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5.6 12.6l4.2 4.2 8.6-9" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.2-5.5" />
      <path d="M20 4v5h-5" />
    </svg>
  );
}
