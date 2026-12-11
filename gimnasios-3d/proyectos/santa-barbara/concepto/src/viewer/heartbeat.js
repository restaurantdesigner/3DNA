// First-person soundtrack: a synthesized heartbeat ("lub-dub") over a warm low drone. Web Audio only:
// no audio files, no licences. The pulse follows the walker: ~62 bpm standing, ~84 walking, ~112 running.
export class Heartbeat {
  constructor() { this.ctx = null; this.on = false; this.level = 0; this.target = 0; this.next = 0; this.timer = null; }

  _init() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    const c = (this.ctx = new AC());
    this.master = c.createGain(); this.master.gain.value = 0;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    this.master.connect(comp).connect(c.destination);
    // drone: A1 + E2 + C3, soft triangles through a slowly breathing low-pass
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 380; this.lp.Q.value = 0.7;
    const pad = c.createGain(); pad.gain.value = 0.05; this.lp.connect(pad).connect(this.master);
    for (const [f, d] of [[55, -4], [82.41, 3], [130.81, -2], [164.81, 5]]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = d; o.connect(this.lp); o.start(); }
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 160; lfo.connect(lg).connect(this.lp.frequency); lfo.start();
    // short noise burst for the attack of each beat
    const n = c.createBuffer(1, c.sampleRate * 0.05, c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    this.noise = n;
    return true;
  }

  _thump(t, f0, f1, amp) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.14);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.3);
    const s = c.createBufferSource(), sf = c.createBiquadFilter(), sg = c.createGain();
    s.buffer = this.noise; sf.type = 'lowpass'; sf.frequency.value = 900; sg.gain.value = amp * 0.12;
    s.connect(sf).connect(sg).connect(this.master); s.start(t);
  }

  _tick() {
    const c = this.ctx; this.level += (this.target - this.level) * 0.08; // tempo eases in and out
    const bpm = 62 + 50 * this.level, beat = 60 / bpm;
    while (this.next < c.currentTime + 0.25) {
      const t = Math.max(this.next, c.currentTime + 0.02);
      this._thump(t, 62, 40, 0.9); // lub
      this._thump(t + beat * 0.3, 72, 46, 0.55); // dub
      this.next = t + beat;
    }
  }

  start() {
    if (!this.ctx && !this._init()) return;
    const c = this.ctx; c.resume?.();
    this.on = true; this.next = c.currentTime + 0.1;
    this.master.gain.cancelScheduledValues(c.currentTime); this.master.gain.setTargetAtTime(0.55, c.currentTime, 0.6);
    clearInterval(this.timer); this.timer = setInterval(() => this._tick(), 60);
  }

  stop() {
    if (!this.ctx || !this.on) return;
    const c = this.ctx; this.on = false;
    this.master.gain.cancelScheduledValues(c.currentTime); this.master.gain.setTargetAtTime(0, c.currentTime, 0.25);
    clearInterval(this.timer); this.timer = null;
    setTimeout(() => { if (!this.on) c.suspend?.(); }, 1500);
  }

  /** 0 = standing, 0.5 = walking, 1 = running */
  setPace(p) { this.target = p; }
}
