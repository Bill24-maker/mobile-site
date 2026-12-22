// Home page hero: a stainless steel food line that runs by itself. Vegetables fall into the
// hopper, are washed, cut, cooked and blended, then filled into brick cartons that are sealed
// and capped by a robot. Everything is
// geometry and shading written in code and lit like a studio product photo on white.
// The line indexes: move, dwell, work. That is how real fillers and cutters keep time.
import { T, solid, makeEnv, Builder, lin, dotTexture, rand } from '../shared/gfx.js';
import { frameParts, robotParts, rackParts, RACK, ROBOT, PITCH, Y1, Y2, Y3, CUT_X, RED, SS, BLK, WHT } from './machine.js';
import { makeFoods, foodMaterial } from './foods.js';

const PERIOD = 1.9, MOVE = 0.52, GAP = 0.62, V = (x, y, z) => new T.Vector3(x, y, z);
const ease = (x) => x * x * (3 - 2 * x), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), step = (p) => Math.floor(p) + ease(Math.min(1, (p - Math.floor(p)) / MOVE));

export async function mount(host, opts = {}) {
  const low = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  const raw = await (await fetch(new URL('../img/line-ao.bin', import.meta.url))).arrayBuffer(), f32 = new Float32Array(raw, 0, 6), dim = new Uint16Array(raw, 24, 3), vol = new T.Data3DTexture(new Uint8Array(raw, 30), ...dim); vol.format = T.RedFormat; vol.minFilter = vol.magFilter = T.LinearFilter; vol.unpackAlignment = 1; vol.needsUpdate = true;
  const ao0 = V(f32[0], f32[1], f32[2]), aoS = V(f32[3] - f32[0], f32[4] - f32[1], f32[5] - f32[2]), aoU = { uVol: { value: vol }, uVol0: { value: ao0 }, uVolS: { value: aoS } };
  const r = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' }); let dpr = Math.min(devicePixelRatio || 1, opts.dpr || (low ? 1.5 : 2)); r.setClearColor(0xffffff, 0);
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 0.98; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const cv = r.domElement; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'display:block;width:100%;height:100%'; host.appendChild(cv);
  const S = new T.Scene(); S.environment = makeEnv(r, 'studio'); S.environmentIntensity = 0.92;
  const key = new T.DirectionalLight('#fff4e6', 2.7); key.position.set(-6.5, 15, 9.5); key.target.position.set(0.4, 3.6, 0); key.castShadow = true; key.shadow.mapSize.set(low ? 768 : 1280, low ? 1280 : 2048); Object.assign(key.shadow.camera, { left: -5.2, right: 6.4, top: 7.4, bottom: -6.6, near: 4, far: 34 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.022; key.shadow.radius = 4; S.add(key, key.target);
  const rim = new T.DirectionalLight('#dcebff', 1.1); rim.position.set(8, 6, -6); S.add(rim); const glow = new T.PointLight('#ff6a1f', 0, 3.4, 1.8); glow.position.set(-0.1, Y2 + 0.75, 0.2); S.add(glow);

  // long lens, slightly above: machines keep their proportions
  const cam = new T.PerspectiveCamera(12, 1, 1, 120), dir = V(0.5, 0.34, 1).normalize(), look = V(0.2, 3.9, 0); const DIST = 33; cam.position.copy(look).addScaledVector(dir, DIST); cam.lookAt(look); S.fog = new T.Fog('#ffffff', DIST + 3.4, DIST + 17);
  const steel = solid({ ao: vol, ao0, aoS, brushed: true, scale: 0.55, grain: 0.7, em: 1.6 }), part = solid({ ao: vol, ao0, aoS, local: true, scale: 0.8, grain: 0.55 });
  const put = (g, p = S, m = part) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  put(frameParts(), S, steel);
  // ground: only the shadow is drawn, so the machine stands on the white page
  const gnd = new T.Mesh(new T.PlaneGeometry(30, 14).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.2 })); gnd.position.set(3, -1.42, 0); gnd.receiveShadow = true; S.add(gnd);
  const sh = new T.Mesh(new T.PlaneGeometry(8.4, 3.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: dotTexture('shadow'), transparent: true, opacity: 0.5, depthWrite: false })); sh.position.set(0.6, -1.41, 0); S.add(sh);

  // AI server cabinet standing behind the line: it runs the vision check and the timing
  const rk = rackParts(), rack = new T.Group(), RZ = -4.4, rm = solid({ local: true, scale: 0.9, grain: 0.3, em: 1.4, env: 1.35 }); rack.position.set(1, -1.42, RZ); S.add(rack); put(rk.geo, rack, rm);
  // the rest of the row, further back and paler with distance
  const back = (low ? [[-3.1, -4.2]] : [[-3.1, -4.2], [0.6, -7.6]]).map(([x, z]) => { const m = new T.Mesh(rk.geo, rm); m.position.set(x, 0, z); rack.add(m); return m; });
  // raised floor: tile joints give the eye a scale for depth
  const fl = []; for (let i = -7; i <= 7; i++) { fl.push(i * 1.8, 0, -16, i * 1.8, 0, 4.4); } for (let i = -9; i <= 2; i++) fl.push(-12.6, 0, i * 1.8, 12.6, 0, i * 1.8); const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fl, 3)); const floor = new T.LineSegments(fg, new T.LineBasicMaterial({ color: '#c9cdd0' })); floor.position.set(0.9, -1.425, 0); S.add(floor);
  const rsh = new T.Mesh(new T.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: dotTexture('shadow'), transparent: true, opacity: 0.6, depthWrite: false })); rsh.position.set(0.25, 0.012, 0); rack.add(rsh);
  const led = new T.InstancedMesh(new T.BoxGeometry(0.046, 0.026, 0.014), new T.MeshBasicMaterial({ toneMapped: false }), rk.leds.length); rk.leds.forEach((q, i) => { led.setMatrixAt(i, new T.Matrix4().makeTranslation(q[0], q[1], q[2] + 0.004)); led.setColorAt(i, lin('#30d060')); }); rack.add(led);
  const lc = [lin('#19e05a'), lin('#ffb000'), lin('#ff2a1a'), lin('#0c1a10')], ledAt = rk.leds.map((_, i) => (i * 0.7548) % 1);
  // console: what the camera sees, with the outlines the model found
  const sc = document.createElement('canvas'); sc.width = 320; sc.height = 180; const sx2 = sc.getContext('2d'), stx = new T.CanvasTexture(sc); stx.colorSpace = T.SRGBColorSpace; const scr = new T.Mesh(new T.PlaneGeometry(rk.screen.w, rk.screen.h), new T.MeshBasicMaterial({ map: stx, toneMapped: false })); scr.position.set(0, rk.screen.y, rk.screen.z); rack.add(scr); let scT = -1;
  const TINT = { tomato: '#c51208', carrot: '#e8640a', pepper: '#e8a208', shiitake: '#8a5a38', onion: '#c98a4a', corn: '#f0b81a' };
  function console_(kind, k, t) { // redrawn ten times a second at most
    const f = Math.floor(t * 10); if (f === scT) return; scT = f; const c = sx2; c.fillStyle = '#0c1013'; c.fillRect(0, 0, 320, 180); c.fillStyle = '#e4e7e8'; c.fillRect(8, 8, 304, 112); c.strokeStyle = '#c3c8ca'; c.lineWidth = 1; for (let i = 0; i < 22; i++) { const x = 8 + ((i * 14 + t * 30) % 304); c.beginPath(); c.moveTo(x, 8); c.lineTo(x, 120); c.stroke(); }
    for (let i = 0; i < 4; i++) { const x = 58 + i * 68, y = 64; c.fillStyle = TINT[kind] || '#c51208'; c.beginPath(); c.ellipse(x, y, 20, 34, 0, 0, 7); c.fill(); if (k * 5 > i) { c.strokeStyle = '#e30613'; c.lineWidth = 4; c.strokeRect(x - 25, y - 41, 50, 82); } }
    for (let i = 0; i < 26; i++) { const v = 8 + 34 * Math.abs(Math.sin(i * 0.9 + Math.floor(t * 6 + i * 0.3) * 0.45)); c.fillStyle = i % 9 === 4 ? '#e30613' : '#e8eaec'; c.fillRect(10 + i * 11.7, 172 - v, 7.5, v); } stx.needsUpdate = true; }

  // modular belts: the modules travel with the product
  const belts = [[Y1, -2.2, 2.2, 1], [Y2, -2.2, 2.2, -1], [Y3, -2.95, 6.4, 1]].map(([y, a, b, s]) => {
    const w = 0.1, n = Math.ceil((b - a) / w) + 1, q = new Builder(); q.box(w * 0.93, 0.05, 1.14, '#e4e7e8', [0.5, 0, 0], { sharp: true }); q.box(0.02, 0.012, 1.1, '#c9ced1', [0.5, 0, 0], { at: [0, 0.027, 0], sharp: true });
    const m = new T.InstancedMesh(q.build(), solid({ ao: vol, ao0, aoS, scale: 1.1, grain: 0.5 }), n); m.receiveShadow = true; m.frustumCulled = false; S.add(m); return { m, y, a, b, s, w, n };
  }), M4 = new T.Matrix4();

  // knife, sealing head, cartons, robot
  const blade = put(new Builder().box(0.03, 0.62, 1.2, SS, [0.16, 1, 0], { at: [0, 0.36, 0], r: 0.006 }).box(0.012, 0.06, 1.2, '#eef2f5', [0.1, 1, 0], { at: [0, 0.03, 0], sharp: true }).box(0.17, 0.16, 1.48, SS, [0.35, 1, 0], { at: [0, 0.72, 0], r: 0.03 }).cyl(0.06, 0.06, 1.35, SS, [0.12, 1, 0], { at: [0, 1.4, 0] }).build());
  const head = put(new Builder().box(0.62, 0.1, 0.5, SS, [0.25, 1, 0], { at: [0, 0.05, 0], r: 0.02 }).box(0.5, 0.12, 0.4, BLK, [0.5, 0, 0], { at: [0, 0.16, 0], r: 0.03 }).cyl(0.08, 0.08, 1.0, SS, [0.12, 1, 0], { at: [0, 0.7, 0] }).build());
  // brick carton, printed board: a drawn design, no trademark
  const CW = 0.6, CH = 1.04, CD = 0.42; await Promise.race([document.fonts ? document.fonts.load('900 100px "THU Display"', '東海食科') : 0, new Promise((q) => setTimeout(q, 1500))]).catch(() => {});
  const art = document.createElement('canvas'); art.width = 1024; art.height = 768; { // four panels side by side: front, right, back, left
    const x = art.getContext('2d'), px = 1024 / (2 * (CW + CD)), W1 = CW * px, W2 = CD * px, tomato = (cx, cy, q) => { x.fillStyle = '#d8000f'; x.beginPath(); x.ellipse(cx, cy, q, q * 0.88, 0, 0, 7); x.fill(); x.fillStyle = '#8f0009'; x.beginPath(); x.ellipse(cx + q * 0.12, cy + q * 0.16, q * 0.86, q * 0.7, 0, 0.1, 2.4); x.fill(); x.fillStyle = '#2f6b25'; for (let i = 0; i < 6; i++) { x.save(); x.translate(cx, cy - q * 0.76); x.rotate(i * 1.047 + 0.3); x.beginPath(); x.ellipse(q * 0.26, 0, q * 0.3, q * 0.075, 0, 0, 7); x.fill(); x.restore(); } x.fillRect(cx - 5, cy - q * 1.1, 10, q * 0.36); x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.ellipse(cx - q * 0.38, cy - q * 0.34, q * 0.17, q * 0.09, -0.7, 0, 7); x.fill(); };
    x.fillStyle = '#f4f3ef'; x.fillRect(0, 0, 1024, 768); for (const o of [0, W1 + W2]) { x.fillStyle = '#d8000f'; x.fillRect(o, 0, W1, 330); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 122px "THU Display","PingFang TC","Noto Sans TC",sans-serif'; ['東海', '食科'].forEach((c, i) => x.fillText(c, o + W1 / 2, 100 + i * 134)); tomato(o + W1 * 0.5, 560, 118); x.fillStyle = '#111'; x.fillRect(o, 330, W1, 14); x.fillRect(o, 742, W1, 26); }
    for (const o of [W1, 2 * W1 + W2]) { x.fillStyle = '#b8000d'; x.fillRect(o, 0, W2, 330); x.fillStyle = '#111'; x.fillRect(o, 330, W2, 14); x.fillRect(o, 742, W2, 26); for (let i = 0; i < 7; i++) x.fillRect(o + 34, 400 + i * 34, W2 - 68 - (i % 3) * 26, 7); for (let i = 0; i < 26; i++) x.fillRect(o + 34 + i * 5.2, 660, 1.4 + ((i * 7) % 4), 58); }
  }
  const tex = new T.CanvasTexture(art); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; const board = new T.MeshPhysicalMaterial({ map: tex, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.7, side: T.DoubleSide });
  const wrap = (y0, y1, out, v0, v1) => { const P = [], U = [], I = [], hw = CW / 2, hd = CD / 2, L = 2 * (CW + CD), c = [[-hw, hd], [hw, hd], [hw, -hd], [-hw, -hd], [-hw, hd]], us = [0, CW, CW + CD, 2 * CW + CD, L]; for (let i = 0; i < 4; i++) { const n = i % 2 ? [out, 0] : [0, out], q = P.length / 3, A = c[i], B = c[i + 1], ox = (i === 1 ? 1 : i === 3 ? -1 : 0) * out, oz = (i === 0 ? 1 : i === 2 ? -1 : 0) * out; P.push(A[0], y0, A[1], B[0], y0, B[1], B[0] + ox, y1, B[1] + oz, A[0] + ox, y1, A[1] + oz); U.push(us[i] / L, v0, us[i + 1] / L, v0, us[i + 1] / L, v1, us[i] / L, v1); I.push(q, q + 1, q + 2, q, q + 2, q + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
  const bodyG = wrap(0.01, CH, 0, 0, 1), flapG = wrap(CH, CH + 0.2, 0.05, 0.97, 1), redB = '#c8000d', topG = new Builder().box(CW, 0.012, CD, redB, [0.42, 0, 0], { at: [0, CH, 0], r: 0.005 }).box(CW + 0.004, 0.014, 0.12, '#b4000b', [0.42, 0, 0], { at: [0, CH + 0.013, -0.05], r: 0.005 }).sheet([[-0.2, 0], [0.2, 0], [0, -0.24]], 0.012, '#a3000a', [0.45, 0, 0], { at: [CW / 2, CH - 0.004, 0], rot: [0, Math.PI / 2, 0] }).sheet([[-0.2, 0], [0.2, 0], [0, -0.24]], 0.012, '#a3000a', [0.45, 0, 0], { at: [-CW / 2 - 0.012, CH - 0.004, 0], rot: [0, Math.PI / 2, 0] }).build();
  const cb = new Builder(); cb.cyl(0.1, 0.105, 0.03, '#f1f1ef', [0.35, 0, 0], { at: [0, 0.015, 0], seg: 28 }); cb.cyl(0.082, 0.084, 0.085, '#e00010', [0.3, 0, 0], { at: [0, 0.07, 0], seg: 28 }); for (let i = 0; i < 22; i++) cb.box(0.008, 0.075, 0.01, '#b0000c', [0.35, 0, 0], { at: [Math.cos(i * 0.2856) * 0.084, 0.068, Math.sin(i * 0.2856) * 0.084], rot: [0, -i * 0.2856, 0], sharp: true }); const capG = cb.build(), CAPX = 0.1, CAPZ = 0.09;
  const soup = new T.MeshPhysicalMaterial({ color: '#c8400c', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.8 }), liqG = new T.PlaneGeometry(CW - 0.012, CD - 0.012).rotateX(-Math.PI / 2);
  const cans = Array.from({ length: 7 }, () => { const o = new T.Group(); put(bodyG, o, board); o.flap = put(flapG, o, board); o.lid = put(topG, o); o.cap = put(capG, o); o.cap.position.set(CAPX, CH + 0.006, CAPZ); o.fill = put(liqG, o, soup); S.add(o); return o; });
  const jet = put(new T.CylinderGeometry(0.03, 0.026, 1, 14).translate(0, -0.5, 0), S, soup);
  const [gb, gt, gu, gf, gw] = robotParts(), arm = new T.Group(), j0 = new T.Group(), j1 = new T.Group(), j2 = new T.Group(), j3 = new T.Group(); arm.position.set(ROBOT.x, ROBOT.y, ROBOT.z); S.add(arm); put(gb, arm); j0.position.y = 0.5; arm.add(j0); put(gt, j0); j1.position.set(0, 0.42, 0.02); j0.add(j1); put(gu, j1); j2.position.y = 1.22; j1.add(j2); put(gf, j2); j3.position.y = 1.1; j2.add(j3); put(gw, j3); const held = put(capG, j3); held.rotation.x = Math.PI; held.position.y = 0.66;

  // vegetables
  const F = makeFoods(); for (const f of F) { f.mat = foodMaterial(f.kind, aoU); if (f.green) f.gm = foodMaterial('green', aoU); }
  const whole = (f) => { const o = new T.Group(), b = put(f.body, o, f.mat); if (f.green) put(f.green, o, f.gm); o.f = f; return o; };
  const N = 9, items = Array.from({ length: N }, (_, i) => {
    const f = F[[0, 1, 2, 3, 5, 4, 0, 1, 2][i]], o = new T.Group(), lay = new T.Group(), w = whole(f), ax = V(...f.axis), long = Math.abs(f.axis[1]) > 0, ed = long ? [-9, -0.36, -0.14, 0.08, 0.3, 9] : [-9, -0.24, -0.02, 0.2, 9]; lay.rotation.set(...f.rot); lay.add(w); o.add(lay); S.add(o);
    const wet = foodMaterial(f.kind, aoU); w.children[0].material = wet; const gm = foodMaterial('green', aoU); if (w.children[1]) w.children[1].material = gm;
    const cuts = ed.slice(0, -1).map((lo, k) => { const m = foodMaterial(f.kind, aoU); m.userData.u.uClip.value.set(...f.axis, 1); m.userData.u.uCut.value.set(lo, ed[k + 1]); const s = new T.Group(), b = put(f.body, s, m); b.customDepthMaterial = undefined; s.m = m; s.off = ax.clone().multiplyScalar((k - (ed.length - 2) / 2) * 0.085); s.k = k; lay.add(s); return s; });
    return { o, lay, w, wet, gm, cuts, f, i };
  });
  const rn = rand(21), heap = [[2, -0.36, 0.86, 0.2, 0.6, 0.3, 0.5], [0, 0.3, 0.86, 0.34, 0.3, 0.4, 0.15], [5, 0.1, 1.08, -0.3, 1.35, 0.4, 1.25], [1, -0.3, 1.04, -0.2, 0.5, 0.9, 1.15], [3, 0.44, 0.92, -0.12, -0.5, 0, -0.35], [4, -0.1, 0.9, 0.44, 0.2, 0, 0.5], [0, 0.0, 0.84, -0.02, 0.9, 1, 0.3], [2, 0.3, 0.8, -0.42, 0.3, 1, 0.2], [3, -0.46, 0.84, -0.4, 0.4, 0, 0.5]].map(([k, x, y, z, a, b, c]) => { const o = whole(F[k]); o.position.set(-PITCH + x, Y1 + 1.86 + y, z); o.rotation.set(a, b, c); o.scale.setScalar(0.78); o.y0 = o.position.y; S.add(o); return o; });
  const feed = [1, 0, 3, 5, 2, 4, 0, 1, 3, 2].map((k) => { const o = whole(F[k]); o.scale.setScalar(0.88); S.add(o); return o; });

  // water: falling drops and a thin fan; steam: soft puffs from the stack and the oven mouth
  const ND = low ? 90 : 170, dg = new T.SphereGeometry(0.014, 6, 5), drops = new T.InstancedMesh(dg, new T.MeshPhysicalMaterial({ color: '#dfeffa', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.72, envMapIntensity: 1.7 }), ND), ds = Array.from({ length: ND }, () => [rn(), rn(), rn(), rn(), Math.floor(rn() * 3)]); drops.frustumCulled = false; S.add(drops);
  const fan = new T.Mesh(new T.ConeGeometry(0.34, 1.02, 24, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float t; float h(float n){return fract(sin(n)*43758.5);} void main(){ float k=floor(u.x*46.); float s=smoothstep(.35,1.,h(k))*smoothstep(.55,.0,abs(fract(u.x*46.)-.5)); float m=fract(u.y*2.2+t*3.4+h(k+9.)); s*=.35+.65*smoothstep(.2,.9,m); gl_FragColor=vec4(.93,.97,1.,s*.42*smoothstep(0.,.25,u.y)); }' })), fans = [-0.36, 0, 0.36].map((z) => { const f = z ? fan.clone() : fan; f.position.set(-0.62, Y1 + 0.58, z); f.scale.set(0.8, 1, 0.8); S.add(f); return f; });
  const pc = document.createElement('canvas'); pc.width = pc.height = 128; { const x = pc.getContext('2d'); for (let i = 0; i < 26; i++) { const a = rn() * 6.28, q = rn() * 30, px = 64 + Math.cos(a) * q, py = 64 + Math.sin(a) * q, s = 14 + rn() * 22, g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } }
  const pt = new T.CanvasTexture(pc), puffs = Array.from({ length: 7 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: pt, transparent: true, depthWrite: false, color: '#bcc4c9' })); s.k = i; S.add(s); return s; });

  let W = 0, H = 0; const foot = V(2.66, -1.42, 0.9), topP = V(-PITCH, Y1 + 4.0, 0), lft = V(-PITCH - 1.04, Y1 + 2.8, 1.04);
  function size() {
    const b = host.getBoundingClientRect(), w = Math.max(2, Math.round(b.width)), h = Math.max(2, Math.round(b.height)); if (w === W && h === H) return; W = w; H = h; r.setPixelRatio(dpr); r.setSize(w, h, false);
    // frame the machine: its left edge on the left margin, its feet on the bottom edge
    const pad = opts.pad ?? 40, k = Math.min(w / 5.95, (h - pad) / 11.9), D = DIST, full = 2 * Math.atan(h / k / 2 / D) * 180 / Math.PI; cam.fov = full; cam.aspect = w / h; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const f = foot.clone().project(cam), l = lft.clone().project(cam), ox = (l.x + 1) / 2 * w - 3, oy = (1 - (f.y + 1) / 2) * h - (h - 7); cam.setViewOffset(w, h, ox, oy, w, h);
    // the cabinet fills the right half of the picture: as tall as the free height allows, its far
    // corner just inside the right edge
    const free = opts.free ?? (h < 540 ? 44 : 100); let q = 1; for (let i = 0; i < 6; i++) {
      rack.scale.setScalar(q); rack.updateMatrixWorld(true); const e = V(RACK.w / 2, 0, -RACK.d / 2).applyMatrix4(rack.matrixWorld).project(cam), g = V(-RACK.w / 2, RACK.h + 0.55, -RACK.d / 2).applyMatrix4(rack.matrixWorld).project(cam);
      rack.position.x = Math.min(5.2, rack.position.x + (0.985 - e.x) * w / 2 / k * 1.05); const top = (1 - g.y) / 2 * h; q = clamp(q * (h - free - 30) / (h - top - 30), 0.6, 1.25); }
  }
  size();
  function pose(t) {
    const beat = t / PERIOD, fr = beat - Math.floor(beat), work = clamp((fr - MOVE) / (1 - MOVE), 0, 1), strike = work < 0.3 ? Math.pow(work / 0.3, 2.2) : work < 0.44 ? 1 : 1 - ease(clamp((work - 0.44) / 0.42, 0, 1)), trav = step(beat) * PITCH;
    blade.position.set(CUT_X, Y1 + 1.0 - strike * 0.97, 0); head.position.set(0, Y3 + 1.42 - strike * 0.37, 0);
    for (const b of belts) { const off = ((trav * b.s) % b.w + b.w) % b.w; for (let i = 0; i < b.n; i++) { const x = Math.min(b.b + 0.05, Math.max(b.a - 0.05, b.a + (i - 1) * b.w + off + b.w / 2)); M4.makeTranslation(x, b.y - 0.022, 0); b.m.setMatrixAt(i, M4); } b.m.instanceMatrix.needsUpdate = true; }
    for (const it of items) {
      const p = ((beat + it.i) % N + N) % N, o = it.o, f = it.f; let vis = true, cut = false, cook = 0, rz = 0, x, y; const h = f.y;
      if (p < 2.55) vis = false;
      else if (p < 3) { const k = clamp((p - 2.55) / 0.2, 0, 1), y0 = Y1 + 1.4; x = -PITCH; y = Math.max(Y1 + h, y0 - k * k * 1.3); if (k >= 1) { const u = (p - 2.75) / 0.25; y = Y1 + h + Math.abs(Math.sin(u * 5)) * 0.05 * (1 - u); } o.position.set(x, y, 0); }
      else if (p < 4) { const k = ease(Math.min(1, (p - 3) / MOVE)); o.position.set(-PITCH + k * (PITCH + CUT_X), Y1 + h, 0); cut = p - 3 > MOVE + (1 - MOVE) * 0.26; it.wet.userData.u.uWet.value = smoothOn(o.position.x, -0.95, -0.4); }
      else if (p < 5) { const m = Math.min(1, (p - 4) / MOVE); cut = true; if (m < 0.62) { x = CUT_X + ease(m / 0.62) * 1.9; y = Y1 + h; } else { const u = (m - 0.62) / 0.38; x = 2.32 + Math.sin(u * Math.PI) * 0.26 - u * 0.7; y = Y1 + h - u * u * 3.05; rz = -Math.sin(u * Math.PI) * 0.7; } o.position.set(x, y, 0); }
      else if (p < 6) { const k = ease(Math.min(1, (p - 5) / MOVE)); cut = true; o.position.set(1.62 - k * 1.62, Y2 + h, 0); cook = k * 0.5; vis = o.position.x > 0.6; }
      else if (p < 7) { const m = Math.min(1, (p - 6) / MOVE), u2 = clamp((p - 6 - MOVE) / 0.12, 0, 1); cut = true; cook = 1; if (m < 0.66) { x = -ease(m / 0.66) * 2.3; y = Y2 + h; } else { const u = (m - 0.66) / 0.34; x = -2.3 - Math.sin(u * Math.PI) * 0.2 + u * 0.8; y = Y2 + h - u * u * 0.62; rz = Math.sin(u * Math.PI) * 0.6; } y -= u2 * u2 * 0.75; o.position.set(x, y, 0); vis = x < -0.6 && u2 < 1; }
      else vis = false;
      o.visible = vis; it.wet.userData.u.uTop.value = it.gm.userData.u.uTop.value = p < 3 ? Y1 + 1.12 : 99; o.rotation.set(0, 0.25, rz); o.scale.setScalar(p > 6.3 ? 0.92 - 0.42 * clamp((p - 6.3) / 0.25, 0, 1) : 0.92); it.w.visible = !cut; const op = p >= 3 && p < 4 ? ease(clamp((p - 3 - MOVE - (1 - MOVE) * 0.26) / 0.12, 0, 1)) : 1;
      for (const c of it.cuts) { c.visible = cut; c.position.copy(c.off).multiplyScalar(op); c.rotation.set(0, 0, f.axis[0] ? (c.k - (it.cuts.length - 1) / 2) * -0.055 * op : 0); c.m.userData.u.uCook.value = cook; c.m.userData.u.uWet.value = 0.7; }
    }
    const LC = 7, pour = clamp((fr - MOVE) / 0.34, 0, 1); cans.forEach((o, i) => { const p = ((beat + i) % LC + LC) % LC, s = step(p); o.position.set(-PITCH * 2 + s * PITCH, Y3 + 0.003, 0); o.visible = o.position.x < 6.1; const shut = p >= 2 || (p > 1 && s > 1.999 && work > 0.29); o.lid.visible = shut; o.flap.visible = !shut; const lv = p >= 1 ? 1 : s > 0.999 ? pour : 0; o.fill.visible = !shut && lv > 0; o.fill.position.y = 0.06 + lv * 0.86; o.cap.visible = p >= 3 || (p > 2 && s > 2.999 && work > 0.36); });
    { const on = fr > MOVE && pour < 1, lvl = 0.06 + pour * 0.86, top = Y3 + 1.28; jet.visible = on; const len = Math.min(top - lvl - Y3, (fr - MOVE) * PERIOD * 9); jet.position.set(-PITCH, top, 0); jet.scale.set(1 + Math.sin(t * 40) * 0.05, Math.max(0.01, len), 1); }
    { // wrist path: down over the can while it stands, up and aside to fetch the next label while the belt moves
      const mv = fr < MOVE ? Math.sin(fr / MOVE * Math.PI) : 0, dn = strike, tx = PITCH + CAPX + mv * 0.95, ty = Y3 + 1.98 - dn * 0.274 + mv * 0.3, tz = CAPZ - mv * 0.66, sx = ROBOT.x, sy = ROBOT.y + 0.92, sz = ROBOT.z + 0.02;
      const dx = tx - sx, dz = tz - sz, a = Math.atan2(dx, dz), R = Math.hypot(dx, dz), Q = Math.min(ROBOT.L1 + ROBOT.L2 - 0.02, Math.hypot(R, ty - sy)), el = Math.atan2(ty - sy, R), A = Math.acos((ROBOT.L1 ** 2 + Q * Q - ROBOT.L2 ** 2) / (2 * ROBOT.L1 * Q)), B = Math.acos((ROBOT.L1 ** 2 + ROBOT.L2 ** 2 - Q * Q) / (2 * ROBOT.L1 * ROBOT.L2));
      j0.rotation.y = a; j1.rotation.x = Math.PI / 2 - el - A; j2.rotation.x = Math.PI - B; j3.rotation.x = Math.PI - j1.rotation.x - j2.rotation.x; held.visible = fr > MOVE * 0.5 && work < 0.36; }
    feed.forEach((o, i) => { const c = ((t / GAP - i) % feed.length + feed.length) % feed.length * GAP, L = 0.86, y0 = Y1 + 3.02; o.visible = c < L + 0.5; if (!o.visible) return; o.position.set(-PITCH + ((i * 0.37) % 1 - 0.5) * 0.7, c < L ? y0 + 5.6 * (L * L - c * c) : y0 - (c - L) * 1.5 + Math.sin(Math.min(1, (c - L) * 4) * Math.PI) * 0.12, ((i * 0.61) % 1 - 0.5) * 0.66); const a = Math.min(c, L + 0.1); o.rotation.set(i + a * (1.1 + (i % 3)), 0.4 + i, i * 1.3 + a * (2.4 - (i % 4))); });
    const hit = (t / GAP) % 1; heap.forEach((o, i) => { o.position.y = o.y0 - 0.035 * Math.max(0, Math.sin((hit + 0.62 - i * 0.03) * 9)) * Math.exp(-hit * 5); });
    for (let i = 0; i < ND; i++) { const [a, b, c, e, z] = ds[i], k = (t * (1.7 + a * 0.6) + b) % 1, v = k < 0.55, x0 = (c - 0.5) * 0.52, zz = (z - 1) * 0.36 + (e - 0.5) * 0.4; let x, y, q, s; if (v) { const u = k / 0.55; x = -0.62 + x0 * u; q = (z - 1) * 0.36 + (e - 0.5) * 0.4 * u; y = Y1 + 1.06 - u * 1.02; s = 1; } else { const u = (k - 0.55) / 0.45; x = -0.62 + x0 * (1 + u * 0.9); q = zz * (1 + u * 0.7); y = Y1 + 0.04 + (0.62 + a * 0.6) * u - 1.35 * u * u; s = 0.8 * (1 - u); } M4.makeScale(s, s * (v ? 3.4 : 1), s); M4.setPosition(x, y, q); drops.setMatrixAt(i, M4); } drops.instanceMatrix.needsUpdate = true; fan.material.uniforms.t.value = t;
    puffs.forEach((o, i) => { const st = i < 7, k = (t * (st ? 0.3 : 0.42) + i / (st ? 7 : 5)) % 1; if (st) o.position.set(0.5 + k * k * 0.7 + Math.sin(i * 3) * 0.05, Y2 + 2.36 + k * 1.05, -0.3); else o.position.set(-1.2 - k * 0.32, Y2 + 0.85 + k * 0.75, 0.25 + Math.sin(i * 5) * 0.3); o.scale.setScalar((st ? 0.34 : 0.24) + k * 0.75); o.material.opacity = Math.sin(Math.min(1, k * 1.15) * Math.PI) * (st ? 0.75 : 0.5); o.material.rotation = i + t * 0.25; });
    { const n = Math.floor(t * 9); if (n !== led.n) { led.n = n; for (let i = 0; i < ledAt.length; i++) { const ty = rk.leds[i][3], a = ledAt[i], v = Math.sin(n * (0.7 + a * 2.1) + a * 40); led.setColorAt(i, ty === 2 ? lc[2] : ty === 1 ? (v > -0.15 ? lc[a > 0.82 ? 1 : 0] : lc[3]) : lc[0]); } led.instanceColor.needsUpdate = true; } const it = items.find((q) => { const p = ((beat + q.i) % N + N) % N; return p >= 3.52 && p < 4.52; }); console_(it ? it.f.kind : 'tomato', clamp((((beat + (it ? it.i : 0)) % N + N) % N - 3.75) / 0.5, 0, 1), t); }
    glow.intensity = 2.4 + Math.sin(t * 9) * 0.25 + Math.sin(t * 23) * 0.15;
  }
  const smoothOn = (x, a, b) => ease(clamp((x - a) / (b - a), 0, 1));
  let t = opts.t0 ?? PERIOD * 3.18, last = 0, vis = true, slow = 0, n = 0, boost = 0, sy = scrollY, half = false;
  addEventListener('scroll', () => { boost = Math.min(1.4, boost + Math.abs(scrollY - sy) * 0.004); sy = scrollY; }, { passive: true });
  const draw = () => { pose(t); r.render(S, cam); };
  // slow phones: lower the resolution first, then freeze the shadow, then draw every other frame
  function calm() { if (dpr > 1.25) { dpr = Math.max(1.25, dpr - 0.375); W = 0; size(); } else if (r.shadowMap.autoUpdate) { r.shadowMap.autoUpdate = false; } else half = true; }
  function loop(now) { requestAnimationFrame(loop); if (!vis || document.hidden) { last = now; return; } if (half && (n & 1)) { n++; return; } const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; boost *= Math.pow(0.12, dt); t += dt * (1 + boost); draw(); n++; if (dt > 0.028) slow++; if (n >= 70) { if (slow > 34) calm(); n = slow = 0; } }
  new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(host); addEventListener('resize', size); await r.compileAsync(S, cam); draw(); if (!opts.manual) requestAnimationFrame(loop);
  return { at(v) { t = v; draw(); }, canvas: cv, info: () => ({ ...r.info.render }) };
}
