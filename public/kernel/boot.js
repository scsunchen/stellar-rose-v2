/* 页面一解析就摆好画布并启动内核，不等 React。 */
(function () {
  var base = window.__ROSE_ASSET_BASE__ || "";
  var look = {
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
  };
  if (!document.getElementById("rose-host")) {
    var host = document.createElement("div");
    host.id = "rose-host";
    host.innerHTML =
      '<main class="flower editor opened">' +
      '<canvas id="sky" aria-label="星河玫瑰"></canvas>' +
      '<button id="palette" type="button" hidden>调色</button>' +
      '<button id="audio" type="button" hidden></button>' +
      '<button id="screen" type="button" hidden></button>' +
      '<aside id="atelier" hidden>' +
      '<div class="atelier-top"><h2 id="atelier-title">光影调色<small>LIGHT & COLOR</small></h2>' +
      '<button id="atelier-close" type="button" aria-label="关闭调色台">×</button></div>' +
      '<div class="atelier-scroll"><div class="looks-head"><strong id="look-name">星河冰蓝</strong>' +
      '<button id="restore-look" type="button" hidden>我的配色</button></div>' +
      '<div id="looks"></div><div id="tones"></div><div id="levels"></div>' +
      '<details id="environment"><summary>环境设置</summary><div id="extra-levels"></div></details></div>' +
      '<div class="atelier-actions"><button id="defaults" type="button">恢复默认</button>' +
      '<button id="save-look" type="button">保存配色</button><span id="look-message" role="status"></span></div>' +
      "</aside>" +
      '<button id="reset" type="button">重置视角</button>' +
      '<button id="bloom" type="button" data-mode="idle" aria-label="重新生长">' +
      '<span class="jewel"><img src="' +
      base +
      'kernel/rose-icon.svg" alt="" draggable="false" /></span>' +
      '<span class="bloom-label">重新生长</span></button></main>';
    document.body.appendChild(host);
  }
  var units = window.__mcUnits;
  if (!units || !units["rose-stage"] || window.__roseBooted) return;
  units["rose-stage"]();
  window.__roseBooted = true;
  if (window.$36) window.$36({ viewer: false, look: look });
})();
