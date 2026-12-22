// Shared rendering toolkit: one physically based material for everything solid, a small mesh
// builder for machine parts, procedural textures and the environment light.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const lin = (hex) => new T.Color(hex);
export const rand = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// tiling noise: R soft clouds, G fine grain, B scratches and pits, A cells
let detail = null;
export function detailTexture() {
  if (detail) return detail;
  const N = 256, d = new Uint8Array(N * N * 4), r = rand(7);
  const lat = (n) => { const g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = r(); return (x, y) => { x *= n / N; y *= n / N; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const f = (a, b) => g[((i + a) % n) + ((j + b) % n) * n]; return (f(0, 0) * (1 - u) + f(1, 0) * u) * (1 - v) + (f(0, 1) * (1 - u) + f(1, 1) * u) * v; }; };
  const o = [4, 8, 16, 32, 64, 128].map(lat), scr = new Float32Array(N * N);
  for (let k = 0; k < 150; k++) { let x = r() * N, y = r() * N, a = r() * 6.28, l = 10 + r() * 70, v = r() * 0.8 + 0.2; for (let i = 0; i < l; i++) { x += Math.cos(a); y += Math.sin(a); a += (r() - 0.5) * 0.03; scr[((x | 0) & 255) + ((y | 0) & 255) * N] = v; } }
  const pts = Array.from({ length: 60 }, () => [r() * N, r() * N]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (x + y * N) * 4; let c = 0, a = 0.5; for (let k = 0; k < 5; k++) { c += o[k](x, y) * a; a *= 0.5; }
    let m1 = 1e9, m2 = 1e9; for (const p of pts) { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); const q = dx * dx + dy * dy; if (q < m1) { m2 = m1; m1 = q; } else if (q < m2) m2 = q; }
    d[i] = Math.min(255, (c * 1.35 - 0.16) * 255); d[i + 1] = o[5](x, y) * 160 + r() * 95; d[i + 2] = scr[x + y * N] * 255; d[i + 3] = Math.min(255, (Math.sqrt(m2) - Math.sqrt(m1)) * 14);
  }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (detail = t);
}

// Ice seen from close up: clear blue body, light caught on veins and fracture planes at several depths.
// p is a point on the surface (y runs along the crystal), N its facet normal, V points to the eye.
export const ICE_GLSL = `
vec4 iceDet(vec3 q,vec3 a,vec2 k,float o){ vec2 w=a.y>.72?q.xz:(a.x>a.z?q.zy:q.xy); return texture2D(uDet,w*k+o); }
vec3 iceIn(vec3 p,vec3 N,vec3 V,float s){
  vec3 a=abs(N),R=refract(-V,N,.76),c=vec3(0.); float st=0.,cr=0.,fg=0.;
  for(int i=0;i<3;i++){ float f=float(i); vec3 q=(p+R*(.05+.17*f)/s)*s; vec4 t=iceDet(q,a,vec2(.46,.13),f*.37+.11),t2=iceDet(q,a,vec2(.25,.17),f*.21+.4),t3=iceDet(q,a,vec2(.95,.50),f*.13);
    float r=1.-abs(t.r*2.-1.); st+=pow(r,9.)*(1.-.24*f); cr+=(smoothstep(.055,.0,t2.a)*.9+smoothstep(.45,.95,t3.b)*.6)*(.9-.25*f); fg+=t3.r*(.42-.1*f); }
  c=mix(vec3(.004,.030,.23),vec3(.018,.17,.78),clamp(fg*1.3-.15,0.,1.)); c+=vec3(.06,.40,1.10)*st*.8; c+=vec3(.50,.82,1.15)*(cr*.42+pow(min(st,1.4),3.)*.36);
  float fr=pow(1.-clamp(dot(N,V),0.,1.),3.2); c+=vec3(.16,.55,1.10)*fr*.95;
  vec3 H=reflect(-V,N); c+=vec3(.85,.95,1.05)*(pow(max(dot(H,normalize(vec3(-.45,.75,.5))),0.),46.)*2.6+smoothstep(.25,.9,H.y)*.16);
  return c; }`;

