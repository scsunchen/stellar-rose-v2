const HOST_ID = "rose-host";

/** 与原站同一套冰蓝玻璃，不改花瓣着色，只保证打开就是那支玫瑰。 */
const POSTER_LOOK = {
  grade: 0,
  petalTint: "#285BDA",
  refractionTint: "#57CEFF",
  edgeTint: "#FFD296",
  goldStrength: 65,
  clarity: 80,
  galaxyLevel: 45,
  glowLevel: 35,
  exposureLevel: 40,
  mistLevel: 50,
  floorLevel: 50,
}

let booted = false;
let loading: Promise<void> | null = null;

function stageHtml() {
  const icon = `${import.meta.env.BASE_URL}kernel/rose-icon.svg`;
  return `<main class="flower editor opened">
    <canvas id="sky" aria-label="星河玫瑰"></canvas>
    <button id="palette" type="button" hidden>调色</button>
    <button id="audio" type="button" hidden></button>
    <button id="screen" type="button" hidden></button>
    <aside id="atelier" hidden>
      <div class="atelier-top">
        <h2 id="atelier-title">光影调色<small>LIGHT & COLOR</small></h2>
        <button id="atelier-close" type="button" aria-label="关闭调色台" title="关闭调色台">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19 19 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
        </button>
      </div>
      <div class="atelier-scroll">
        <div class="looks-head">
          <strong id="look-name">星河冰蓝</strong>
          <button id="restore-look" type="button" hidden>我的配色</button>
        </div>
        <div id="looks"></div>
        <div id="tones"></div>
        <div id="levels"></div>
        <details id="environment">
          <summary>环境设置<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></summary>
          <div id="extra-levels"></div>
        </details>
      </div>
      <div class="atelier-actions">
        <button id="defaults" type="button">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8a8 8 0 1 1-.5 7M5 3v5h5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          恢复默认
        </button>
        <button id="save-look" type="button">保存配色</button>
        <span id="look-message" role="status"></span>
      </div>
    </aside>
    <button id="reset" type="button">重置视角</button>
    <button id="bloom" type="button" data-mode="idle" aria-label="重新生长">
      <span class="jewel"><img src="${icon}" alt="" draggable="false" /></span>
      <span class="bloom-label">重新生长</span>
    </button>
  </main>`;
}

function startEngine() {
  if ((window as unknown as { __roseBooted?: boolean }).__roseBooted) return;
  const units = (window as unknown as { __mcUnits?: Record<string, () => void> }).__mcUnits;
  if (!units?.["rose-stage"] || !document.getElementById("sky")) return;
  if (!booted) {
    units["rose-stage"]();
    booted = true;
  }
  const boot = (window as unknown as { $36?: (cfg: { viewer: boolean; look: typeof POSTER_LOOK }) => void }).$36;
  // 分享链接优先；没有 ?look= 时交给内核读本地保存的配色，最后才回落默认
  let sharedLook: typeof POSTER_LOOK | undefined;
  const sharedRaw = new URLSearchParams(location.search).get("look");
  if (sharedRaw) {
    try {
      const b64 = sharedRaw.replace(/-/g, "+").replace(/_/g, "/");
      sharedLook = JSON.parse(decodeURIComponent(atob(b64))) as typeof POSTER_LOOK;
    } catch {
      sharedLook = undefined;
    }
  }
  boot?.({ viewer: false, look: (sharedLook ?? undefined) as typeof POSTER_LOOK });
  (window as unknown as { __roseBooted?: boolean }).__roseBooted = true;
}

export function mountRoseKernel() {
  if ((window as unknown as { __roseBooted?: boolean }).__roseBooted) return Promise.resolve();
  if (!document.getElementById(HOST_ID)) {
    const host = document.createElement("div");
    host.id = HOST_ID;
    host.innerHTML = stageHtml();
    document.body.appendChild(host);
  }
  if (booted) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${import.meta.env.BASE_URL}kernel/rose-stage.rebuilt.js`;
    script.async = false;
    script.onload = () => {
      startEngine();
      resolve();
    };
    script.onerror = () => reject(new Error("rose kernel failed"));
    document.head.appendChild(script);
  });
  return loading;
}

export function clickKernel(id: string) {
  document.getElementById(id)?.click();
}
