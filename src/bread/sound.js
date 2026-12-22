// Every sound is synthesised. The bubbling, oven and bell are those of the first version; steam jet,
// smoke alarm and the crackle of a cooling crust are new.
let AC = null, on = true, nb = null, last = 0, live = [];
function ctx() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); nb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (AC.state === 'suspended') AC.resume(); return AC; }
const keep = (n) => { live.push(n); n.onended = () => { live = live.filter((q) => q !== n); }; };
function tone(f, d, type, v, delay, to) { if (!on) return; const c = ctx(); if (!c) return; try { const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.2, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05); keep(o); } catch (e) { /* sound is extra */ } }
function noise(f, d, v, delay, type, to) { if (!on) return; const c = ctx(); if (!c) return; try { const t = c.currentTime + (delay || 0), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = nb; s.loop = d > 0.5; fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(fl); fl.connect(g); g.connect(c.destination); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05); keep(s); } catch (e) { /* sound is extra */ } }
export const Snd = {
  get on() { return on; }, set on(v) { on = v; if (!v) this.stop(); },
  stop() { for (const n of live) try { n.stop(); } catch (e) { /* already over */ } live = []; },
  tick() { const n = Date.now(); if (n - last < 70) return; last = n; tone(1400, 0.03, 'triangle', 0.05); },
  click() { tone(520, 0.07, 'triangle', 0.16, 0, 760); noise(3200, 0.03, 0.12); },
  start(bake, sec, steam) {
    this.stop(); if (!on) return; const c = ctx(); if (!c) return;
    if (!bake) { for (let i = 0; i < 28; i++) { const t = Math.pow(i / 28, 0.7) * sec, f = 300 + Math.random() * 500; tone(f, 0.08, 'sine', 0.12 + Math.random() * 0.1, t, f * 2.4); } noise(240, sec, 0.05, 0, 'lowpass'); return; }
    tone(90, 0.25, 'square', 0.12, 0, 60); noise(1200, 0.25, 0.25, 0, 'lowpass'); if (steam) { noise(5200, 1.1, 0.30, 0.18, 'highpass', 1800); noise(900, 0.9, 0.12, 0.2, 'lowpass'); }
    try { const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 58; lp.type = 'lowpass'; lp.frequency.value = 260; g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.12, c.currentTime + 0.3); g.gain.setValueAtTime(0.12, c.currentTime + sec - 0.3); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + sec); o.connect(lp); lp.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + sec + 0.1); keep(o); } catch (e) { /* sound is extra */ }
    for (let k = 0; k < 22; k++) noise(3500 + Math.random() * 3000, 0.025, 0.10 + Math.random() * 0.12, 0.6 + Math.random() * (sec - 0.8), 'highpass');
  },
  end(bake, burnt) {
    if (!bake) { tone(660, 0.15, 'triangle', 0.25); tone(990, 0.25, 'triangle', 0.22, 0.12); return; }
    if (burnt) { tone(220, 0.3, 'sawtooth', 0.25); tone(196, 0.4, 'sawtooth', 0.25, 0.3); for (let i = 0; i < 3; i++) tone(3100, 0.12, 'square', 0.05, 0.75 + i * 0.2); noise(2600, 1.6, 0.10, 0, 'bandpass', 900); return; }
    tone(2093, 1.2, 'sine', 0.35); tone(4186, 0.8, 'sine', 0.08); tone(1047, 0.2, 'triangle', 0.2, 0.25); tone(1319, 0.2, 'triangle', 0.2, 0.37); tone(1568, 0.4, 'triangle', 0.22, 0.49); for (let i = 0; i < 46; i++) noise(4200 + Math.random() * 4500, 0.012 + Math.random() * 0.02, 0.05 + Math.random() * 0.12, 0.9 + Math.pow(Math.random(), 1.6) * 3.4, 'highpass');
  },
};