// Vertex colour + aRM (roughness, metalness, emission) drive the material, detail noise adds
// grain, scratches and micro relief. fx: hit flash, freeze and dissolve for living things.
export function solid(o = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: o.env ?? 1, side: o.side ?? T.FrontSide, transparent: !!o.transparent, flatShading: !!o.flat });
  const u = m.userData.u = { uDet: { value: detailTexture() }, uDS: { value: o.scale ?? 0.6 }, uGrain: { value: o.grain ?? 1 }, uFlash: { value: 0 }, uFlashC: { value: new T.Color(1, 1, 1) }, uIce: { value: 0 }, uDis: { value: 0 }, uDisC: { value: lin('#ff7a2a') }, uRim: { value: o.rim ?? 0 }, uRimC: { value: lin(o.rimC ?? '#ffffff') }, uSnow: { value: o.snow ?? 0 }, uEm: { value: o.em ?? 2.2 }, uT: { value: 0 }, uIceC: { value: new T.Vector3(...(o.icy || [1, 1, 1])) }, uVol: { value: o.ao || null }, uVol0: { value: o.ao0 || new T.Vector3() }, uVolS: { value: o.aoS || new T.Vector3(1, 1, 1) } };
  m.defines = { ...(m.defines || {}), ...(o.living ? { LIVING: 1 } : {}), ...(o.local ? { LOCALP: 1 } : {}), ...(o.ao ? { AOVOL: 1 } : {}), ...(o.brushed ? { BRUSHED: 1 } : {}), ...(o.icy ? { ICEY: 1 } : {}) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRM; varying vec3 vRM; varying vec3 vWP; varying vec3 vWN; varying vec3 vGP; varying vec3 vGN; uniform float uT;\n#if defined(ICEY)||defined(LIVING)\n varying vec3 vIP;\n#endif')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vRM=aRM;${o.vert || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wpp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wpp=instanceMatrix*wpp;
        #endif
        vGP=(modelMatrix*wpp).xyz;
        #if defined(ICEY)||defined(LIVING)
          vIP=position;
        #endif
        vGN=normalize(mat3(modelMatrix)*objectNormal);
        #ifdef LOCALP
          vWP=position; vWN=normal;
        #else
          vWP=vGP; vWN=vGN;
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRM; varying vec3 vWP; varying vec3 vWN; varying vec3 vGP; varying vec3 vGN; uniform sampler2D uDet;
      #ifdef AOVOL
        uniform highp sampler3D uVol; uniform vec3 uVol0,uVolS;
      #endif
      uniform float uDS,uGrain,uFlash,uIce,uDis,uRim,uSnow,uEm,uT; uniform vec3 uFlashC,uDisC,uRimC; vec4 gDet;
      vec4 detS(float k){ vec3 a=abs(vWN); vec2 q=a.x>a.y&&a.x>a.z?vWP.zy:(a.y>a.z?vWP.xz:vWP.xy); 
      #ifdef BRUSHED
        if(vRM.y>.5) q*=vec2(.09,3.4);
      #endif
      return texture2D(uDet,q*k); }
      #if defined(ICEY)||defined(LIVING)
        varying vec3 vIP; uniform vec3 uIceC; ${ICE_GLSL}
      #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gDet=detS(uDS); vec4 d2=detS(uDS*3.7); float gm=gDet.r-.5;
        float mk=mix(1.,.22,vRM.y); diffuseColor.rgb*=1.+(gm*.34+(d2.g-.5)*.16)*uGrain*mk;
        float wear=smoothstep(.45,1.,gDet.b)*vRM.y*uGrain*.6; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5,wear*.5);
        #ifdef LIVING
          float dn=gDet.r*.7+d2.r*.3; if(uDis>0.&&dn<uDis*1.05-.02) discard;
          float ic=uIce*smoothstep(.10,.55,gDet.r*.7+d2.r*.5); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.25+vec3(.02,.05,.10),ic*.8);
        #endif
        float sn=uSnow*smoothstep(.35,.8,normalize(vWN).y+gm*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.92,1.),sn);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(vRM.x+gm*mix(.34,.16,vRM.y)*uGrain-wear*.12,.05,1.);
        #ifdef LIVING
          roughnessFactor=mix(roughnessFactor,.16,ic*.8);
        #endif
        roughnessFactor=mix(roughnessFactor,.75,sn);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRM.y*(1.-sn);')
      .replace('#include <normal_fragment_maps>', `{ float h=(gDet.r*.6+d2.g*.22-gDet.b*.1)*.016*uGrain*mix(1.,.35,vRM.y); vec3 p=-vViewPosition; vec3 dx=dFdx(p),dy=dFdy(p); vec3 r1=cross(dy,normal),r2=cross(normal,dx); float dt=dot(dx,r1); vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2); float gl=length(g),lim=abs(dt)*.32; if(gl>lim) g*=lim/gl; vec3 nn=abs(dt)*normal-g; if(dot(nn,nn)>1e-14) normal=normalize(nn); }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        #ifdef AOVOL
          { vec3 vp=(vGP+normalize(vGN)*.09-uVol0)/uVolS; float ao=all(greaterThan(vp,vec3(0.)))&&all(lessThan(vp,vec3(1.)))?texture(uVol,vp).r:1.; ao=clamp(ao*1.55,0.,1.); ao*=ao; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=mix(ao,1.,.12); reflectedLight.directDiffuse*=mix(1.,ao,.35); reflectedLight.directSpecular*=mix(1.,ao,.5); }
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef ICEY
          if(vRM.x<.17&&vRM.y<.06){ vec3 fN=normalize(cross(dFdx(vGP),dFdy(vGP))),fV=normalize(cameraPosition-vGP); if(dot(fN,fV)<0.) fN=-fN; float sh=.16+1.25*dot(diffuseColor.rgb,vec3(.33)); totalEmissiveRadiance+=iceIn(vIP,fN,fV,uIceC.y)*uIceC.x*sh*(1.-sn); diffuseColor.rgb*=uIceC.z; }
        #endif
        totalEmissiveRadiance+=diffuseColor.rgb*vRM.z*uEm;
        float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); totalEmissiveRadiance+=uRimC*fr*uRim;
        #ifdef LIVING
          totalEmissiveRadiance+=uFlashC*uFlash; if(ic>.01) totalEmissiveRadiance+=iceIn(vIP,normalize(vGN),normalize(cameraPosition-vGP),1.7)*ic*.62;
          if(uDis>0.) totalEmissiveRadiance+=uDisC*smoothstep(.12,0.,dn-uDis)*5.;
        #endif`);
  };
  m.customProgramCacheKey = () => 'solid' + (o.living ? 1 : 0) + (o.local ? 1 : 0) + (o.vert || '') + (o.flat ? 1 : 0) + (o.ao ? 'v' : '') + (o.brushed ? 'b' : '') + (o.icy ? 'i' : '');
  return m;
}

