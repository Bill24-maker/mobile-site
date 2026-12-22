// Sound effects and music of game D, synthesised, no files. The eight original sounds and the music
// are unchanged; charge, blast, land, hop and firework are new for the entrance.
export const SFX = (function(){
  var actx = null, master = null, enabled = true;

  function ac(){
    if (!actx){
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      var comp = actx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 8;
      comp.attack.value = 0.003; comp.release.value = 0.24;
      master = actx.createGain();
      master.gain.value = 0.6;
      master.connect(comp);
      comp.connect(actx.destination);
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  /* 第一次互動就先解鎖（即使當下沒播音效，之後的音效才不會被瀏覽器擋下） */
  ['pointerdown','touchstart','keydown'].forEach(function(ev){
    window.addEventListener(ev, function(){ if (enabled) ac(); }, { passive:true });
  });

  function tone(o){
    if (!actx) return;
    var t0 = actx.currentTime + (o.t || 0);
    var d = o.d || 0.2;
    var osc = actx.createOscillator(), g = actx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(o.f, 1), t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(o.f2, 1), t0 + d);
    var v = o.v || 0.2;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + d + 0.05);
  }
  /* 鈴聲：基音＋泛音，夢幻閃亮 */
  function bell(f, t, d, v){
    tone({ f:f, t:t, d:d, type:'sine', v:v });
    tone({ f:f * 2, t:t, d:d * 0.55, type:'sine', v:v * 0.32 });
    tone({ f:f * 3.01, t:t, d:d * 0.28, type:'sine', v:v * 0.1 });
  }
  /* 微風／衝擊用的短噪聲（掃頻帶通） */
  function whoosh(t, d, v, f1, f2){
    if (!actx) return;
    var t0 = actx.currentTime + t;
    var len = Math.max(1, Math.floor(actx.sampleRate * d));
    var buf = actx.createBuffer(1, len, actx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = actx.createBufferSource(); src.buffer = buf;
    var bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(f1, t0);
    bp.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    var g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + d * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + d + 0.05);
  }
  function arp(notes, step, t, d, v, type){
    notes.forEach(function(f, i){ tone({ f:f, t:(t || 0) + i * step, d:d, v:v, type:type || 'triangle' }); });
  }
  function sparkle(t, n, base){
    for (var i = 0; i < n; i++){
      bell(base * (1 + Math.random() * 0.9), t + Math.random() * 0.55, 0.35, 0.05 + Math.random() * 0.05);
    }
  }

  var SOUNDS = {
      /* 登場前的蓄力：低頻升起，越來越急的心跳 */
      charge: function(){
        tone({ f:46, f2:130, d:1.0, type:'sine', v:0.42 });
        tone({ f:92, f2:520, d:1.0, type:'sawtooth', v:0.05 });
        whoosh(0, 1.0, 0.2, 180, 4200);
        [0, 0.26, 0.48, 0.66, 0.8, 0.9].forEach(function(t){ tone({ f:120, f2:52, t:t, d:0.12, type:'sine', v:0.34 }); });
      },
      /* 爆發：重低音、液體潑開、碎亮片 */
      blast: function(){
        tone({ f:150, f2:30, d:0.9, type:'sine', v:0.85 });
        tone({ f:70, f2:26, d:1.3, type:'triangle', v:0.5 });
        whoosh(0, 0.16, 0.9, 5200, 900); whoosh(0.02, 0.9, 0.5, 2400, 160); whoosh(0.12, 0.5, 0.22, 700, 2600);
        for (var i = 0; i < 12; i++) tone({ f:300 + Math.random() * 700, f2:120 + Math.random() * 300, t:0.05 + Math.random() * 0.4, d:0.07, type:'sine', v:0.12 });
        sparkle(0.12, 12, 2200);
      },
      land: function(){ tone({ f:210, f2:70, d:0.16, type:'sine', v:0.42 }); whoosh(0, 0.18, 0.12, 900, 300); },
      hop: function(){ tone({ f:360, f2:620, d:0.09, type:'sine', v:0.1 }); },
      firework: function(){ tone({ f:90, f2:36, d:0.5, type:'sine', v:0.3 }); whoosh(0, 0.5, 0.2, 1800, 260); sparkle(0.05, 5, 2400); },
    /* 按鈕點擊：短促可愛的雙音 blip */
    button: function(){
      tone({ f:1180, f2:1560, d:0.09, type:'triangle', v:0.22 });
      bell(1760, 0.045, 0.16, 0.1);
    },
    /* 點店家：彈跳啵一聲＋迎賓小鈴鐺 */
    shop: function(){
      tone({ f:420, f2:940, d:0.16, type:'sine', v:0.3 });
      tone({ f:840, f2:1320, t:0.07, d:0.14, type:'triangle', v:0.14 });
      bell(1318, 0.1, 0.3, 0.13);
      bell(1568, 0.19, 0.4, 0.13);
    },
    /* 答對：大調琶音上行＋亮晶晶尾巴 */
    correct: function(){
      arp([523.25, 659.25, 783.99, 1046.5], 0.085, 0, 0.3, 0.24, 'triangle');
      bell(1318.5, 0.34, 0.55, 0.18);
      bell(1568, 0.42, 0.6, 0.12);
      sparkle(0.3, 4, 1800);
    },
    /* 答錯：軟軟的下行三音，不刺耳、帶一點委屈 */
    wrong: function(){
      tone({ f:392, f2:370, d:0.2, type:'triangle', v:0.2 });
      tone({ f:329.63, f2:311, t:0.14, d:0.2, type:'triangle', v:0.2 });
      tone({ f:261.63, f2:233, t:0.28, d:0.34, type:'sine', v:0.22 });
    },
    /* 微生物跳出來：彈簧 boing＋泡泡連響 */
    pop: function(){
      tone({ f:170, f2:1180, d:0.34, type:'sine', v:0.32 });
      tone({ f:320, f2:880, t:0.05, d:0.28, type:'triangle', v:0.12 });
      [880, 1174, 1568].forEach(function(f, i){
        tone({ f:f, t:0.1 + i * 0.09, d:0.08, type:'sine', v:0.13 });
      });
      bell(2093, 0.3, 0.35, 0.09);
    },
    /* 寶物全屏登場：豎琴滑音衝上去＋和弦光暈＋星光灑落 */
    reveal: function(){
      whoosh(0, 0.5, 0.1, 500, 3600);
      arp([523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568], 0.055, 0.02, 0.34, 0.15, 'sine');
      [523.25, 659.25, 783.99, 1046.5].forEach(function(f){
        tone({ f:f, t:0.52, d:0.95, type:'triangle', v:0.07 });
      });
      bell(2093, 0.52, 0.9, 0.16);
      bell(2637, 0.66, 0.8, 0.1);
      sparkle(0.5, 7, 2100);
    },
    /* 收進圖鑑：飛入的咻聲＋蓋章落定＋收藏鈴 */
    dex: function(){
      whoosh(0, 0.28, 0.14, 900, 2600);
      bell(1318.5, 0.24, 0.5, 0.2);
      tone({ f:196, f2:82, t:0.26, d:0.16, type:'sine', v:0.3 });
      arp([783.99, 987.77, 1174.66], 0.07, 0.34, 0.28, 0.14, 'triangle');
      bell(1760, 0.55, 0.5, 0.1);
    },
    /* 五隻收齊結算：完整慶祝號角＋灑花星光，約 2.6 秒 */
    complete: function(){
      [523.25, 659.25, 783.99].forEach(function(f){ tone({ f:f, d:0.35, type:'triangle', v:0.12 }); });
      var mel = [523.25, 523.25, 523.25, 659.25, 783.99, 1046.5];
      var times = [0.05, 0.22, 0.39, 0.56, 0.78, 1.05];
      mel.forEach(function(f, i){ tone({ f:f, t:times[i], d:0.32, type:'square', v:0.055 }); tone({ f:f, t:times[i], d:0.32, type:'triangle', v:0.16 }); });
      bell(1318.5, 1.05, 0.7, 0.16);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function(f){
        tone({ f:f, t:1.42, d:1.15, type:'triangle', v:0.085 });
      });
      bell(1568, 1.42, 1.1, 0.17);
      bell(2093, 1.58, 0.9, 0.12);
      arp([1046.5, 1174.66, 1318.5, 1568, 1760, 2093], 0.07, 1.42, 0.4, 0.09, 'sine');
      sparkle(1.4, 9, 2000);
      whoosh(1.42, 0.7, 0.06, 700, 3200);
    }
  };

  return {
    play: function(name){
      if (!enabled || !SOUNDS[name]) return;
      if (!ac()) return;
      try { SOUNDS[name](); } catch (e) { /* 音效失敗不影響遊戲 */ }
    },
    setEnabled: function(v){
      enabled = !!v;
      if (enabled) ac();
    },
    isEnabled: function(){ return enabled; },
    ctx: function(){ return ac(); },
    out: function(){ return master; }
  };
})();

