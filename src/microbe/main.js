// Game D, Microbe GO：five shops, five questions, five friends. The flow is that of the v1 page.
import { CHARS, ORDER } from './data.js';
import { SFX, BGM } from './audio.js';
import { Town } from './town.js';
import { Show } from './show.js';
import { tex } from './puppet.js';
const $ = (id) => document.getElementById(id), $$ = (s) => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, q = new URLSearchParams(location.search), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let hi = q.get('q') ? q.get('q') === 'hi' : !((navigator.hardwareConcurrency || 4) <= 3 || (navigator.deviceMemory || 4) <= 2), cut = 1;
const dpr = (m) => Math.min(devicePixelRatio || 1, hi ? m : 1.25) * cut, got = {}; let count = 0, town = null, show = null, full = '', busy = false, cur = null, vis = { town: true }, cards = new Set(), pt = 0, skip = false;
const frame = $('town').parentNode, status = $('statusLine'), DEFAULT = status.textContent, toast = $('toast'); let tt = 0;
const say = (m) => { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2600); };

/* album cards */
$('dexCards').innerHTML = ORDER.map((id) => { const c = CHARS[id]; return `<article class="card" id="card-${id}" style="--a:${c.acc}" hidden><canvas class="tt" data-tt="${id}" role="img" aria-label="${c.name} ${c.en}，${c.animLabel}：${c.animDesc}"></canvas>
<header><span class="no">No.${c.no}</span><h3>${c.name}<b>${c.en}</b></h3><p>${c.sciName}<i>${c.sci}</i></p></header><p class="act"><b>${c.animLabel}</b>${c.animDesc}</p><p>${c.desc}</p><dl class="facts">${c.facts.map((f) => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}</dl><ol class="steps">${c.steps.map((s) => `<li><b>${s[0]}</b>${s[1]}</li>`).join('')}</ol><button type="button" class="again" data-replay="${id}">再看一次登場</button></article>`; }).join('');

/* sound */
const st = $('soundToggle'); st.addEventListener('click', () => { const on = !SFX.isEnabled(); SFX.setEnabled(on); st.setAttribute('aria-pressed', on); st.setAttribute('aria-label', '音效開關，目前' + (on ? '開啟' : '關閉')); st.querySelector('span').textContent = on ? '音效開' : '音效關'; if (on) { SFX.play('button'); BGM.start(); say('音效已開啟'); } else { BGM.stop(); say('音效已關閉'); } });
let started = false; for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { started = true; BGM.start(); }, { passive: true }); document.addEventListener('visibilitychange', () => { if (document.hidden) { BGM.stop(); cancelAnimationFrame(raf); } else { if (started) BGM.start(); go(); } });