// Collects primitives into one mesh. Colours are written per vertex, so a whole machine is one draw call.
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.r = []; this.i = []; this.m = new T.Matrix4(); this.stack = []; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.stack.push(this.m.clone()); this.m.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(s, s, s))); return this; }
  pop() { this.m = this.stack.pop(); return this; }
  // sheet: a flat outline bent or not, extruded to a thickness
  sheet(pts, depth, col, rm, o = {}) { const s = new T.Shape(); pts.forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1]))); s.closePath(); return this.geo(new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }), col, rm, o); }
  geo(g, col, rm = [0.5, 0, 0], o = {}) {
    const q = new T.Matrix4().compose(new T.Vector3(...(o.at || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.rot || [0, 0, 0]))), new T.Vector3(...(o.scale || [1, 1, 1]))).premultiply(this.m), nm = new T.Matrix3().getNormalMatrix(q);
    const P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, v = new T.Vector3(), c = col.isColor ? col : lin(col);
    for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(q); this.p.push(v.x, v.y, v.z); const a = o.ao ? o.ao(v) : 1; v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(c.r * a, c.g * a, c.b * a); this.r.push(rm[0], rm[1], rm[2]); }
    const neg = q.determinant() < 0; if (g.index) for (let k = 0; k < g.index.count; k += 3) { const a = g.index.getX(k), d = g.index.getX(k + 1), e = g.index.getX(k + 2); neg ? this.i.push(b + a, b + e, b + d) : this.i.push(b + a, b + d, b + e); } else for (let k = 0; k < P.count; k++) this.i.push(b + k);
    g.dispose(); return this;
  }
  box(w, h, d, col, rm, o = {}) { const r = Math.min(o.r ?? 0.04, Math.min(w, h, d) * 0.45); return this.geo(o.sharp ? new T.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, o.seg ?? 1, r), col, rm, o); }
  cyl(r0, r1, h, col, rm, o = {}) { return this.geo(new T.CylinderGeometry(r0, r1, h, o.seg ?? 18, 1, !!o.open), col, rm, o); }
  sph(r, col, rm, o = {}) { return this.geo(new T.SphereGeometry(r, o.seg ?? 18, o.rows ?? 12), col, rm, o); }
  tor(r, t, col, rm, o = {}) { return this.geo(new T.TorusGeometry(r, t, o.rows ?? 8, o.seg ?? 24, o.arc ?? 6.2832), col, rm, o); }
  lathe(pts, col, rm, o = {}) { return this.geo(new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), o.seg ?? 24), col, rm, o); }
  tube(pts, r, col, rm, o = {}) { return this.geo(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), false, 'catmullrom', o.tension ?? 0.1), o.seg ?? pts.length * 8, r, o.rows ?? 9), col, rm, o); }
  build() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aRM', new T.Float32BufferAttribute(this.r, 3)); g.setIndex(this.i); return g; }
}
export const STEEL = '#aeb6bf', DARK = '#23262b', IRON = '#3b4047';
export const M = { steel: [0.28, 1, 0], brushed: [0.42, 1, 0], paint: [0.45, 0.05, 0], rubber: [0.8, 0, 0], iron: [0.55, 0.9, 0], glow: [0.5, 0, 1], glass: [0.06, 0.1, 0], cloth: [0.92, 0, 0], ice: [0.12, 0.02, 0] };

