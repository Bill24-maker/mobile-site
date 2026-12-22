// Everything written with HTML: bars, buttons, damage numbers, banners and the full-attack title.
const $ = (id) => document.getElementById(id);
export const el = $;
const mmss = (t) => { t = Math.floor(t); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
export { mmss };
const LOW = matchMedia('(max-height:500px) and (min-aspect-ratio:95/100), (max-height:600px) and (max-aspect-ratio:95/100)');
// cut at punctuation, keep every line within n characters, never drop a word
export function phrases(html, n) {
  const len = (s) => s.replace(/<[^>]+>/g, '').length, out = ['']; for (const p of html.split(/(?<=。)/)) { if (len(p) <= n) { out.push(p); continue; } let l = ''; for (const c of p.split(/(?<=[，、；])/)) { if (l && len(l + c) > n) { out.push(l); l = ''; } l += c; } if (l) out.push(l); }
  return out.filter((s) => s.trim());
}

export class Hud {
  constructor(calm) {
    this.calm = calm; this.v = {}; this.nums = $('nums'); this.pool = Array.from({ length: 22 }, () => { const d = document.createElement('b'); this.nums.append(d); return { d, t: 9 }; }); this.ni = 0; this.bt = 0; this.tq = [];
    this.bars = new Map();
  }
  set(k, v, f) { if (this.v[k] !== v) { this.v[k] = v; f(v); } }
  stats(g) {
    const h = g.hero, k = Math.max(0, h.hp / h.maxHp);
    this.set('hp', Math.round(h.hp), (v) => { $('hpText').textContent = v; $('hpFill').style.transform = `scaleX(${k})`; $('hpLag').style.transform = `scaleX(${k})`; $('hud').classList.toggle('low', k < 0.3); });
    this.set('ult', Math.floor(g.meter), (v) => { $('btnUlt').style.setProperty('--k', v / 100); $('ultPct').textContent = v >= 100 ? '可放' : v + '%'; $('btnUlt').classList.toggle('ready', v >= 100); $('btnUlt').setAttribute('aria-disabled', v < 100); });
    for (const [n, cd] of [['fire', 4], ['ice', 6], ['thunder', 5]]) { const b = $('btn' + n[0].toUpperCase() + n.slice(1)), c = g.cd[n]; this.set(n, Math.ceil(c * 20), () => { b.style.setProperty('--k', c / cd); b.classList.toggle('cool', c > 0); b.querySelector('em').textContent = c > 0 ? c.toFixed(1) : ''; if (c <= 0) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }); }
    this.set('time', Math.floor(g.time), (v) => { $('timer').textContent = mmss(v); }); this.set('pos', Math.round(h.x), (v) => { $('trackHero').style.transform = `translateX(${Math.max(0, Math.min(1, v / 204)) * $('track').clientWidth}px)`; });
    const b = g.boss; this.set('boss', b ? Math.ceil(b.hp) : -1, (v) => { $('bossBar').hidden = v < 0; if (b) { const q = Math.max(0, b.hp / b.maxHp); $('bossFill').style.transform = $('bossLag').style.transform = `scaleX(${q})`; } });
    this.set('combo', g.combo > 1 ? g.combo : 0, (v) => { const c = $('combo'); if (!v) { c.classList.remove('on'); return; } c.querySelector('b').textContent = v; c.classList.add('on'); c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); c.classList.toggle('big', v >= 20); });
  }
  bossName(s) { $('bossName').textContent = s; }
  num(x, y, text, cls) { const p = this.pool[this.ni++ % this.pool.length], d = p.d; d.className = ''; d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.setProperty('--dx', (Math.random() * 60 - 30).toFixed(0) + 'px'); void d.offsetWidth; d.className = 'on ' + cls; }
  stage(s) { $('stageText').textContent = s; }
  banner(a, b, cls = '') { const q = $('banner'); q.hidden = false; q.className = ''; q.querySelector('b').textContent = a; q.querySelector('span').textContent = b || ''; void q.offsetWidth; q.className = 'on ' + cls; clearTimeout(this.bt); this.bt = setTimeout(() => { q.hidden = true; }, 2300); }
  wave(n, t) { const q = $('wave'); q.textContent = `第 ${n} 波，共 ${t} 波`; q.classList.remove('on'); void q.offsetWidth; q.classList.add('on'); }
  // a low screen has room for one line above the fighters, or two below them when upright, so the text is shown phrase by phrase
  tip(html) { this.tq.push(...(LOW.matches ? phrases(html.replace('新敵人登場　', ''), innerWidth > innerHeight ? Math.floor((Math.min(620, innerWidth - 124) - 30) / 12.2) : 45) : [html])); if (!this.ta) this.nextTip(); }
  nextTip() { const q = $('toast'); if (!$('banner').hidden) { this.ta = setTimeout(() => this.nextTip(), 300); return; } const h = this.tq.shift(); if (!h) { this.ta = 0; q.classList.remove('on'); return; } q.innerHTML = h; q.classList.add('on'); const stay = LOW.matches ? 1500 + q.textContent.length * 62 : 5200; this.ta = setTimeout(() => { q.classList.remove('on'); this.ta = setTimeout(() => this.nextTip(), LOW.matches ? 240 : 320); }, stay); }
  go(b) { $('go').hidden = !b; }
  hurt() { const q = $('hurt'); q.classList.remove('on'); void q.offsetWidth; q.classList.add('on'); }
  flash(c = '#fff', o = 0.8) { if (this.calm) o *= 0.25; const q = $('flash'); q.style.background = c; q.style.setProperty('--o', o); q.classList.remove('on'); void q.offsetWidth; q.classList.add('on'); }
  cine(b) { document.body.classList.toggle('cine', b); }
  ult(card) { const u = $('ult'); u.className = card.kind; u.querySelector('div').innerHTML = [...card.text].map((c, i) => `<i style="--i:${i}">${c}</i>`).join(''); u.style.setProperty('--n', card.text.length); void u.offsetWidth; u.classList.add('on'); clearTimeout(this.ut); this.ut = setTimeout(() => u.classList.remove('on'), 1750); }
  clear() { this.tq.length = 0; clearTimeout(this.ta); this.ta = 0; $('toast').classList.remove('on'); $('banner').hidden = true; this.go(false); this.cine(false); $('ult').classList.remove('on'); }
}
