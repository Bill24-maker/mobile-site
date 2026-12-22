// Synthesised sound (Web Audio, no files). Carried over from the v0.3 build unchanged; it only starts
// after the first tap, which is what iOS Safari requires.
const MAXV = 60;
export class Sound {
  constructor() {
    ((this.ctx = null), (this.enabled = !0), (this.active = 0), (this.musicTimer = null), (this.nextBeat = 0), (this.step = 0), (this.musicMode = "off"));
  }
  unlock() {
    if (!this.ctx) {
      const e = window.AudioContext || window.webkitAudioContext;
      if (!e) return;
      const t = new e({ latencyHint: "interactive" });
      this.ctx = t;
      const i = t.createDynamicsCompressor();
      ((i.threshold.value = -12),
        (i.ratio.value = 8),
        (i.attack.value = 0.003),
        (i.release.value = 0.18),
        (this.master = t.createGain()),
        (this.master.gain.value = this.enabled ? 0.75 : 0),
        i.connect(this.master).connect(t.destination),
        (this.sfxBus = t.createGain()),
        (this.sfxBus.gain.value = 1),
        this.sfxBus.connect(i),
        (this.musicBus = t.createGain()),
        (this.musicBus.gain.value = 0.3),
        this.musicBus.connect(i));
      const s = t.createConvolver(),
        r = Math.floor(t.sampleRate * 2.2),
        n = t.createBuffer(2, r, t.sampleRate);
      for (let c = 0; c < 2; c++) {
        const u = n.getChannelData(c);
        for (let f = 0; f < r; f++) u[f] = (Math.random() * 2 - 1) * Math.pow(1 - f / r, 2.6);
      }
      ((s.buffer = n), (this.revSend = t.createGain()), (this.revSend.gain.value = 0.28), this.revSend.connect(s).connect(i));
      const a = t.sampleRate * 2;
      this.noise = t.createBuffer(1, a, t.sampleRate);
      const h = this.noise.getChannelData(0);
      for (let c = 0; c < a; c++) h[c] = Math.random() * 2 - 1;
      this.dist = t.createWaveShaper();
      const l = new Float32Array(1024);
      for (let c = 0; c < 1024; c++) {
        const u = c / 512 - 1;
        l[c] = Math.tanh(u * 3.2);
      }
      ((this.dist.curve = l), (this.dist.oversample = "2x"), this.dist.connect(this.sfxBus));
    }
    this.ctx.state === "suspended" && this.ctx.resume().catch(() => {});
  }
  setEnabled(e) {
    ((this.enabled = e), this.ctx && this.master.gain.setTargetAtTime(e ? 0.75 : 0, this.ctx.currentTime, 0.02));
  }
  ok(e = !1) {
    return !this.ctx || !this.enabled || (e && this.active > MAXV * 0.7) ? !1 : this.active < MAXV;
  }
  track(e) {
    (this.active++,
      (e.onended = () => {
        this.active--;
      }));
  }
  out(e = !1, t = 0) {
    const i = this.ctx.createGain();
    if ((i.connect(e ? this.dist : this.sfxBus), t > 0)) {
      const s = this.ctx.createGain();
      ((s.gain.value = t), i.connect(s).connect(this.revSend));
    }
    return i;
  }
  env(e, t, i, s, r) {
    (e.gain.setValueAtTime(1e-4, t),
      e.gain.exponentialRampToValueAtTime(Math.max(s, 2e-4), t + Math.max(i, 0.002)),
      e.gain.exponentialRampToValueAtTime(1e-4, t + i + r));
  }
  noiseSrc(e, t) {
    const i = this.ctx.createBufferSource();
    return ((i.buffer = this.noise), (i.loop = !0), i.start(e, Math.random() * 1.5), i.stop(e + t + 0.05), this.track(i), i);
  }
  tone(e, t, i, s, r, n, a, h = 0.004) {
    const l = this.ctx.createOscillator();
    ((l.type = e), l.frequency.setValueAtTime(t, s), i !== t && l.frequency.exponentialRampToValueAtTime(Math.max(i, 1), s + r));
    const c = this.ctx.createGain();
    (this.env(c, s, h, n, r), l.connect(c).connect(a), l.start(s), l.stop(s + h + r + 0.05), this.track(l));
  }
  noiseBurst(e, t, i, s, r, n, a, h, l = 0.003) {
    const c = this.noiseSrc(e, l + t),
      u = this.ctx.createBiquadFilter();
    ((u.type = s), (u.Q.value = a), u.frequency.setValueAtTime(r, e), n !== r && u.frequency.exponentialRampToValueAtTime(Math.max(n, 20), e + l + t));
    const f = this.ctx.createGain();
    (this.env(f, e, l, i, t), c.connect(u).connect(f).connect(h));
  }
  now(e = 0) {
    return this.ctx.currentTime + e;
  }
  punch(e = !1) {
    if (!this.ok(!0)) return;
    const t = this.now(),
      i = this.out(e);
    (this.tone("sine", e ? 180 : 150, 50, t, e ? 0.22 : 0.13, e ? 0.9 : 0.6, i), this.noiseBurst(t, 0.05, e ? 0.6 : 0.4, "bandpass", 1800, 700, 1.2, i));
  }
  swing() {
    if (!this.ok(!0)) return;
    const e = this.now();
    this.noiseBurst(e, 0.14, 0.22, "bandpass", 600, 3200, 1.4, this.out());
  }
  squish() {
    if (!this.ok(!0)) return;
    const e = this.now(),
      t = this.out();
    (this.noiseBurst(e, 0.12, 0.35, "lowpass", 2600, 300, 2, t), this.tone("sine", 420, 120, e, 0.09, 0.25, t));
  }
  clank() {
    if (!this.ok(!0)) return;
    const e = this.now(),
      t = this.out(!1, 0.25);
    for (const i of [523, 1187, 1913, 2731]) this.tone("sine", i, i * 0.98, e, 0.28 + Math.random() * 0.15, 0.12, t);
    this.noiseBurst(e, 0.03, 0.4, "highpass", 3e3, 3e3, 0.7, t);
  }
  splat(e = !1) {
    if (!this.ok(!0)) return;
    const t = this.now(),
      i = this.out(e, 0.15);
    (this.noiseBurst(t, e ? 0.5 : 0.25, e ? 0.7 : 0.45, "lowpass", 3500, 160, 1.4, i), this.tone("sine", e ? 220 : 300, 40, t, e ? 0.35 : 0.18, 0.5, i));
  }
  hurt() {
    if (!this.ok()) return;
    const e = this.now(),
      t = this.out(!0);
    (this.tone("square", 140, 60, e, 0.18, 0.25, t), this.noiseBurst(e, 0.1, 0.4, "bandpass", 900, 400, 1, t));
  }
  warn() {
    if (!this.ok(!0)) return;
    const e = this.now(),
      t = this.out();
    (this.tone("square", 880, 880, e, 0.08, 0.12, t), this.tone("square", 660, 660, e + 0.11, 0.1, 0.12, t));
  }
  heal() {
    if (!this.ok(!0)) return;
    const e = this.now(),
      t = this.out(!1, 0.4);
    [784, 988, 1319, 1568].forEach((i, s) => this.tone("sine", i, i, e + s * 0.06, 0.25, 0.18, t));
  }
  spit() {
    if (!this.ok(!0)) return;
    const e = this.now();
    this.noiseBurst(e, 0.12, 0.25, "bandpass", 1400, 500, 3, this.out());
  }
  whoosh(e = 0, t = 0.18) {
    if (!this.ok()) return;
    const i = this.now(e);
    this.noiseBurst(i, t, 0.5, "bandpass", 400, 3500, 1.2, this.out(), t * 0.6);
  }
  impact(e = 0, t = 1) {
    if (!this.ok()) return;
    const i = this.now(e),
      s = this.out(!0, 0.35);
    (this.tone("sine", 95 * t, 32, i, 0.45 * t, 0.95, s),
      this.tone("triangle", 60, 28, i, 0.6 * t, 0.6, s),
      this.noiseBurst(i, 0.02, 0.8, "highpass", 1500, 1500, 0.7, s),
      this.noiseBurst(i, 0.35 * t, 0.5, "lowpass", 1200, 90, 0.8, s));
  }
  subDrop(e = 0, t = 1.5) {
    if (!this.ok()) return;
    const i = this.now(e);
    this.tone("sine", 70, 26, i, t, 0.9, this.out(!1), 0.01);
  }
  fireBoom(e = 0, t = 1) {
    if (!this.ok()) return;
    const i = this.now(e),
      s = this.out(!0, 0.4);
    (this.noiseBurst(i, 0.9 * t, 0.85, "lowpass", 5e3, 220, 0.9, s, 0.01), this.tone("sine", 120, 35, i, 0.5 * t, 0.7, s));
    const r = Math.round(10 + 8 * t);
    for (let n = 0; n < r; n++)
      this.noiseBurst(i + 0.08 + Math.random() * 0.9 * t, 0.008 + Math.random() * 0.01, 0.1 + Math.random() * 0.3, "highpass", 2e3, 2e3, 0.7, this.sfxBus);
  }
  glass(e = 0, t = 1, i = 7500, s = 2e3) {
    if (!this.ok()) return;
    const r = this.now(e),
      n = this.out(!1, 0.45);
    this.noiseBurst(r, 0.03, 0.8, "highpass", 3e3, 3e3, 0.7, n);
    const a = Math.round(10 + 6 * t);
    for (let h = 0; h < a; h++) {
      const l = s + Math.random() * (i - s);
      this.tone(
        Math.random() < 0.5 ? "sine" : "triangle",
        l,
        l * 0.995,
        r + Math.random() * 0.35,
        0.08 + Math.random() * 0.27,
        0.05 + Math.random() * 0.2,
        n,
        0.002,
      );
    }
    this.noiseBurst(r + 0.02, 0.4, 0.15, "highpass", 5e3, 5e3, 0.7, n);
  }
  iceCrack(e = 0) {
    if (!this.ok()) return;
    const t = this.now(e);
    this.glass(e, 1, 9e3, 3e3);
    for (let i = 0; i < 7; i++) this.noiseBurst(t + Math.random() * 0.3, 0.02, 0.35, "bandpass", 4e3 + Math.random() * 2e3, 4e3, 6, this.sfxBus);
    this.noiseBurst(t, 0.6, 0.08, "highpass", 6e3, 6e3, 0.7, this.out(!1, 0.5), 0.05);
  }
  thunder(e = 0, t = 1) {
    if (!this.ok()) return;
    const i = this.now(e),
      s = this.out(!0, 0.5);
    (this.noiseBurst(i, 0.06, 1, "highpass", 1500, 1500, 0.7, s),
      this.noiseBurst(i + 0.02, 1.4 * t, 0.7, "lowpass", 900, 120, 0.7, s, 0.05),
      this.tone("sine", 48, 40, i, 1 * t, 0.5, s, 0.02),
      this.noiseBurst(i + 0.18, 0.05, 0.5, "highpass", 1800, 1800, 0.7, s));
  }
  quake(e = 0, t = 1) {
    if (!this.ok()) return;
    const i = this.now(e),
      s = this.out(!0, 0.3);
    for (const r of [42, 57]) {
      const n = this.ctx.createOscillator();
      n.frequency.value = r;
      const a = this.ctx.createOscillator();
      a.frequency.value = 11;
      const h = this.ctx.createGain();
      h.gain.value = 0.5;
      const l = this.ctx.createGain();
      this.env(l, i, 0.02, 0.6, 0.9 * t);
      const c = this.ctx.createGain();
      ((c.gain.value = 0.5),
        a.connect(h).connect(c.gain),
        n.connect(c).connect(l).connect(s),
        n.start(i),
        a.start(i),
        n.stop(i + 1.1 * t),
        a.stop(i + 1.1 * t),
        this.track(n),
        this.track(a));
    }
    this.noiseBurst(i, 0.9 * t, 0.5, "lowpass", 120, 80, 0.7, s, 0.03);
    for (let r = 0; r < 5; r++) this.tone("sine", 120, 50, i + 0.05 + Math.random() * 0.55, 0.06, 0.4, s);
  }
  slash(e = 0) {
    if (!this.ok()) return;
    const t = this.now(e),
      i = this.out(!1, 0.3);
    (this.noiseBurst(t, 0.12, 0.6, "bandpass", 6e3, 800, 1.5, i), this.tone("sine", 2400, 2350, t + 0.03, 0.25, 0.15, i));
  }
  riser(e = 0, t = 0.45) {
    if (!this.ok()) return;
    const i = this.now(e),
      s = this.out(!1, 0.3);
    (this.noiseBurst(i, t, 0.35, "bandpass", 300, 6e3, 2, s, t * 0.9), this.tone("sawtooth", 110, 880, i, t, 0.08, s, t * 0.9));
  }
  braam(e = 0, t = 1.6, i = 55) {
    if (!this.ok()) return;
    const s = this.now(e),
      r = this.ctx,
      n = r.createBiquadFilter();
    ((n.type = "lowpass"),
      (n.Q.value = 4),
      n.frequency.setValueAtTime(180, s),
      n.frequency.exponentialRampToValueAtTime(2400, s + 0.25),
      n.frequency.exponentialRampToValueAtTime(300, s + t));
    const a = r.createGain();
    (this.env(a, s, 0.03, 0.5, t), n.connect(a).connect(this.out(!0, 0.45)));
    for (const h of [i, i * 1.007, i * 1.5, i * 2, i * 2.013]) {
      const l = r.createOscillator();
      ((l.type = "sawtooth"), (l.frequency.value = h), l.connect(n), l.start(s), l.stop(s + t + 0.1), this.track(l));
    }
  }
  roar(e = 0) {
    if (!this.ok()) return;
    const t = this.now(e),
      i = this.ctx,
      s = i.createBiquadFilter();
    ((s.type = "bandpass"), (s.frequency.value = 500), (s.Q.value = 0.8));
    const r = i.createGain();
    (this.env(r, t, 0.08, 0.5, 1.3), s.connect(r).connect(this.out(!0, 0.5)));
    for (const n of [70, 71.5, 105]) {
      const a = i.createOscillator();
      ((a.type = "sawtooth"), a.frequency.setValueAtTime(n * 1.3, t), a.frequency.exponentialRampToValueAtTime(n * 0.7, t + 1.3));
      const h = i.createOscillator();
      h.frequency.value = 7;
      const l = i.createGain();
      ((l.gain.value = n * 0.04),
        h.connect(l).connect(a.frequency),
        a.connect(s),
        a.start(t),
        h.start(t),
        a.stop(t + 1.45),
        h.stop(t + 1.45),
        this.track(a),
        this.track(h));
    }
    this.noiseBurst(t, 1.2, 0.25, "bandpass", 900, 300, 1, this.out(!0));
  }
  wind(e = 0, t = 4) {
    if (!this.ok()) return;
    const i = this.now(e),
      s = this.ctx,
      r = this.noiseSrc(i, t),
      n = s.createBiquadFilter();
    ((n.type = "bandpass"), (n.Q.value = 6), (n.frequency.value = 700));
    const a = s.createOscillator();
    a.frequency.value = 0.35;
    const h = s.createGain();
    ((h.gain.value = 450), a.connect(h).connect(n.frequency), a.start(i), a.stop(i + t), this.track(a));
    const l = s.createGain();
    (this.env(l, i, t * 0.3, 0.35, t * 0.7), r.connect(n).connect(l).connect(this.out(!1, 0.6)));
  }
  skill(e) {
    (this.whoosh(0, 0.12),
      e === "fire"
        ? (this.fireBoom(0.08, 0.55), this.impact(0.08, 0.7))
        : e === "ice"
          ? (this.iceCrack(0.08), this.impact(0.08, 0.6))
          : this.thunder(0.06, 0.6));
  }
  ult(e) {
    (this.riser(0, 0.42), this.whoosh(0.3, 0.16), this.impact(0.45, 1.25), this.subDrop(0.45, 1.6), this.braam(0.45, 1.7, e === "ice_glass" ? 61.7 : 55));
    const t = 0.47;
    switch (e) {
      case "ice_glass":
        (this.iceCrack(t), this.glass(t + 0.1, 1.4));
        break;
      case "fire":
        this.fireBoom(t, 1.2);
        break;
      case "sonic_quake":
        (this.quake(t, 1.1), this.glass(t + 0.05, 0.6, 6e3, 2500));
        break;
      case "lightning":
        (this.thunder(t, 1.1), this.thunder(t + 0.36, 0.5));
        break;
      case "mix":
        (this.fireBoom(t, 1), this.thunder(t + 0.12, 0.9), this.iceCrack(t + 0.2));
        break;
      case "slash_glass":
        (this.slash(t - 0.05), this.glass(t + 0.02, 1.3));
        break;
    }
    this.duck(1.9);
  }
  gateOpen() {
    (this.quake(0, 2.2),
      this.roarMetal(0.2),
      this.warn(),
      this.warn(),
      this.riser(1.6, 0.7),
      this.impact(2.3, 1.5),
      this.subDrop(2.3, 2.2),
      this.glass(2.32, 1.8),
      this.thunder(2.35, 0.8),
      this.braam(2.3, 2.4, 49),
      this.wind(2.2, 5),
      this.duck(4.5));
  }
  roarMetal(e) {
    if (!this.ok()) return;
    const t = this.now(e),
      i = this.ctx,
      s = i.createOscillator();
    ((s.type = "sawtooth"), s.frequency.setValueAtTime(65, t), s.frequency.linearRampToValueAtTime(52, t + 2));
    const r = i.createBiquadFilter();
    ((r.type = "bandpass"), (r.Q.value = 9), r.frequency.setValueAtTime(300, t), r.frequency.exponentialRampToValueAtTime(1400, t + 2));
    const n = i.createGain();
    (this.env(n, t, 0.4, 0.25, 1.7), s.connect(r).connect(n).connect(this.out(!1, 0.5)), s.start(t), s.stop(t + 2.2), this.track(s));
  }
  bossIntro() {
    (this.roar(0), this.impact(0.05, 1.2), this.braam(0.05, 1.6, 46), this.duck(1.8));
  }
  win() {
    if (!this.ok()) return;
    const e = this.now(),
      t = this.out(!1, 0.5);
    ([523, 659, 784, 1047, 1319].forEach((i, s) => {
      (this.tone("triangle", i, i, e + s * 0.09, 0.6, 0.18, t), this.tone("sine", i * 2, i * 2, e + s * 0.09, 0.4, 0.05, t));
    }),
      this.impact(0, 0.8));
  }
  duck(e) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime,
      i = this.musicBus.gain;
    (i.cancelScheduledValues(t), i.setValueAtTime(i.value, t), i.linearRampToValueAtTime(0.06, t + 0.05), i.linearRampToValueAtTime(0.3, t + e));
  }
  setMusic(e) {
    if (((this.musicMode = e), !!this.ctx)) {
      if (e === "off") {
        this.musicTimer && (clearInterval(this.musicTimer), (this.musicTimer = null));
        return;
      }
      this.musicTimer || ((this.nextBeat = this.ctx.currentTime + 0.1), (this.step = 0), (this.musicTimer = window.setInterval(() => this.schedule(), 30)));
    }
  }
  schedule() {
    if (!this.ctx || !this.enabled || this.ctx.state !== "running") {
      this.ctx && (this.nextBeat = Math.max(this.nextBeat, this.ctx.currentTime + 0.05));
      return;
    }
    const t = 60 / (this.musicMode === "boss" ? 152 : this.musicMode === "ice" ? 140 : 132) / 4;
    for (; this.nextBeat < this.ctx.currentTime + 0.14;) (this.playStep(this.step, this.nextBeat, t), (this.nextBeat += t), (this.step = (this.step + 1) % 64));
  }
  playStep(e, t, i) {
    const s = this.ctx,
      r = this.musicBus,
      n = this.musicMode,
      a = Math.floor(e / 16),
      h = e % 16,
      u = (n === "ice" ? [82.41, 65.41, 73.42, 61.74] : [55, 43.65, 49, 41.2])[a] * (n === "boss" ? 1.06 : 1);
    if ((n === "boss" ? [0, 3, 6, 8, 10, 12, 14] : [0, 6, 8, 11]).includes(h)) {
      const d = s.createOscillator();
      (d.frequency.setValueAtTime(150, t), d.frequency.exponentialRampToValueAtTime(42, t + 0.18));
      const _ = s.createGain();
      (_.gain.setValueAtTime(0.9, t), _.gain.exponentialRampToValueAtTime(0.001, t + 0.28), d.connect(_).connect(r), d.start(t), d.stop(t + 0.3));
    }
    if (h === 4 || h === 12) {
      const d = s.createBufferSource();
      ((d.buffer = this.noise), d.start(t, Math.random()), d.stop(t + 0.2));
      const _ = s.createBiquadFilter();
      ((_.type = "highpass"), (_.frequency.value = 1600));
      const p = s.createGain();
      (p.gain.setValueAtTime(0.5, t), p.gain.exponentialRampToValueAtTime(0.001, t + 0.16), d.connect(_).connect(p).connect(r));
      const m = s.createOscillator();
      ((m.type = "triangle"), (m.frequency.value = 190));
      const T = s.createGain();
      (T.gain.setValueAtTime(0.35, t), T.gain.exponentialRampToValueAtTime(0.001, t + 0.1), m.connect(T).connect(r), m.start(t), m.stop(t + 0.12));
    }
    if (h % 2 === 0 || n === "boss") {
      const d = s.createBufferSource();
      ((d.buffer = this.noise), d.start(t, Math.random()), d.stop(t + 0.05));
      const _ = s.createBiquadFilter();
      ((_.type = "highpass"), (_.frequency.value = 7500));
      const p = s.createGain();
      (p.gain.setValueAtTime(h % 4 === 2 ? 0.16 : 0.08, t), p.gain.exponentialRampToValueAtTime(0.001, t + 0.04), d.connect(_).connect(p).connect(r));
    }
    if (h % 2 === 0) {
      const d = s.createOscillator();
      ((d.type = "sawtooth"), (d.frequency.value = u * (h % 8 === 6 ? 2 : 1)));
      const _ = s.createBiquadFilter();
      ((_.type = "lowpass"), _.frequency.setValueAtTime(n === "boss" ? 900 : 600, t), _.frequency.exponentialRampToValueAtTime(140, t + i * 1.8));
      const p = s.createGain();
      (p.gain.setValueAtTime(0.32, t),
        p.gain.exponentialRampToValueAtTime(0.001, t + i * 1.9),
        d.connect(_).connect(p).connect(r),
        d.start(t),
        d.stop(t + i * 2));
    }
    if (n === "ice" && h % 3 === 0) {
      const d = [4, 3, 2.5, 2, 3, 4],
        _ = u * d[((e / 3) % d.length) | 0] * 2;
      for (const [p, m] of [
        [1, 0.06],
        [3.01, 0.02],
      ]) {
        const T = s.createOscillator();
        T.frequency.value = _ * p;
        const E = s.createGain();
        (E.gain.setValueAtTime(m, t),
          E.gain.exponentialRampToValueAtTime(5e-4, t + 0.7),
          T.connect(E).connect(r),
          T.connect(E).connect(this.revSend),
          T.start(t),
          T.stop(t + 0.75));
      }
    }
    if ((n === "factory" || n === "boss") && h === 0) {
      const d = s.createBiquadFilter();
      ((d.type = "lowpass"), (d.frequency.value = 1100));
      const _ = s.createGain();
      (_.gain.setValueAtTime(1e-4, t),
        _.gain.exponentialRampToValueAtTime(0.12, t + 0.03),
        _.gain.exponentialRampToValueAtTime(5e-4, t + 0.5),
        d.connect(_).connect(r));
      for (const p of [4, 4 * 1.19, 4 * 1.5]) {
        const m = s.createOscillator();
        ((m.type = "sawtooth"), (m.frequency.value = u * p), m.connect(d), m.start(t), m.stop(t + 0.55));
      }
    }
  }
}