// Environment light painted with soft boxes: warm factory hall or cold ice field
export function makeEnv(renderer, ice) {
  if (ice === 'studio') return studioEnv(renderer);
  const s = new T.Scene(), g = new T.BoxGeometry(1, 1, 1), put = (c, k, x, y, z, w, h, d) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: lin(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); };
  if (ice) { put('#9cc6ee', 0.75, 0, 0, 0, 40, 40, 40); put('#f4fbff', 1.1, 0, -9, 0, 38, 1, 38); put('#ffffff', 7, 9, 12, 8, 9, 1, 9); put('#5fd8ff', 3, -14, 6, -12, 3, 12, 8); put('#7a6cff', 1.6, 12, 8, -16, 12, 5, 1); put('#1d4a7a', 0.8, 0, 2, -19, 38, 6, 1); }
  else { put('#4a3226', 0.75, 0, 0, 0, 40, 40, 40); put('#2a1710', 0.7, 0, -9, 0, 38, 1, 38); put('#ffd9a0', 9, 6, 14, 6, 8, 1, 4); put('#ffe6c4', 7, -8, 14, 2, 8, 1, 3); put('#ffb35c', 5, 0, 5, -18, 9, 9, 1); put('#ff5a2a', 2.4, -16, 2, -6, 1, 8, 6); put('#57c8d8', 2.4, 17, 3, 4, 1, 8, 7); }
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, 0.035).texture; p.dispose(); return t;
}
// White photo studio: large soft boxes with dark flags between them, which is what makes steel read as steel
function studioEnv(renderer) {
  const s = new T.Scene(), g = new T.PlaneGeometry(1, 1), put = (c, k, x, y, z, w, h) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: lin(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); s.add(m); };
  const room = new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ float t=p.y*.5+.5; vec3 c=mix(vec3(.66,.64,.62),vec3(.20,.21,.23),smoothstep(.22,.5,t)); c=mix(c,vec3(.95,.97,1.),smoothstep(.56,.95,t)); gl_FragColor=vec4(c,1.); }' })); s.add(room);
  put('#ffffff', 9, -11, 12, 9, 9, 8); put('#fff6ea', 4.5, 13, 6, 8, 4, 16); put('#eef5ff', 5, -15, 3, -4, 4, 18); put('#ffffff', 3.5, 4, 15, -8, 14, 5); put('#0b0c0e', 1, 6.5, 1, 14, 3.2, 20); put('#0b0c0e', 1, -5, 0, 15, 2.4, 20); put('#15171a', 1, 15, 2, -2, 5, 16); put('#0b0c0e', 1, -13, 6, 5.5, 1.6, 16);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, 0.012).texture; p.dispose(); return t;
}
export function dotTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (kind === 'shadow') { g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.5, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); } else { g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
export { T };
