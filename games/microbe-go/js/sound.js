/* Microbe GO：音效與配樂（Web Audio 即時合成，不下載任何音檔）
 * - 小鎮環境音：微風、遠處鳥叫
 * - 配樂：音樂盒風格的五聲音階小曲，循環播放
 * - 音效：點店家「啵」、答對叮叮叮、答錯「啵嗡」、收集時鼓聲加號角、星星閃光
 * 瀏覽器規定要使用者先點一下才會出聲，第一次點畫面時才啟動。
 */
window.MicrobeSound = (function () {
  var AC = null, master = null, musBus = null, ambBus = null, noiseBuf = null;
  var on = true, started = false, musTimer = 0, ambTimer = 0, musStep = 0, musNext = 0, birdNext = 0;
  var windNode = null;

  function ctx() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      AC = new C();
      var comp = AC.createDynamicsCompressor();
      comp.threshold.value = -12; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
      master = AC.createGain(); master.gain.value = 1.0;
      master.connect(comp); comp.connect(AC.destination);
      musBus = AC.createGain(); musBus.gain.value = 0; musBus.connect(master);
      ambBus = AC.createGain(); ambBus.gain.value = 0; ambBus.connect(master);
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
      var d = noiseBuf.getChannelData(0), last = 0;
      for (var i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = i % 2 ? w : last * 3.5; }
    }
    if (AC.state === "suspended") AC.resume();
    return AC;
  }
  function tone(o) {
    if (!on) return;
    var c = ctx(); if (!c) return;
    try {
      var t = c.currentTime + (o.delay || 0);
      var osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || "sine";
      osc.frequency.setValueAtTime(o.f, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + o.d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.v || 0.2, t + (o.a || 0.005));
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
      osc.connect(g); g.connect(o.bus || master);
      osc.start(t); osc.stop(t + o.d + 0.05);
    } catch (e) {}
  }
  function noise(o) {
    if (!on) return;
    var c = ctx(); if (!c) return;
    try {
      var t = c.currentTime + (o.delay || 0);
      var s = c.createBufferSource(); s.buffer = noiseBuf;
      var f = c.createBiquadFilter(); f.type = o.type || "bandpass"; f.frequency.setValueAtTime(o.f || 3000, t);
      if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.d);
      f.Q.value = o.q || 1;
      var g = c.createGain(); g.gain.setValueAtTime(o.v || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
      s.connect(f); f.connect(g); g.connect(o.bus || master);
      s.start(t, Math.random() * 1.5); s.stop(t + o.d + 0.05);
    } catch (e) {}
  }

  /* ---------- 音樂盒配樂：C 大調五聲音階，約 96 BPM ---------- */
  var MEL = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, -1,
             79, 81, 84, 81, 79, 76, 79, 81, 76, 74, 72, 74, 76, 72, 67, -1];
  var BASS = [48, 55, 52, 55, 45, 52, 48, 55];
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function musTick() {
    if (!AC) return;
    var step = 60 / 96 / 2;
    while (musNext < AC.currentTime + 0.15) {
      var d = Math.max(0, musNext - AC.currentTime), i = musStep % MEL.length;
      if (MEL[i] > 0) {
        tone({ f: hz(MEL[i]), d: 0.55, type: "sine", v: 0.16, delay: d, bus: musBus });
        tone({ f: hz(MEL[i]) * 2, d: 0.25, type: "triangle", v: 0.04, delay: d, bus: musBus });
      }
      if (musStep % 4 === 0) tone({ f: hz(BASS[(musStep / 4 | 0) % BASS.length]), d: 0.7, type: "triangle", v: 0.13, delay: d, bus: musBus });
      if (musStep % 2 === 1) noise({ f: 8000, type: "highpass", d: 0.03, v: 0.025, delay: d, bus: musBus });
      musNext += step; musStep++;
    }
  }
  /* ---------- 小鎮環境音：微風 + 不定時鳥叫 ---------- */
  function bird(delay) {
    var base = 2600 + Math.random() * 1400, n = 2 + (Math.random() * 3 | 0);
    for (var i = 0; i < n; i++) tone({ f: base, to: base * 1.35, d: 0.09, type: "sine", v: 0.05, delay: delay + i * 0.13, bus: ambBus });
  }
  function ambTick() {
    if (!AC) return;
    if (AC.currentTime > birdNext) { bird(0); birdNext = AC.currentTime + 2.5 + Math.random() * 5; }
  }
  function startLoops() {
    var c = ctx(); if (!c || !on) return;
    if (!windNode) {
      try {
        windNode = c.createBufferSource(); windNode.buffer = noiseBuf; windNode.loop = true;
        var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
        var g = c.createGain(); g.gain.value = 0.16;
        windNode.connect(lp); lp.connect(g); g.connect(ambBus); windNode.start();
      } catch (e) { windNode = null; }
    }
    musBus.gain.setTargetAtTime(0.75, c.currentTime, 0.5);
    ambBus.gain.setTargetAtTime(0.8, c.currentTime, 0.5);
    musNext = c.currentTime + 0.1; birdNext = c.currentTime + 1.2;
    clearInterval(musTimer); clearInterval(ambTimer);
    musTimer = setInterval(musTick, 30); ambTimer = setInterval(ambTick, 200);
  }
  function stopLoops() {
    clearInterval(musTimer); clearInterval(ambTimer);
    if (AC) { musBus.gain.setTargetAtTime(0, AC.currentTime, 0.15); ambBus.gain.setTargetAtTime(0, AC.currentTime, 0.15); }
  }

  return {
    unlock: function () { if (started || !on) return; started = true; startLoops(); },
    setOn: function (v) { on = v; if (v) { started = true; startLoops(); } else stopLoops(); },
    isOn: function () { return on; },
    duck: function (sec) {
      if (!AC || !on) return;
      musBus.gain.cancelScheduledValues(AC.currentTime);
      musBus.gain.setTargetAtTime(0.15, AC.currentTime, 0.05);
      musBus.gain.setTargetAtTime(0.75, AC.currentTime + (sec || 2), 0.4);
    },
    /* 點店家：卡通「啵」 */
    pop: function () {
      tone({ f: 420, to: 1250, d: 0.11, type: "sine", v: 0.45 });
      tone({ f: 1250, to: 1700, d: 0.06, type: "triangle", v: 0.18, delay: 0.07 });
      noise({ f: 2200, q: 6, d: 0.04, v: 0.3 });
    },
    /* 答對：叮叮叮往上爬 */
    correct: function () {
      [1047, 1319, 1568, 2093].forEach(function (f, i) { tone({ f: f, d: 0.22, type: "triangle", v: 0.32, delay: i * 0.09 }); });
      tone({ f: 4186, d: 0.4, type: "sine", v: 0.06, delay: 0.3 });
    },
    /* 答錯：彈簧「啵嗡」往下掉 */
    wrong: function () {
      tone({ f: 520, to: 120, d: 0.45, type: "triangle", v: 0.42 });
      tone({ f: 260, to: 70, d: 0.4, type: "square", v: 0.08 });
      try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) {}
    },
    /* 收集：小鼓滾奏 → 號角 → 星星閃光 */
    collect: function () {
      this.duck(3.2);
      for (var i = 0; i < 14; i++) noise({ f: 1800, q: 1.5, d: 0.05, v: 0.12 + i * 0.02, delay: i * 0.045 });
      var t = 0.66;
      tone({ f: 110, to: 40, d: 0.35, type: "sine", v: 0.9, delay: t });
      noise({ f: 900, type: "lowpass", d: 0.2, v: 0.5, delay: t });
      [[523, 659, 784], [659, 784, 1047]].forEach(function (ch, k) {
        ch.forEach(function (f) {
          tone({ f: f, d: k ? 0.9 : 0.22, type: "sawtooth", v: 0.10, delay: t + k * 0.22 });
          tone({ f: f * 2, d: k ? 0.9 : 0.22, type: "square", v: 0.03, delay: t + k * 0.22 });
        });
      });
      for (var s = 0; s < 8; s++) tone({ f: 2000 + Math.random() * 2600, d: 0.18, type: "sine", v: 0.09, delay: t + 0.3 + s * 0.07 });
      try { if (navigator.vibrate) navigator.vibrate([30, 40, 60]); } catch (e) {}
    },
    /* 全部收齊：完整號角曲 */
    finale: function () {
      this.duck(4);
      var seq = [[523, 0], [659, 0.15], [784, 0.3], [1047, 0.45], [784, 0.7], [1047, 0.85]];
      seq.forEach(function (n) { tone({ f: n[0], d: 0.3, type: "sawtooth", v: 0.13, delay: n[1] }); tone({ f: n[0] / 2, d: 0.3, type: "triangle", v: 0.2, delay: n[1] }); });
      [1047, 1319, 1568, 2093].forEach(function (f) { tone({ f: f, d: 1.4, type: "triangle", v: 0.10, delay: 1.0 }); });
      tone({ f: 80, to: 40, d: 0.5, type: "sine", v: 0.9, delay: 1.0 });
    },
    tap: function () { tone({ f: 880, d: 0.06, type: "triangle", v: 0.18 }); }
  };
})();
