// Every sound is synthesised, nothing is downloaded. st() returns the running game.
export function makeSound(st) {
  /* ---------- sound : Web Audio synth — one loud, punchy voice per event ---------- */
  var SND = true;
  var AC = null, noiseBuf = null, master = null;
  function ac() {
    if (!AC) {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      AC = new Ctor();
      try {
        var comp = AC.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 22;
        comp.ratio.value = 8;
        comp.attack.value = 0.002;
        comp.release.value = 0.18;
        master = AC.createGain();
        master.gain.value = 1.0;
        master.connect(comp);
        comp.connect(AC.destination);
      } catch (e) { master = AC.destination; }
    }
    if (AC.state === "suspended") AC.resume();
    return AC;
  }
  function out() { return master || AC.destination; }
  /* single oscillator voice with a fast-attack punch envelope */
  function tone(o) {
    if (!SND) return;
    try {
      var ctx = ac(); if (!ctx) return;
      var t0 = ctx.currentTime + (o.delay || 0);
      var osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = o.type || "sine";
      osc.frequency.setValueAtTime(o.freq, t0);
      if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slideTo), t0 + o.dur);
      var v = o.vol || 0.12;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.006));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      osc.connect(g); g.connect(o.dest || out());
      osc.start(t0); osc.stop(t0 + o.dur + 0.03);
    } catch (e) { /* audio is decoration only */ }
  }
  /* filtered noise burst : whooshes, impacts, air blasts */
  function noiseHit(o) {
    if (!SND) return;
    try {
      var ctx = ac(); if (!ctx) return;
      if (!noiseBuf) {
        noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      var t0 = ctx.currentTime + (o.delay || 0);
      var src = ctx.createBufferSource(); src.buffer = noiseBuf;
      src.playbackRate.value = o.rate || 1;
      var f = ctx.createBiquadFilter();
      f.type = o.ftype || "bandpass";
      f.frequency.setValueAtTime(o.freq || 3000, t0);
      if (o.fslide) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.fslide), t0 + o.dur);
      f.Q.value = o.q || 0.8;
      var g = ctx.createGain();
      g.gain.setValueAtTime(o.vol || 0.15, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      src.connect(f); f.connect(g); g.connect(o.dest || out());
      src.start(t0); src.stop(t0 + o.dur + 0.03);
    } catch (e) { /* ignore */ }
  }
  /* deep impact thump : pitch-dropping sine plus a low noise smack */
  function thump(vol, freq, dur, delay) {
    tone({ freq: freq || 150, slideTo: 42, dur: dur || 0.22, type: "sine", vol: vol || 0.5, delay: delay || 0 });
    noiseHit({ dur: 0.06, freq: 900, ftype: "lowpass", vol: (vol || 0.5) * 0.5, delay: delay || 0 });
  }
  function beep(freq, dur, type, vol, slideTo, delay) {
    tone({ freq: freq, dur: dur, type: type || "sine", vol: (vol || 0.05) * 2.2, slideTo: slideTo, delay: delay });
  }
  function hiss(dur, vol) {
    noiseHit({ dur: dur, freq: 3400, vol: (vol || 0.05) * 2.4, q: 0.7 });
  }
  /* 機械手臂伺服馬達：上揚再回落的「滋——」+ 齒輪顆粒聲 */
  function servo(dur) {
    var d = dur || 0.3;
    tone({ freq: 140, slideTo: 260, dur: d * 0.6, type: "sawtooth", vol: 0.10 });
    tone({ freq: 260, slideTo: 150, dur: d * 0.5, type: "sawtooth", vol: 0.08, delay: d * 0.55 });
    tone({ freq: 560, slideTo: 980, dur: d, type: "square", vol: 0.035 });
    noiseHit({ dur: d, freq: 3800, q: 3, vol: 0.06 });
  }
  /* 氣壓缸「噗嘶」 */
  function pneu(vol) { noiseHit({ dur: 0.28, freq: 5200, fslide: 1600, ftype: "highpass", vol: vol || 0.22 }); }
  function clunk() { thump(0.75, 130, 0.16, 0); tone({ freq: 64, slideTo: 40, dur: 0.18, type: "triangle", vol: 0.4, delay: 0.01 }); noiseHit({ dur: 0.04, freq: 3200, q: 5, vol: 0.4 }); }

  /* 點到瑕疵：鎖定嗶嗶 + 金屬夾擊 + 低音重擊 */
  /* 點到瑕疵（打地鼠式）：木槌敲擊 + 卡通彈跳 + 金幣叮 */
  function sndCatchDefect() {
    tone({ freq: 820, slideTo: 160, dur: 0.11, type: "square", vol: 0.34 });
    tone({ freq: 260, slideTo: 80, dur: 0.16, type: "sine", vol: 0.70 });
    noiseHit({ dur: 0.05, freq: 1900, q: 7, vol: 0.75 });
    noiseHit({ dur: 0.03, freq: 5200, ftype: "highpass", vol: 0.25 });
    tone({ freq: 1200, slideTo: 2800, dur: 0.08, type: "triangle", vol: 0.32, delay: 0.05 });
    tone({ freq: 1568, dur: 0.07, type: "square", vol: 0.17, delay: 0.12 });
    tone({ freq: 2093, dur: 0.24, type: "square", vol: 0.17, delay: 0.18 });
    tone({ freq: 4186, dur: 0.20, type: "sine", vol: 0.05, delay: 0.18 });
    vib(18);
  }
  /* 連擊：音階隨連擊數往上爬；5 的倍數再疊一段小號式歡呼 */
  function sndCombo(n) {
    var scale = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
    var base = scale[Math.min(Math.max(n - 2, 0), scale.length - 1)];
    tone({ freq: base, dur: 0.12, type: "triangle", vol: 0.30 });
    tone({ freq: base * 1.5, dur: 0.14, type: "triangle", vol: 0.24, delay: 0.06 });
    tone({ freq: base * 2, dur: 0.20, type: "sine", vol: 0.22, delay: 0.12 });
    noiseHit({ dur: 0.12, freq: 6000, ftype: "highpass", vol: 0.10, delay: 0.05 });
    if (n % 5 === 0) {
      var f = [784, 988, 1175, 1568];
      for (var i = 0; i < f.length; i++) tone({ freq: f[i], dur: 0.22, type: "sawtooth", vol: 0.14, delay: 0.16 + i * 0.07 });
      thump(0.45, 160, 0.25, 0.16);
    }
  }
  /* 瑕疵進回收桶：下墜呼嘯 + 重落桶底 + 金屬餘響 */
  function sndBinDrop() {
    noiseHit({ dur: 0.30, freq: 2600, fslide: 300, vol: 0.22, q: 1.4 });
    thump(0.7, 120, 0.30, 0.26);
    tone({ freq: 320, slideTo: 90, dur: 0.20, type: "square", vol: 0.14, delay: 0.27 });
    tone({ freq: 1560, dur: 0.30, type: "sine", vol: 0.12, delay: 0.30 });
    tone({ freq: 2340, dur: 0.22, type: "sine", vol: 0.07, delay: 0.33 });
    noiseHit({ dur: 0.10, freq: 4200, vol: 0.16, delay: 0.28 });
  }
  /* 良品放行：輕快雙音叮噹 + 一點滾輪滑音 */
  /* 良品放行：輸送帶出口「喀嚓」+ 收銀叮噹 */
  function sndGoodShip() {
    noiseHit({ dur: 0.05, freq: 2400, q: 4, vol: 0.30 });
    tone({ freq: 1319, dur: 0.08, type: "triangle", vol: 0.30, delay: 0.03 });
    tone({ freq: 1760, dur: 0.18, type: "triangle", vol: 0.26, delay: 0.10 });
    tone({ freq: 2637, dur: 0.16, type: "sine", vol: 0.08, delay: 0.10 });
  }
  /* 誤點：粗糙雙段蜂鳴 + 低頻震動 */
  /* 誤點良品：卡通「啵嗡」下滑 + 粗嗡嗡錯誤音 */
  function sndWrong() {
    tone({ freq: 620, slideTo: 110, dur: 0.36, type: "triangle", vol: 0.42 });
    tone({ freq: 190, dur: 0.14, type: "sawtooth", vol: 0.36, delay: 0.02 });
    tone({ freq: 180, dur: 0.22, type: "sawtooth", vol: 0.36, delay: 0.19 });
    tone({ freq: 90, dur: 0.38, type: "square", vol: 0.18 });
    noiseHit({ dur: 0.28, freq: 500, ftype: "lowpass", vol: 0.26 });
    vib(70);
  }
  /* 瑕疵漏出貨：警報音下墜兩次 + 重擊 */
  /* 瑕疵漏出貨：工廠警報器兩聲 + 重擊 */
  function sndMiss() {
    for (var i = 0; i < 2; i++) {
      tone({ freq: 880, dur: 0.17, type: "sawtooth", vol: 0.26, delay: i * 0.36 });
      tone({ freq: 660, dur: 0.17, type: "sawtooth", vol: 0.26, delay: i * 0.36 + 0.18 });
      tone({ freq: 440, dur: 0.34, type: "square", vol: 0.10, delay: i * 0.36 });
    }
    thump(0.75, 140, 0.32, 0.02);
    noiseHit({ dur: 0.35, freq: 1200, fslide: 200, vol: 0.22, delay: 0.03 });
    vib([90, 50, 90]);
  }
  /* 暫停：下行雙音；繼續：上行三音 */
  function sndPause() {
    tone({ freq: 660, dur: 0.12, type: "triangle", vol: 0.26 });
    tone({ freq: 440, dur: 0.20, type: "triangle", vol: 0.26, delay: 0.11 });
    noiseHit({ dur: 0.05, freq: 2000, vol: 0.12 });
  }
  function sndResume() {
    tone({ freq: 440, dur: 0.11, type: "triangle", vol: 0.26 });
    tone({ freq: 660, dur: 0.13, type: "triangle", vol: 0.26, delay: 0.10 });
    tone({ freq: 880, dur: 0.18, type: "triangle", vol: 0.22, delay: 0.20 });
  }
  /* 倒數嗶聲與開跑號 */
  function sndTick(go) {
    if (go) {
      tone({ freq: 1047, dur: 0.28, type: "square", vol: 0.20 });
      tone({ freq: 1568, dur: 0.34, type: "triangle", vol: 0.24, delay: 0.05 });
      thump(0.4, 170, 0.20, 0);
    } else {
      tone({ freq: 587, dur: 0.11, type: "square", vol: 0.18 });
      noiseHit({ dur: 0.05, freq: 3000, vol: 0.10 });
    }
  }
  /* 時間到：收工號角 */
  function sndTimeUp() {
    var seq = [659, 659, 659, 523];
    for (var i = 0; i < seq.length; i++) tone({ freq: seq[i], dur: 0.16, type: "square", vol: 0.20, delay: i * 0.15 });
    tone({ freq: 784, dur: 0.50, type: "square", vol: 0.22, delay: 0.62 });
    tone({ freq: 1047, dur: 0.50, type: "triangle", vol: 0.20, delay: 0.62 });
    thump(0.5, 150, 0.30, 0.62);
  }
  /* 稱號印章：重重蓋下 + 紙面震響 + 閃亮尾音 */
  function sndStamp() {
    noiseHit({ dur: 0.07, freq: 1000, ftype: "lowpass", vol: 0.50 });
    thump(0.85, 110, 0.40, 0.01);
    tone({ freq: 55, dur: 0.42, type: "sine", vol: 0.40, delay: 0.01 });
    noiseHit({ dur: 0.25, freq: 700, fslide: 150, vol: 0.20, delay: 0.05 });
    tone({ freq: 1760, dur: 0.30, type: "sine", vol: 0.10, delay: 0.18 });
    tone({ freq: 2637, dur: 0.36, type: "sine", vol: 0.07, delay: 0.24 });
  }

  /* ================= 2026-12-04 音效升級：工廠環境音、輸送帶、配樂、最後 10 秒 ================= */
  function vib(p) { try { if (SND && navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  var BUS = null;
  function buses() {
    var ctx = ac(); if (!ctx) return null;
    if (!BUS) {
      BUS = { amb: ctx.createGain(), mus: ctx.createGain() };
      BUS.amb.gain.value = 0; BUS.mus.gain.value = 0;
      BUS.amb.connect(out()); BUS.mus.connect(out());
    }
    return BUS;
  }
  function noiseBuffer(ctx, secs, brown) {
    var b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * secs), ctx.sampleRate);
    var d = b.getChannelData(0), last = 0;
    for (var i = 0; i < d.length; i++) {
      var w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }
  var AMB = null;
  function ambStart() {
    if (!SND || AMB) return;
    var ctx = ac(), b = buses(); if (!ctx || !b) return;
    try {
      AMB = { nodes: [], timer: 0, lfo: null, nextClack: ctx.currentTime + 0.1, nextEvent: ctx.currentTime + 2.2 };
      /* 1. 機器低頻嗡嗡聲 */
      [[55, "sine", 0.16], [110.4, "sawtooth", 0.05], [165.3, "sawtooth", 0.02]].forEach(function (h) {
        var o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = h[1]; o.frequency.value = h[0]; lp.type = "lowpass"; lp.frequency.value = 240; g.gain.value = h[2];
        o.connect(lp); lp.connect(g); g.connect(b.amb); o.start(); AMB.nodes.push(o);
      });
      /* 2. 通風與空調氣流 */
      var air = ctx.createBufferSource(); air.buffer = noiseBuffer(ctx, 3, true); air.loop = true;
      var lp2 = ctx.createBiquadFilter(); lp2.type = "lowpass"; lp2.frequency.value = 650;
      var ga = ctx.createGain(); ga.gain.value = 0.30;
      air.connect(lp2); lp2.connect(ga); ga.connect(b.amb); air.start(); AMB.nodes.push(air);
      /* 3. 輸送帶皮帶摩擦：帶通雜訊 + 滾輪節奏起伏 */
      var belt = ctx.createBufferSource(); belt.buffer = noiseBuffer(ctx, 2, false); belt.loop = true;
      var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 300; bp.Q.value = 1.1;
      var gb = ctx.createGain(); gb.gain.value = 0.10;
      var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 8; lg.gain.value = 0.07;
      lfo.connect(lg); lg.connect(gb.gain);
      belt.connect(bp); bp.connect(gb); gb.connect(b.amb); belt.start(); lfo.start();
      AMB.nodes.push(belt, lfo); AMB.lfo = lfo;
      b.amb.gain.cancelScheduledValues(ctx.currentTime);
      b.amb.gain.setTargetAtTime(0.85, ctx.currentTime, 0.35);
      AMB.timer = setInterval(ambTick, 50);
    } catch (e) { AMB = null; }
  }
  function ambTick() {
    if (!AMB || !AC) return;
    var now = AC.currentTime;
    var S = st(), p = S.phase === "run" ? S.progress : 0;
    var rate = 5 + 8 * p;                     /* 滾輪喀喀聲隨輸送帶加速 */
    if (AMB.lfo) AMB.lfo.frequency.setTargetAtTime(7 + 9 * p, now, 0.3);
    while (AMB.nextClack < now + 0.15) {
      var d = Math.max(0, AMB.nextClack - now);
      noiseHit({ dur: 0.028, freq: 1500 + Math.random() * 700, q: 5, vol: 0.10, delay: d, dest: BUS.amb });
      if (Math.random() < 0.25) tone({ freq: 95, dur: 0.05, type: "square", vol: 0.04, delay: d, dest: BUS.amb });
      AMB.nextClack += (1 / rate) * (0.85 + Math.random() * 0.3);
    }
    if (now > AMB.nextEvent) {
      var r = Math.random();
      if (r < 0.35) noiseHit({ dur: 0.55, freq: 5600, fslide: 2400, ftype: "highpass", vol: 0.12, dest: BUS.amb });         /* 遠處氣壓閥 */
      else if (r < 0.6) { tone({ freq: 210, slideTo: 150, dur: 0.22, type: "square", vol: 0.06, dest: BUS.amb }); noiseHit({ dur: 0.12, freq: 900, q: 2, vol: 0.10, dest: BUS.amb }); } /* 金屬碰撞 */
      else if (r < 0.8) { tone({ freq: 1975, dur: 0.07, type: "square", vol: 0.025, dest: BUS.amb }); tone({ freq: 1975, dur: 0.07, type: "square", vol: 0.025, delay: 0.16, dest: BUS.amb }); } /* 機台嗶嗶 */
      else noiseHit({ dur: 0.9, freq: 180, fslide: 90, ftype: "lowpass", vol: 0.16, dest: BUS.amb });                       /* 壓縮機啟動 */
      AMB.nextEvent = now + 3 + Math.random() * 4.5;
    }
  }
  function ambStop() {
    if (!AMB || !AC) { AMB = null; return; }
    var a = AMB; AMB = null;
    clearInterval(a.timer);
    try { BUS.amb.gain.cancelScheduledValues(AC.currentTime); BUS.amb.gain.setTargetAtTime(0, AC.currentTime, 0.2); } catch (e) {}
    setTimeout(function () { a.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} }); }, 900);
  }

  /* 配樂：小調電子節奏，輸送帶越快拍子越快；最後 10 秒衝刺 */
  var MUS = null;
  function midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  var PROG = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]];
  function bpm() {
    var S = st(); if (S.phase !== "run") return 118;
    return S.timeLeft <= 10 ? 172 : 118 + 34 * S.progress;
  }
  function musStart() {
    if (!SND || MUS) return;
    var ctx = ac(), b = buses(); if (!ctx || !b) return;
    MUS = { step: 0, next: ctx.currentTime + 0.06, timer: setInterval(musTick, 25) };
    b.mus.gain.cancelScheduledValues(ctx.currentTime);
    b.mus.gain.setTargetAtTime(0.55, ctx.currentTime, 0.2);
  }
  function musTick() {
    if (!MUS || !AC) return;
    while (MUS.next < AC.currentTime + 0.12) {
      musStep(MUS.step, Math.max(0, MUS.next - AC.currentTime));
      MUS.next += 60 / bpm() / 4;
      MUS.step++;
    }
  }
  function musStep(i, d) {
    var M = BUS.mus, s16 = i % 16, ch = PROG[Math.floor(i / 16) % 4];
    var S = st(), rush = S.phase === "run" && S.timeLeft <= 10;
    if (s16 % 4 === 0) { tone({ freq: 150, slideTo: 45, dur: 0.16, type: "sine", vol: 0.9, delay: d, dest: M }); }
    if (s16 % 2 === 1) noiseHit({ dur: 0.025, freq: 9000, ftype: "highpass", vol: rush ? 0.16 : 0.10, delay: d, dest: M });
    if (s16 === 4 || s16 === 12) noiseHit({ dur: 0.09, freq: 1600, q: 1.2, vol: 0.40, delay: d, dest: M });
    if (s16 % 2 === 0) tone({ freq: midi(ch[0] - 24 + (s16 % 8 === 6 ? 12 : 0)), dur: 0.13, type: "triangle", vol: 0.42, delay: d, dest: M });
    if ([0, 3, 6, 10, 12, 14].indexOf(s16) >= 0) tone({ freq: midi(ch[(s16 >> 1) % 3] + 12), dur: 0.09, type: "square", vol: 0.07, delay: d, dest: M });
    if (rush && s16 % 4 === 2) tone({ freq: midi(ch[2] + 24), dur: 0.06, type: "square", vol: 0.06, delay: d, dest: M });
  }
  function musStop() {
    if (!MUS) return;
    clearInterval(MUS.timer); MUS = null;
    try { BUS.mus.gain.cancelScheduledValues(AC.currentTime); BUS.mus.gain.setTargetAtTime(0, AC.currentTime, 0.12); } catch (e) {}
  }
  /* 最後 10 秒：每秒滴答 + 心跳，最後 3 秒高音警示 */
  function sndLastSeconds(sec) {
    if (sec > 3) {
      noiseHit({ dur: 0.03, freq: 3000, q: 6, vol: 0.45 });
      tone({ freq: 70, slideTo: 45, dur: 0.12, type: "sine", vol: 0.55 });
      tone({ freq: 70, slideTo: 45, dur: 0.12, type: "sine", vol: 0.40, delay: 0.16 });
    } else {
      tone({ freq: 1568, dur: 0.12, type: "square", vol: 0.22 });
      tone({ freq: 1568, dur: 0.12, type: "square", vol: 0.16, delay: 0.16 });
      vib(25);
    }
  }

  /* 2026-12-22：new voices for the steel line */
  /* 冷凍碎冰炸開：脆裂聲、玻璃般的碎片、低頻悶響 */
  function shatter(v) { v = v || 1; noiseHit({ dur: 0.05, freq: 7000, ftype: "highpass", vol: 0.55 * v }); noiseHit({ dur: 0.34, freq: 5200, fslide: 1400, q: 0.6, vol: 0.34 * v }); thump(0.5 * v, 120, 0.2); for (var i = 0; i < 9; i++) tone({ freq: 2200 + Math.random() * 4200, dur: 0.05 + Math.random() * 0.12, type: "sine", vol: 0.07 * v, delay: 0.02 + Math.random() * 0.26 }); }
  /* 金屬扣合：短促的高頻鋼材共振 */
  function ting(v) { [2130, 3480, 5210].forEach(function (f, i) { tone({ freq: f * (0.98 + Math.random() * 0.04), dur: 0.5 - i * 0.12, type: "sine", vol: (v || 0.1) / (i + 1), attack: 0.002 }); }); }
  /* 蒸氣噴發 */
  function steam(d) { noiseHit({ dur: d || 0.5, freq: 3800, fslide: 1500, ftype: "highpass", vol: 0.24 }); }
  /* 檢測光掃過 */
  function scan() { tone({ freq: 1900, slideTo: 2500, dur: 0.05, type: "sine", vol: 0.05 }); }

  document.addEventListener('pointerdown', function () { if (SND) ac(); }, { passive: true }); document.addEventListener('keydown', function () { if (SND) ac(); });
  return { get on() { return SND; }, set on(v) { SND = v; }, tone, noiseHit, servo, pneu, clunk, hiss, beep, thump, vib, sndCatchDefect, sndCombo, sndBinDrop, sndGoodShip, sndWrong, sndMiss, sndPause, sndResume, sndTick, sndTimeUp, sndStamp, sndLastSeconds, ambStart, ambStop, musStart, musStop, shatter, ting, steam, scan };
}