/* ================= 背景音樂與環境音（Claude 版移植，Web Audio 即時合成） =================
   音樂盒小曲（C 大調五聲音階）＋小鎮微風與不定時鳥叫。
   收集越多隻，配樂越熱鬧：1 隻加低音，3 隻加沙鈴，5 隻全收齊加快節奏。
   全屏登場與結算時配樂自動壓低，讓音效更清楚；切到別的分頁時自動暫停。 */
export const BGM = (function(){
  var c = null, musBus = null, ambBus = null, noiseBuf = null, wind = null;
  var playing = false, timer = 0, step = 0, next = 0, birdNext = 0, level = 0;
  var MEL = [72,76,79,76,81,79,76,74, 72,74,76,79,76,74,72,-1,
             79,81,84,81,79,76,79,81, 76,74,72,74,76,72,67,-1];
  var BASS = [48,55,52,55,45,52,48,55];
  function hz(m){ return 440 * Math.pow(2, (m - 69) / 12); }
  function init(){
    if (c) return true;
    c = SFX.ctx(); if (!c) return false;
    var out = SFX.out();
    musBus = c.createGain(); musBus.gain.value = 0; musBus.connect(out);
    ambBus = c.createGain(); ambBus.gain.value = 0; ambBus.connect(out);
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    var d = noiseBuf.getChannelData(0), last = 0;
    for (var i = 0; i < d.length; i++){ var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    return true;
  }
  function note(f, t, d, type, v, bus, to){
    try {
      var o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.05);
    } catch (e) {}
  }
  function shaker(t){
    try {
      var s = c.createBufferSource(); s.buffer = noiseBuf;
      var f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6500;
      var g = c.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      s.connect(f); f.connect(g); g.connect(musBus); s.start(t, Math.random()); s.stop(t + 0.06);
    } catch (e) {}
  }
  function tick(){
    if (!playing) return;
    var bpm = level >= 5 ? 112 : 96, dur = 60 / bpm / 2;
    while (next < c.currentTime + 0.15){
      var i = step % MEL.length;
      if (MEL[i] > 0){
        note(hz(MEL[i]), next, 0.55, 'sine', 0.13, musBus);
        note(hz(MEL[i]) * 2, next, 0.22, 'triangle', 0.035, musBus);
      }
      if (level >= 1 && step % 4 === 0) note(hz(BASS[(step / 4 | 0) % BASS.length]), next, 0.7, 'triangle', 0.11, musBus);
      if (level >= 3 && step % 2 === 1) shaker(next);
      next += dur; step++;
    }
    if (c.currentTime > birdNext){
      var base = 2600 + Math.random() * 1400, n = 2 + (Math.random() * 3 | 0);
      for (var k = 0; k < n; k++) note(base, c.currentTime + k * 0.13, 0.09, 'sine', 0.04, ambBus, base * 1.35);
      birdNext = c.currentTime + 2.5 + Math.random() * 5;
    }
  }
  function start(){
    if (playing || !SFX.isEnabled() || document.hidden) return;
    if (!init()) return;
    if (!wind){
      try {
        wind = c.createBufferSource(); wind.buffer = noiseBuf; wind.loop = true;
        var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
        var g = c.createGain(); g.gain.value = 0.14;
        wind.connect(lp); lp.connect(g); g.connect(ambBus); wind.start();
      } catch (e) { wind = null; }
    }
    playing = true;
    musBus.gain.cancelScheduledValues(c.currentTime);
    ambBus.gain.cancelScheduledValues(c.currentTime);
    musBus.gain.setTargetAtTime(0.6, c.currentTime, 0.5);
    ambBus.gain.setTargetAtTime(0.7, c.currentTime, 0.5);
    next = c.currentTime + 0.1; birdNext = c.currentTime + 1.5;
    clearInterval(timer); timer = setInterval(tick, 40);
  }
  function stop(){
    playing = false; clearInterval(timer);
    if (c){
      musBus.gain.cancelScheduledValues(c.currentTime);
      ambBus.gain.cancelScheduledValues(c.currentTime);
      musBus.gain.setTargetAtTime(0, c.currentTime, 0.12);
      ambBus.gain.setTargetAtTime(0, c.currentTime, 0.12);
    }
  }
  return {
    start: start,
    stop: stop,
    setLevel: function(n){ level = n; },
    duck: function(sec){
      if (!playing || !c) return;
      musBus.gain.cancelScheduledValues(c.currentTime);
      musBus.gain.setTargetAtTime(0.1, c.currentTime, 0.05);
      musBus.gain.setTargetAtTime(0.6, c.currentTime + (sec || 2.5), 0.4);
    }
  };
})();