/* question sheet */
const sheet = $('quiz'), ql = $('quizOpts'), qm = $('quizMsg'); let qb = false;
function openQuiz(id) { const c = CHARS[id]; SFX.play('shop'); cur = id; qb = false; town?.look(id); town?.enter(id); show?.want(id).catch(() => {}); sheet.style.setProperty('--a', c.acc); $('quizShop').textContent = c.shop + '的小任務'; $('quizQ').textContent = c.quiz.q; qm.textContent = '想一想，選一個答案。答錯沒關係，可以再試。'; qm.className = ''; ql.innerHTML = ''; c.quiz.opts.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<i>${i + 1}</i><span>${t}</span>`; b.onclick = () => answer(id, i, b); ql.append(b); }); sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false'); document.body.classList.add('asking'); if (frame.getBoundingClientRect().top < 40 || frame.getBoundingClientRect().top > 260) window.scrollTo({ top: frame.offsetTop - 56, behavior: calm ? 'auto' : 'smooth' }); setTimeout(() => ql.firstChild?.focus({ preventScroll: true }), 350); }
function closeQuiz() { sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); document.body.classList.remove('asking'); cur = null; }
async function answer(id, i, b) { if (qb || cur !== id) return; const c = CHARS[id]; if (i === c.quiz.a) { qb = true; SFX.play('correct'); b.classList.add('right'); qm.textContent = c.quiz.ok; qm.className = 'good'; await Promise.all([wait(850), Promise.race([show?.want(id).catch(() => {}), wait(6000)])]); closeQuiz(); collect(id); } else { SFX.play('wrong'); b.classList.add('wrong'); b.disabled = true; qm.textContent = c.quiz.no; qm.className = 'bad'; sheet.firstElementChild.classList.remove('no'); void sheet.offsetWidth; sheet.firstElementChild.classList.add('no'); } }
$('quizClose').onclick = () => { SFX.play('button'); town?.leave(); closeQuiz(); }; addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur && !qb) $('quizClose').click(); });

/* entrance */
const rv = $('reveal'); let done = null;
async function entrance(id) { const c = CHARS[id]; if (busy) return; busy = true; skip = false; BGM.duck(5); $('rvName').innerHTML = `<b>${c.name}</b><i>${c.en}</i>`; $('rvDesc').textContent = c.animDesc; $('rvSub').innerHTML = `${c.shop}，${c.sciName}<i>${c.sci}</i>`; rv.style.setProperty('--a', c.acc); rv.className = 'open'; rv.setAttribute('aria-hidden', 'false'); document.body.classList.add('locked');
  if (show && await Promise.race([show.want(id).then(() => true, () => false), wait(5000).then(() => false)])) { rv.prepend(show.cv); show.cy = 0; full = 'reveal'; show.start(id); await new Promise((r) => { done = r; }); done = null; } else { SFX.play('reveal'); rv.classList.add('name', 'sub'); await wait(1800); }
  rv.classList.add('bye'); await wait(320); full = ''; rv.className = ''; rv.setAttribute('aria-hidden', 'true'); document.body.classList.remove('locked'); busy = false; last = performance.now(); }
rv.addEventListener('click', () => { if (rv.classList.contains('sub')) skip = true; });
const moment = { charge: () => SFX.play('charge'), burst: () => { SFX.play('blast'); SFX.play('reveal'); rv.classList.add('name'); navigator.vibrate?.(40); }, land: () => SFX.play('land'), hello: () => rv.classList.add('sub') };

async function collect(id) {
  const c = CHARS[id]; got[id] = true; count++; BGM.setLevel(count); await entrance(id); town?.leave(); town?.friend(id); SFX.play('dex'); mark(id, true); status.textContent = c.status + '（目前 ' + count + ' / 5）'; $('card-' + id).hidden = false; watch(id); size(); say('收集成功：' + c.name + ' ' + c.en + '（' + count + ' / 5）');
  if (count === 5) { await wait(1500); await finish(); } else { town?.look(ORDER.find((k) => !got[k]) || id); $('card-' + id).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); }
}
function mark(id, on) { const c = CHARS[id]; for (const b of $$(`.pin[data-char=${id}]`)) { b.classList.toggle('got', on); b.setAttribute('aria-label', on ? `${c.shop}，${c.name} ${c.en} 已收集，點按查看圖鑑卡` : `${c.shop}，點按挑戰收集${c.name} ${c.en}`); b.querySelector('small').textContent = on ? '已收集 ' + c.en : '點我收集 ' + c.en; } for (const b of $$(`.go[data-char=${id}]`)) { b.classList.toggle('got', on); b.querySelector('em').textContent = on ? '已收集' : '去收集'; } for (const b of $$(`.slot[data-char=${id}]`)) b.hidden = on; for (const b of $$(`.face[data-char=${id}]`)) b.classList.toggle('got', on); $('pNow').textContent = count; $('pBar').style.transform = `scaleX(${count / 5})`; }
async function finish() { SFX.play('complete'); BGM.duck(3.5); $('completeBlock').hidden = false; status.textContent = '五隻萌菌全收集完成！你是今天的東海食品科學萌菌研究員，往下滑看看結算畫面。'; if (show) { try { await show.party(); const p = $('party'); document.body.classList.add('locked'); p.classList.add('open'); p.prepend(show.cv); pt = -1; full = 'party'; for (let i = 0; i < 5; i++) setTimeout(() => SFX.play('firework'), 500 + i * 620); await Promise.race([wait(calm ? 2500 : 6500), new Promise((r) => { p.onclick = r; })]); full = ''; p.classList.remove('open'); document.body.classList.remove('locked'); watch('party'); } catch (e) { console.error(e); } } size(); $('h-done').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); say('圖鑑完成！五隻萌菌全到齊了'); }
function visit(id) { if (busy || cur) return; if (got[id]) { SFX.play('button'); $('card-' + id).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); say(CHARS[id].name + ' ' + CHARS[id].en + ' 已經在你的圖鑑裡了'); } else openQuiz(id); }
for (const b of $$('.pin,.go,.slot,.face')) b.addEventListener('click', () => { if (dragged) return; visit(b.dataset.char); });
$('dexCards').addEventListener('click', async (e) => { const b = e.target.closest('[data-replay]'); if (!b) return; SFX.play('button'); await entrance(b.dataset.replay); });
$('resetBtn2').onclick = () => { SFX.play('button'); count = 0; BGM.setLevel(0); for (const id of ORDER) { delete got[id]; mark(id, false); $('card-' + id).hidden = true; } town?.reset(); $('completeBlock').hidden = true; status.textContent = DEFAULT; $('h-map').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); say('已重置，回到未收集狀態'); };

/* drag the map */
let dragged = false, px = 0, pid = null, moved = 0; frame.addEventListener('pointerdown', (e) => { pid = e.pointerId; px = e.clientX; moved = 0; dragged = false; }); frame.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; const d = e.clientX - px; px = e.clientX; moved += Math.abs(d); if (moved > 8) { dragged = true; town?.pan(d * 1.15); } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerId === pid) { pid = null; setTimeout(() => { dragged = false; }, 60); } });

/* what is on screen */
const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { for (const e of es) { const id = e.target.dataset.tt; if (!id) vis.town = e.isIntersecting; else e.isIntersecting ? cards.add(id) : cards.delete(id); } }, { rootMargin: '40px' }) : null; io?.observe(frame);
function watch(id) { const c = document.querySelector(`[data-tt=${id}]`); if (io) io.observe(c); else cards.add(id); }
function size() { if (town?.m) town.size(frame.clientWidth, frame.clientHeight, dpr(2)); } let sz = 0; addEventListener('resize', () => { clearTimeout(sz); sz = setTimeout(size, 100); });
let raf = 0, last = 0, turn = 0, acc = 0, fr = 0, low = 0, mapTex = null; const pins = $$('.pin').map((b) => [b, b.dataset.char]);
function step(dt) {
  if (full === 'reveal') { show.size(innerWidth, innerHeight, dpr(1.75)); show.bu.cy.value = innerWidth < innerHeight ? 0.46 : 0.52; for (const m of show.reveal(dt)) moment[m]?.(); if (done && (show.rt > (calm ? 3.2 : 5.6) || skip)) { skip = false; done(); } return; }
  if (full === 'party') { show.finale(innerWidth, innerHeight, dpr(1.75), dt, pt < 0); pt = 1; return; }
  if (town?.m && vis.town) { town.frame(dt, count); for (const [b, id] of pins) { const [x, y] = town.spot(id); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.classList.toggle('off', x < -60 || x > town.w + 60 || town.zoom > 0.25); } }
  if (show?.food && cards.size) { const L = [...cards], id = L[turn++ % L.length], c = document.querySelector(`[data-tt=${id}]`), w = c.clientWidth, h = c.clientHeight, k = dpr(1.75); if (!w) return; const d = dt * L.length; let ok = true; if (id === 'party') show.finale(w, h, k, d); else { if (!show.puppets[id]) show.want(id).catch(() => {}); ok = show.card(id, w, h, k, d, mapTex); } if (ok) { if (c.width !== show.W || c.height !== show.H) { c.width = show.W; c.height = show.H; } (c.x ||= c.getContext('2d')).drawImage(show.cv, 0, 0); } }
}
function loop(t) { raf = requestAnimationFrame(loop); let dt = (t - last) / 1000; last = t; if (!(dt > 0)) return; acc += dt; fr++; if (acc > 1) { low = fr / acc < 38 ? low + 1 : 0; if (low >= 2 && cut > 0.6) { cut *= 0.82; low = 0; size(); } acc = fr = 0; } step(Math.min(dt, 0.05)); }
const go = () => { cancelAnimationFrame(raf); if (q.has('hold')) return; last = performance.now(); raf = requestAnimationFrame(loop); };

(async () => {
  try { town = new Town($('town'), hi, calm); town.onBoom = () => { if (vis.town && !full) SFX.play('firework'); }; await town.load(); size(); town.look('bubu', true); town.idle = 0; frame.classList.add('ready'); go(); } catch (e) { console.error(e); town = null; frame.classList.add('flat'); }
  try { show = new Show(hi, calm); await show.load(await tex('height.webp', { data: 1 })); mapTex = (await tex('map.webp', { key: 'b' })); } catch (e) { console.error(e); show = null; }
  window.__micro = { map: async () => mapTex, get town() { return town; }, get show() { return show; }, step, collect, visit, entrance, finish, got, get count() { return count; }, set full(v) { full = v; }, get full() { return full; }, size }; document.body.classList.add('loaded');
})();
$('town').addEventListener('webglcontextlost', (e) => { e.preventDefault(); frame.classList.add('flat'); town = null; });
