/* 東海食科手機版首頁互動：選單、捲動進場、影像膠卷、終端機新聞、首屏 3D 加工產線。
   所有動畫離開畫面或切到背景就停；開啟「減少動態效果」時只顯示靜態畫面。 */
(function () {
  'use strict';
  var d = document, root = d.documentElement, body = d.body;
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var conn = navigator.connection || {}, cores = navigator.hardwareConcurrency || 8, mem = navigator.deviceMemory || 8;
  var lite = reduce || conn.saveData || /2g/.test(conn.effectiveType || '') || (cores <= 4 && mem <= 3);
  if (lite) root.classList.add('lite');
  var hasIO = 'IntersectionObserver' in window;
  window.THU_READY = true;

  /* ── 選單 ── */
  var menu = $('#menu'), mbtn = $('#mbtn'), mt;
  $$('.menu-l li').forEach(function (li, i) { li.style.setProperty('--i', i); });
  function setMenu(open) {
    clearTimeout(mt);
    if (open) { menu.hidden = false; void menu.offsetHeight; body.classList.add('mo'); body.style.overflow = 'hidden'; }
    else { body.classList.remove('mo'); body.style.overflow = ''; mt = setTimeout(function () { menu.hidden = true; }, reduce ? 0 : 520); }
    mbtn.setAttribute('aria-expanded', String(open)); $('.mbtn-t', mbtn).textContent = open ? '關閉' : '選單';
  }
  mbtn.addEventListener('click', function () { setMenu(!body.classList.contains('mo')); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('mo')) { setMenu(false); mbtn.focus(); } });

  /* ── 數字計數 ── */
  function count(el) {
    var n = +el.dataset.n, big = n > 999, dur = big ? 1300 : 700, t0 = 0;
    if (reduce || el._c) return; el._c = 1;
    function f(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = Math.round(n * e).toLocaleString('en-US'); if (p < 1) requestAnimationFrame(f); }
    el.textContent = '0'; requestAnimationFrame(f);
  }

  /* 橫向揭示的標題：包一層內框來裁切，觀察外框才量得到位置 */
  $$('.meta[data-rv],h3[data-rv],h4[data-rv],.prize[data-rv],.es-n[data-rv]').forEach(function (el) { var w = d.createElement('span'); w.className = 'cw'; while (el.firstChild) w.appendChild(el.firstChild); el.appendChild(w); });

  /* ── 捲動進場：進入畫面播一次 ── */
  function show(el) { el.classList.add('on'); $$('[data-n]', el).forEach(count); }
  var rv = $$('[data-rv],.rv,#chapel');
  if (!hasIO) rv.forEach(show);
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    rv.forEach(function (e) { io.observe(e); });
  }

  /* ── 目前區塊：頂列、底部列、選單同步 ── */
  var secs = $$('section[data-no]'), here = $('#here'), prog = $('#prog'), dock = $$('.dock a'), items = $$('.mn'), cur = null, tick = 0;
  function onScroll() {
    tick = 0; var y = scrollY, h = root.scrollHeight - innerHeight, m = y + innerHeight * 0.4, s = null;
    prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    for (var i = 0; i < secs.length; i++) if (secs[i].offsetTop <= m) s = secs[i];
    if (s !== cur) {
      cur = s; here.classList.remove('on');
      setTimeout(function () { if (!cur) return; here.innerHTML = '<b>' + cur.dataset.no + '</b>' + cur.dataset.t; here.classList.add('on'); }, 140);
      var id = s ? '#' + s.id : '';
      dock.concat(items).forEach(function (a) { var on = a.getAttribute('href') === id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
  }
  addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(onScroll); }, { passive: true });
  addEventListener('resize', onScroll); onScroll();

  /* ── 獲獎影片：靜音自動播放 ── */
  var vid = $('#award-video'), snd = $('#snd');
  function playV() { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
  if (vid && hasIO) new IntersectionObserver(function (es) { if (es[0].isIntersecting && !reduce) playV(); else vid.pause(); }, { threshold: 0.35 }).observe(vid);
  if (snd) snd.addEventListener('click', function () { vid.muted = !vid.muted; snd.setAttribute('aria-pressed', String(!vid.muted)); snd.textContent = vid.muted ? '開啟聲音' : '關閉聲音'; if (!vid.muted) playV(); });

  /* ── 影像膠卷：自動緩慢移動，可用手指左右撥 ── */
  var films = $$('.film').map(function (el) {
    var inn = $('.film-in', el), set = [].slice.call(inn.children), f = { el: el, inn: inn, dir: +el.dataset.dir, x: 0, v: 0, on: false, drag: false, w: 0 };
    set.forEach(function (n) { var c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); var im = $('img', c); if (im) im.alt = ''; inn.appendChild(c); });
    f.measure = function () { f.w = inn.children[set.length].offsetLeft - inn.children[0].offsetLeft; if (f.dir < 0 && !f.x) f.x = -f.w * 0.5; };
    var px = 0, pt = 0;
    el.addEventListener('pointerdown', function (e) { f.drag = true; px = e.clientX; pt = e.timeStamp; f.v = 0; });
    el.addEventListener('pointermove', function (e) { if (!f.drag) return; var dx = e.clientX - px, dt = Math.max(1, e.timeStamp - pt); f.x += dx; f.v = f.v * 0.4 + (dx / dt) * 1000 * 0.6; px = e.clientX; pt = e.timeStamp; if (e.pointerType === 'mouse') el.setPointerCapture(e.pointerId); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { el.addEventListener(n, function () { f.drag = false; }); });
    el.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') f.v = 520; else if (e.key === 'ArrowRight') f.v = -520; });
    if (hasIO) new IntersectionObserver(function (es) { f.on = es[0].isIntersecting; if (f.on) { f.measure(); start(); } }).observe(el);
    return f;
  });
  var last = 0, running = false;
  function start() { if (!running) { running = true; last = 0; requestAnimationFrame(loop); } }
  function loop(t) {
    var any = false, dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
    films.forEach(function (f) {
      if (!f.on || !f.w) return; any = true;
      if (!f.drag) { var base = reduce ? 0 : -26 * f.dir; f.v += (base - f.v) * Math.min(1, dt * 2.2); f.x += f.v * dt; }
      if (f.x <= -f.w) f.x += f.w; if (f.x > 0) f.x -= f.w;
      f.inn.style.transform = 'translate3d(' + (f.x + 20).toFixed(2) + 'px,0,0)';
    });
    if (any && !d.hidden) requestAnimationFrame(loop); else running = false;
  }
  d.addEventListener('visibilitychange', function () { if (!d.hidden) start(); });

  /* ── 頁尾：路思義教堂的直紋曲面線稿 ── */
  (function () {
    var s = $('#chapel'); if (!s) return; var h = '', cx = 200, yb = 232, yt = 26, k, i;
    function p(dv, dl) { h += '<path pathLength="1" style="transition-delay:' + dl.toFixed(2) + 's" d="' + dv + '"/>'; }
    for (k = -1; k <= 1; k += 2) {
      for (i = 0; i <= 13; i++) { var b = 128 - i * 9.2, t = 11 - i * 0.62; p('M' + (cx + k * b) + ' ' + yb + 'Q' + (cx + k * (t + (b - t) * 0.2)) + ' ' + (yt + 92) + ' ' + (cx + k * t) + ' ' + yt, i * 0.04); }
      for (i = 1; i <= 11; i++) { var y = yb - i * 17.4, u = i / 11.84, a = 128 * Math.pow(1 - u, 1.75) + 11 * u + 6 * (1 - u); p('M' + (cx + k * 8) + ' ' + (y + 5) + 'L' + (cx + k * a) + ' ' + y, 0.4 + i * 0.05); }
    }
    p('M' + cx + ' ' + yb + 'V8M' + (cx - 5) + ' 14H' + (cx + 5), 0.1); p('M20 ' + yb + 'H380', 0);
    s.innerHTML = h;
  })();

  /* ── 進場特效：無人機衝破玻璃。播完、點一下、按 Esc 或 2.6 秒內載不完，都會回到首頁 ── */
  var introEnd = (function () {
    var box = $('#intro'), h = d.documentElement; if (!box || !window.THU_INTRO) return Promise.resolve();
    return new Promise(function (ok) {
      var over = false, play = null, hold = 0;
      function open() { h.classList.remove('intro'); }
      function end(fast) { if (over) return; over = true; clearTimeout(hold); if (play) play.stop(); open(); box.classList.toggle('bye', !!fast); removeEventListener('keydown', key); setTimeout(function () { h.classList.remove('intro-on'); box.remove(); ok(); }, fast ? 240 : 0); }
      function key(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' || e.key === 'Tab') end(true); }
      box.addEventListener('click', function () { end(true); }); box.addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false }); addEventListener('keydown', key);
      hold = setTimeout(function () { end(true); }, 2600);
      window.THU_INTRO.then(function (m) { return over ? null : m.mount(box, { dead: function () { return over; }, onOpen: open, onHit: function () { h.classList.add('hit'); setTimeout(function () { h.classList.remove('hit'); }, 420); } }); }).then(function (p) {
        if (!p) return; if (over) { p.stop(); return; } play = p; clearTimeout(hold); try { localStorage.setItem('thu-intro', new Date().toDateString()); } catch (e) { /* private mode */ }
        hold = setTimeout(function () { end(true); }, 9000); box.classList.add('playing'); p.play().then(function () { end(false); });
      }).catch(function () { end(true); });
    });
  })();

  /* ── 首屏 3D 加工產線：頁面載入後才下載，先顯示同款靜態圖 ── */
  (function () {
    var host = $('#line'); if (!host || lite) return;
    var ok = false; try { var c = d.createElement('canvas'); ok = !!(c.getContext('webgl2')); } catch (e) {}
    if (!ok) return;
    function go() { import('./line3d.js').then(function (m) { m.mount(host); requestAnimationFrame(function () { requestAnimationFrame(function () { host.classList.add('live'); }); }); }).catch(function () {}); }
    function idle() { if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1200 }); else setTimeout(go, 300); }
    introEnd.then(function () { if (d.readyState === 'complete') idle(); else addEventListener('load', idle); });
  })();

  /* ── 終端機背景字雨 ── */
  (function () {
    var c = $('#matrix-rain'); if (!c || lite) return; var x = c.getContext('2d'), on = false, tm = 0, fs = 12, drops = [];
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789アイウエオカキクケコ@#$%&*';
    function size() { c.width = c.offsetWidth; c.height = c.offsetHeight; drops = []; for (var i = 0; i < c.width / fs; i++) drops.push(Math.random() * 20 | 0); }
    function draw() {
      x.fillStyle = 'rgba(6,15,30,.09)'; x.fillRect(0, 0, c.width, c.height); x.font = fs + 'px monospace';
      drops.forEach(function (y, i) { x.fillStyle = 'rgba(201,162,39,' + (Math.random() * 0.6 + 0.15) + ')'; x.fillText(chars[Math.random() * chars.length | 0], i * fs, y * fs); drops[i] = y * fs > c.height && Math.random() > 0.975 ? 0 : y + 1; });
    }
    function sync() { var go = on && !d.hidden; if (go && !tm) tm = setInterval(draw, 60); else if (!go && tm) { clearInterval(tm); tm = 0; } }
    size(); addEventListener('resize', size); d.addEventListener('visibilitychange', sync);
    if (hasIO) new IntersectionObserver(function (es) { on = es[0].isIntersecting; sync(); }).observe(c);
  })();

  /* ── 終端機新聞跑馬燈：每月更新 data/news-highlights.json 即可 ── */
  (function () {
    var box = $('#terminal-lines'), win = box && box.closest('.terminal-body'); if (!box) return;
    var SPEED = 1.3; // 1 = original pace, 1.3 = 30% faster
    var visible = !hasIO, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, pace = function (ms) { return sleep(ms / SPEED); };
    async function ready() { while (!visible || d.hidden) await sleep(400); }
    function link(it) {
      var fb = 'https://foodsci.thu.edu.tw/web/news/list.php?desktop=true';
      try {
        var u = new URL(it.url || ('https://foodsci.thu.edu.tw/web/news/detail.php?cid=' + (it.cid || '') + '&id=' + it.id + '&desktop=true'));
        if (/(^|\.)foodsci\.thu\.edu\.tw$/i.test(u.hostname)) { u.searchParams.set('desktop','true'); return u.toString(); }
        return /(^|\.)thu\.edu\.tw$/i.test(u.hostname) ? u.toString() : fb;
      } catch (e) { return fb; }
    }
    var good = function (it) { return it && it.id && Array.isArray(it.highlight) && it.highlight.length; };
    async function load() {
      try {
        var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 5000);
        var r = await fetch('data/news-highlights.json?t=' + Math.floor(Date.now() / 600000), { cache: 'no-store', signal: ctl.signal }); clearTimeout(t);
        if (r.ok) { var j = await r.json(); if (j && Array.isArray(j.items) && j.items.filter(good).length > 1) return j; }
      } catch (e) {}
      return window.NEWS_FALLBACK;
    }
    function trim() { var g = 0; while (box.offsetHeight > win.clientHeight - 36 && box.firstChild && g++ < 40) box.removeChild(box.firstChild); }
    async function run() {
      var data = await load(), items = data.items.filter(good), k = 0;
      for (;;) {
        await ready();
        var it = items[k % items.length], text = String(it.highlight[0]), line = d.createElement('div'), a = d.createElement('a'), p = d.createElement('span');
        line.className = 'news-hl t-new c' + (k % 3); k++;
        a.target = '_blank'; a.rel = 'noopener noreferrer'; a.href = link(it); a.setAttribute('aria-label', text + '，點一下閱讀全文');
        p.className = 'prompt'; p.textContent = '▸'; line.appendChild(p); line.appendChild(a); box.appendChild(line); trim();
        if (reduce) a.textContent = text;
        else {
          var s = d.createElement('span'), c = d.createElement('span'); c.className = 't-cursor'; c.textContent = '█'; a.appendChild(s); a.appendChild(c);
          for (var ch of text) { await ready(); s.textContent += ch; await pace(/[，。、；：]/.test(ch) ? 52 : 10 + Math.random() * 14); }
          await pace(120); c.remove();
        }
        await pace(reduce ? 4000 : 450);
      }
    }
    if (hasIO) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.05 }).observe(win);
    run();
  })();
})();
