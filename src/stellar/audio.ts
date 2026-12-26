export class RoseAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private padGain: GainNode | null = null;
  private noiseGain: GainNode | null = null;
  enabled = false;

  private ensure() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);
    const padGain = ctx.createGain();
    padGain.gain.value = 0.045;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 720;
    padGain.connect(filter);
    filter.connect(master);
    const notes = [110, 164.81, 220, 329.63];
    for (const f of notes) {
      const osc = ctx.createOscillator();
      osc.type = f > 200 ? "triangle" : "sine";
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = f > 300 ? 0.15 : 0.28;
      osc.connect(g);
      g.connect(padGain);
      osc.start();
    }
    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.value = 110.8;
    const g2 = ctx.createGain();
    g2.gain.value = 0.12;
    osc2.connect(g2);
    g2.connect(padGain);
    osc2.start();

    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + 0.003 * white;
      b1 = 0.985 * b1 + 0.015 * white;
      b2 = 0.94 * b2 + 0.06 * white;
      data[i] = b0 * 0.6 + b1 * 0.3 + b2 * 0.08;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.02;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 540;
    bp.Q.value = 0.7;
    noise.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(master);
    noise.start();

    this.ctx = ctx;
    this.master = master;
    this.padGain = padGain;
    this.noiseGain = noiseGain;
  }

  async setEnabled(on: boolean) {
    this.enabled = on;
    this.ensure();
    if (!this.ctx || !this.master) return;
    if (this.ctx.state === "suspended") await this.ctx.resume();
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(on ? 0.9 : 0, now + 0.4);
  }

  chime(freq = 880) {
    if (!this.enabled || !this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const now = this.ctx.currentTime;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 1.5);
  }

  dispose() {
    this.ctx?.close().catch(() => undefined);
    this.ctx = null;
  }
}
