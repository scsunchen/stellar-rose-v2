/**
 * 帧循环、截图与场景句柄
 *
 * 来源：vendor/rose-stage.js 的共享闭包；保留压缩符号以便回溯。
 * 本文件由 scripts/build-kernel.mjs 按顺序拼回同一闭包，不是独立 ESM。
 */
var d0 = class {
  constructor(e) {
    ;(An(this, "enabled", !1),
      An(this, "covered", !1),
      An(this, "position", null),
      (this.ctx = null),
      (this.bus = null),
      (this.buffer = null),
      (this.loading = null),
      (this.voice = null),
      (this.pad = null),
      (this.level = 0),
      (this.loopEnd = 0),
      (this.button = e),
      (e.onclick = () => this.t(!this.enabled)),
      document.addEventListener("visibilitychange", () => {
        document.hidden ? this.stop() : this.enabled && this.ctx && this.ctx.resume().catch(() => {})
      }),
      window.addEventListener("pagehide", () => this.stop()))
  }
  t(e) {
    if (
      ((this.enabled = e),
      this.button.setAttribute("aria-pressed", String(e)),
      (this.button.title = e ? "关闭声音" : "开启声音"),
      this.button.setAttribute("aria-label", this.button.title),
      !e)
    ) {
      ;(this.stop(), this.stopPad(), (this.position = null))
      return
    }
    try {
      let t = this.ctx ?? (this.ctx = new AudioContext())
      this.wire(),
        t.resume().catch(() => this.t(!1)),
        !this.loading && !this.buffer && this.load(),
        this.update(0, null, !1, !0)
    } catch {
      this.t(!1)
    }
  }
  // 声音总线：淡入淡出 → 提升这段很轻的琴声 → 压限防止削波
  wire() {
    if (this.bus) return
    let e = this.ctx,
      t = e.createGain(),
      i = e.createGain(),
      r = e.createDynamicsCompressor()
    ;((t.gain.value = 0),
      (i.gain.value = 1.35),
      (r.threshold.value = -6),
      (r.knee.value = 10),
      (r.ratio.value = 3),
      (r.attack.value = 0.005),
      (r.release.value = 0.2),
      t.connect(i).connect(r).connect(e.destination),
      (this.bus = t))
  }
  // 优先读取项目自带的琴声；地址可由页面用 __ROSE_AUDIO_URL__ 覆盖
  load() {
    let e = window.__ROSE_AUDIO_URL__ || (window.__ROSE_ASSET_BASE__ || "") + "assets/rose-drift.655f8e97db9c.mp3"
    this.loading = fetch(e, { mode: "cors", credentials: "omit" })
      .then((t) => {
        if (!t.ok) throw new Error("Missing flower audio")
        return t.arrayBuffer()
      })
      .then((t) => this.ctx.decodeAudioData(t))
      .then((t) => {
        ;((this.buffer = t), (this.loopEnd = Math.max(0.5, t.duration - 0.02)))
      })
      .catch(() => {
        this.buffer = null
      })
      .finally(() => {
        this.loading = null
      })
  }
  startVoice(e) {
    let t = this.ctx,
      i = t.createBufferSource(),
      r = t.createGain()
    ;((i.buffer = this.buffer),
      (i.loop = !0),
      (i.loopStart = 0),
      (i.loopEnd = this.loopEnd),
      (r.gain.value = 1),
      i.connect(r).connect(this.bus),
      (this.voice = { source: i, volume: r, zero: e }),
      i.start(e, 0))
  }
  // 琴声文件不可用时，用合成铺底代替，保证打开声音一定有声音
  startPad(e) {
    let t = this.ctx,
      i = t.createGain(),
      r = t.createBiquadFilter(),
      a = []
    ;((r.type = "lowpass"), (r.frequency.value = 760), (r.Q.value = 0.4), (i.gain.value = 0), i.connect(r).connect(this.bus))
    for (let [l, c, h] of [
      [110, "sine", 0.5],
      [164.81, "sine", 0.34],
      [220, "triangle", 0.16],
      [329.63, "sine", 0.1],
    ]) {
      let d = t.createOscillator(),
        u = t.createGain()
      ;((d.type = c), (d.frequency.value = l), (d.detune.value = (a.length % 2 ? 1 : -1) * 4), (u.gain.value = h), d.connect(u).connect(i), d.start(e), a.push(d))
    }
    let n = t.createOscillator(),
      s = t.createGain(),
      o = t.createOscillator(),
      l = t.createGain()
    ;((n.frequency.value = 0.07), (s.gain.value = 180), n.connect(s).connect(r.frequency), n.start(e), a.push(n)),
      ((o.frequency.value = 0.11), (l.gain.value = 0.03), o.connect(l).connect(i.gain), o.start(e), a.push(o)),
      i.gain.setTargetAtTime(0.1, e, 1.6),
      (this.pad = { gain: i, nodes: a })
  }
  stopPad() {
    let e = this.pad
    if (!e) return
    ;((this.pad = null), e.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4))
    for (let t of e.nodes) t.stop(this.ctx.currentTime + 1.5)
  }
  stop() {
    let e = this.voice
    if (!e) return
    ;((this.voice = null),
      (this.position = null),
      (this.level = 0),
      (e.source.onended = null),
      e.source.stop(this.ctx.currentTime + 0.06))
    this.bus && this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02)
  }
  cover(e) {
    this.covered = e
  }
  cue() {}
  update(e, t, i = !1, r = !0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return
    let a = this.ctx.currentTime,
      n = this.covered || document.hidden ? 0 : i ? 0.35 : r ? 1 : 0
    this.level !== n && ((this.level = n), this.bus.gain.setTargetAtTime(n, a, n ? 0.25 : 0.08))
    if (this.pad && this.buffer && this.loading === null && this.voice === null) this.stopPad(), this.startVoice(a)
    else if (!this.voice && !this.pad && this.loading === null) this.buffer ? this.startVoice(a) : this.startPad(a)
    this.voice && (this.position = (a - this.voice.zero) % this.loopEnd)
  }
}
function p0(e, t, i, r, a, n) {
  let s,
    o,
    l,
    c = !1,
    h = !1,
    d,
    u = () => {
      ;(cancelAnimationFrame(l), (s = null), document.body.classList.add("still"), (e.hidden = !0))
    }
  e.addEventListener("webglcontextlost", (m) => {
    ;(m.preventDefault(), u())
  })
  try {
    s = n()
  } catch {
    u()
  }
  function p(m) {
    c || !s || (o(m), (h = !0), (l = requestAnimationFrame(p)))
  }
  return {
    scene: s,
    snapshot: t.snapshot,
    start(m, _, g = !1) {
      if (((o = m), (d = _), (c = g), i.cover(c), !c)) l = requestAnimationFrame(p)
      else
        try {
          m(performance.now(), !0)
        } catch {
          u()
        }
    },
    pause(m) {
      m !== c &&
        ((c = m),
        m ? cancelAnimationFrame(l) : s && (d(), (l = requestAnimationFrame(p))),
        i.cover(m))
    },
    artwork(m = !1) {
      if (!s) return null
      t.p()
      try {
        return s.artwork(r, a, m)
      } finally {
        ;(!c || !h) && (s.render(r, a), (h = !0))
      }
    },
    muted: () => !i.enabled,
  }
}
