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
    void mountRoseKernel().then(() => {
      applyLook(initial);
      window.setTimeout(() => applyLook(initial), 1600);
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

  /** 把调色结果直接写进内核 uniform：调色卡、滑杆都走这里 */
  function applyLook(next: Look) {
    const win = window as unknown as {
      __roseSetPalette?: (v: number[]) => void;
      __roseSetSky?: (v: number[]) => void;
      __roseDebug?: { uniforms: Record<string, { value: unknown }> };
    };
    const u = win.__roseDebug?.uniforms;
    const rgb = (hex: string) => {
      const h = normHex(hex) ?? "#FFFFFF";
      return [
        parseInt(h.slice(1, 3), 16) / 255,
        parseInt(h.slice(3, 5), 16) / 255,
        parseInt(h.slice(5, 7), 16) / 255,
      ];
    };
    // 三路颜色在内核里是"相对基准色"的位移量，位移过大会让雾、星云、水面整体偏色，
    // 所以只取目标色与基准色之间的一小段，既看得出色相，又不炸
    const BASE: Record<string, [number, number, number]> = {
      petalTint: [0.157, 0.357, 0.855],
      refractionTint: [0.341, 0.808, 1],
      edgeTint: [1, 0.824, 0.588],
    };
    const setColor = (key: string, hex: string) => {
      // 内核里这三路颜色是 Vector3（不是 Color），只认 set()
      const target = u?.[key]?.value as
        | { setRGB?: (r: number, g: number, b: number) => void; set?: (r: number, g: number, b: number) => void }
        | undefined;
      const [r, g, b] = rgb(hex);
      const base = BASE[key] ?? [r, g, b];
      const w = 0.34;
      const out: [number, number, number] = [
        base[0] + (r - base[0]) * w,
        base[1] + (g - base[1]) * w,
        base[2] + (b - base[2]) * w,
      ];
      if (typeof target?.setRGB === "function") target.setRGB(...out);
      else target?.set?.(...out);
    };
    const setNum = (key: string, v: number) => {
      const target = u?.[key];
      if (target) target.value = v;
    };
    // 内核等级通道吃的是映射后的真实量（0–2 量级），不是 0–100 的 UI 刻度：
    // 这里把 0–1 的观感值换算成安全区间，避免过曝
    setColor("petalTint", next.petal);
    setColor("refractionTint", next.transmit);
    setColor("edgeTint", next.rim);
    setNum("grade", next.grade);
    setNum("goldStrength", next.rimAmt * 1.45);
    setNum("clarity", next.glass * 1.02);
    setNum("galaxyLevel", next.galaxy * 1.25);
    setNum("glowLevel", next.glow * 1.2);
    setNum("exposureLevel", 0.38 + next.exposure * 0.52);
    setNum("mistLevel", next.mist * 1.2);
    setNum("floorLevel", next.ripple * 1.2);
    // 深海调色层与银河带：都由调色卡带出，不再单独占按钮
    const n = next.nacht;
    const band = next.band;
    // 冷偏 + 去洋红打底：所有卡片都把底光里的紫收向深空蓝，避免"紫雾感"
    const cool = Math.min(0.62, next.cool + n * 0.12);
    const soot = Math.min(0.7, next.amb + n * 0.12);
    const sat = 1 + next.amb * 0.12;
    const gold = 0.06 + Math.max(0, next.warmGain - 1) * 0.3;
    win.__roseSetPalette?.([cool, soot, sat, gold]);
    win.__roseSetSky?.([band * 0.95, 1.1 + band * 0.5, band * 1.15, band * 0.5]);
  }

  function pushLook(next: Look) {
    lookRef.current = next;
    setLook(next);
    applyLook(next);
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
    a.download = `星河玫瑰-${lookRef.current.name}-${Date.now()}.png`;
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
          <button className="icon-btn" aria-label="调色" aria-pressed={panel} onClick={() => setPanel((v) => !v)}>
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
              role="option"
              aria-selected={look.id === preset.id}
              aria-label={preset.name}
              onClick={() => tweenTo(cloneLook(preset))}
            >
              <i style={{ background: preset.swatch }} />
              <span>{preset.name}</span>
            </button>
          ))}
        </div>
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
