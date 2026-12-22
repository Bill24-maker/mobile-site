// Six vegetables with skins and true cut faces. When a slice is cut, the shader intersects the
// view ray with the knife plane and paints the inside of that vegetable there (seeds, rings, cob).
import { T, lin, rand } from '../shared/gfx.js';

const KIND = { tomato: 0, carrot: 1, pepper: 2, shiitake: 3, onion: 4, corn: 5, green: 6 };
const SKIN = `
float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15; }
void skin(vec3 p,out vec3 c,out float ro,out float coat){
  float a=atan(p.z,p.x),n=fb(vec2(a*3.,p.y*7.)); coat=0.; ro=.5; c=vec3(.5);
  #if KIND==0
    c=mix(vec3(.50,.008,.004),vec3(.62,.025,.006),n); c=mix(c,vec3(.62,.20,.02),smoothstep(.31,.44,p.y)*.5*(.4+n)); float sp=smoothstep(.78,.86,vn(vec2(a*34.,p.y*60.))); c=mix(c,vec3(.72,.20,.05),sp*.16); ro=.24; coat=1.;
  #elif KIND==1
    float y=p.y; float ln=smoothstep(.62,.95,vn(vec2(a*2.2,y*46.)))*smoothstep(.3,.7,vn(vec2(a*5.,y*13.))); c=mix(vec3(.78,.15,.004),vec3(.86,.24,.012),n); c=mix(c,vec3(.38,.10,.015),ln*.55); c=mix(c,vec3(.30,.26,.05),smoothstep(.44,.5,y)*.8); ro=.46+ln*.2; coat=.35;
  #elif KIND==2
    c=mix(vec3(.84,.36,.002),vec3(.90,.47,.006),n); c=mix(c,vec3(.55,.45,.03),smoothstep(.34,.46,p.y)*.4); ro=.2; coat=1.;
  #elif KIND==3
    float r=length(p.xz); float ck=smoothstep(.55,.72,vn(vec2(a*4.,r*11.))*.6+vn(p.xz*13.)*.5)*smoothstep(.5,.12,r); vec3 cap=mix(vec3(.20,.085,.035),vec3(.33,.16,.075),n); cap=mix(cap,vec3(.78,.62,.44),ck*.8); vec3 un=vec3(.80,.68,.50)*(.72+.28*step(.5,fract(a*24.))); float up=smoothstep(-.03,.015,p.y); c=mix(un,cap,up); if(r<.17&&p.y<-.02) c=vec3(.80,.69,.52)*(.8+.3*n); ro=.78;
  #elif KIND==4
    float l=abs(sin(a*13.+n*1.4)); c=mix(vec3(.52,.23,.07),vec3(.74,.43,.17),n); c=mix(c,vec3(.33,.12,.035),smoothstep(.10,.0,l)*.6); c*=.88+.25*vn(vec2(a*40.,p.y*5.)); c=mix(c,vec3(.66,.52,.32),smoothstep(.42,.6,p.y)); ro=.34; coat=.5;
  #elif KIND==5
    c=mix(vec3(.90,.52,.03),vec3(.96,.70,.11),vn(vec2(a*2.6,p.y*15.))); ro=.3; coat=.8;
  #else
    float v=smoothstep(.06,.0,abs(fract(a*2.)-.5)); c=mix(vec3(.10,.22,.035),vec3(.24,.38,.08),fb(p.xy*9.)); ro=.55; 
  #endif
}
void inside(vec2 q,out vec3 c,out float ro){ float r=length(q),a=atan(q.y,q.x),n=fb(q*22.); ro=.32; c=vec3(.8);
  #if KIND==0
    float R=.46; float w=smoothstep(R-.02,R-.07,r); float seg=abs(sin(a*2.5+.4)); float loc=w*smoothstep(.16,.24,r)*smoothstep(.22,.42,seg); c=mix(vec3(.62,.045,.014),vec3(.72,.09,.028),n); c=mix(c,vec3(.52,.07,.012),loc); vec2 g=vec2(a*9.,r*13.); vec2 id=floor(g); vec2 f=fract(g)-.5+(vec2(hh(id),hh(id+4.))-.5)*.4; float sd=smoothstep(.36,.24,length(f*vec2(1.,1.5)))*loc; c=mix(c,vec3(.86,.62,.26),sd); c=mix(c,vec3(.78,.26,.12),smoothstep(.12,.04,r)*.7); ro=mix(.3,.12,loc);
  #elif KIND==1
    c=mix(vec3(.84,.22,.012),vec3(.89,.30,.025),n); c=mix(c,vec3(.90,.42,.06),smoothstep(.10,.085,r)); c=mix(c,vec3(.78,.22,.02),smoothstep(.02,.0,abs(r-.098))*.6); c*=.92+.12*sin(a*30.);
  #elif KIND==2
    float R=.40+.03*cos(a*4.); float wall=smoothstep(R-.10,R-.075,r); vec3 fl=mix(vec3(.93,.62,.10),vec3(.96,.74,.24),n); vec3 hole=vec3(.36,.19,.02)*(.5+r); c=mix(hole,fl,wall); float rib=smoothstep(.05,.02,abs(sin(a*2.+.7))*r)*step(r,R); c=mix(c,vec3(.95,.78,.42),rib*.85); float s=smoothstep(.19,.16,r); vec2 id=floor(q*24.); c=mix(c,mix(vec3(.9,.8,.55),vec3(.93,.86,.66),hh(id)),s*(.55+.45*step(.35,hh(id+2.)))); ro=.25;
  #elif KIND==3
    c=mix(vec3(.86,.76,.60),vec3(.93,.86,.72),n); ro=.7;
  #elif KIND==4
    float k=fract(r*13.+n*.12); c=mix(vec3(.90,.88,.80),vec3(.97,.96,.90),k); c=mix(c,vec3(.62,.66,.38),smoothstep(.12,.0,k)*.38); c=mix(c,vec3(.80,.84,.55),smoothstep(.12,.02,r)*.7); ro=.22;
  #elif KIND==5
    float cb=smoothstep(.19,.175,r); float kn=abs(sin(a*8.)); c=mix(vec3(.93,.62,.06),vec3(.97,.80,.24),smoothstep(.2,.3,r)); c=mix(c,vec3(.72,.42,.03),smoothstep(.14,.0,kn)); c=mix(c,mix(vec3(.93,.89,.72),vec3(.84,.76,.52),smoothstep(.10,.06,r)),cb); ro=.3;
  #endif
}`;

export function foodMaterial(kind, shared) {
  const m = new T.MeshPhysicalMaterial({ roughness: 0.4, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.2, side: T.DoubleSide, envMapIntensity: 0.62 });
  const u = m.userData.u = { uClip: { value: new T.Vector4(0, 1, 0, 0) }, uCut: { value: new T.Vector2(-9, 9) }, uCook: { value: 0 }, uWet: { value: 0 }, uTop: { value: 99 }, ...shared };
  m.defines = { ...m.defines, KIND: KIND[kind], AOVOL: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying vec3 vG; varying vec3 vGNf; varying vec3 vCam;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vL=position; vG=(modelMatrix*vec4(transformed,1.)).xyz; vGNf=normalize(mat3(modelMatrix)*objectNormal); vCam=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying vec3 vG; varying vec3 vGNf; varying vec3 vCam; uniform vec4 uClip; uniform vec2 uCut; uniform float uCook,uWet,uTop; uniform highp sampler3D uVol; uniform vec3 uVol0,uVolS; uniform mat4 modelViewMatrix; bool gCut; float gRo,gCoat; ' + SKIN)
      .replace('#include <color_fragment>', `if(vG.y>uTop) discard; vec3 ax=uClip.xyz; float d0=dot(vL,ax); if(uClip.w>0.&&(d0<uCut.x||d0>uCut.y)) discard; gCut=uClip.w>0.&&!gl_FrontFacing; gCoat=0.;
        if(gCut){ vec3 rd=normalize(vL-vCam); float den=dot(rd,ax); float lim=den<0.?uCut.y:uCut.x; vec3 hp=vCam+rd*(lim-dot(vCam,ax))/den; vec3 e1=normalize(cross(ax,vec3(.13,.2,1.))),e2=cross(ax,e1); inside(vec2(dot(hp,e1),dot(hp,e2)),diffuseColor.rgb,gRo); gCoat=.35; }
        else skin(vL,diffuseColor.rgb,gRo,gCoat);
        float ck=uCook*(.55+.45*fb(vL.xy*6.+vL.z*4.)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.42,.30)+vec3(.02,.008,0.),ck); gRo=mix(gRo,gRo*.8,ck); gRo=mix(gRo,gRo*.55,uWet); gCoat=max(gCoat,uWet);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRo;')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        if(gCut){ vec3 rdv=normalize(vL-vCam); vec3 an=dot(rdv,uClip.xyz)<0.?uClip.xyz:-uClip.xyz; normal=normalize((modelViewMatrix*vec4(an,0.)).xyz); nonPerturbedNormal=normal; }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat*=gCoat;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { vec3 vp=(vG+vGNf*.12-uVol0)/uVolS; float ao=all(greaterThan(vp,vec3(0.)))&&all(lessThan(vp,vec3(1.)))?texture(uVol,vp).r:1.; ao=clamp(ao*1.6,0.,1.); ao*=.55+.45*smoothstep(-.9,.35,vGNf.y); reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; }`);
  };
  m.customProgramCacheKey = () => 'food' + kind; return m;
}
const lathe = (pts, seg = 40) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg);
function warp(g, f) { const a = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); f(v); a.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); seam(g); return g; }
function seam(g) { const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = (i) => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`; for (let i = 0; i < p.count; i++) { const q = m.get(k(i)) || [0, 0, 0]; q[0] += n.getX(i); q[1] += n.getY(i); q[2] += n.getZ(i); m.set(k(i), q); } for (let i = 0; i < p.count; i++) { const q = m.get(k(i)), l = Math.hypot(...q) || 1; n.setXYZ(i, q[0] / l, q[1] / l, q[2] / l); } }
function leafy(list) { // small green parts share one mesh
  const P = [], N = [], I = []; for (const [g, m] of list) { g.applyMatrix4(m); const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); } if (g.index) for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(b + i); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setIndex(I); return o;
}
const mx = (x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(...s));
const blade = (w, h, bend) => { const g = new T.PlaneGeometry(w, h, 2, 6); g.translate(0, h / 2, 0); return warp(g, (v) => { const t = v.y / h; v.x *= Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.8)) ** 0.8; v.z = bend * t * t + Math.abs(v.x) * 0.35; }); };

// geometry list: [name, body, green parts or null, lying rotation, cut axis in body space]
export function makeFoods() {
  const r = rand(5), F = [];
  F.push({ kind: 'tomato', body: warp(new T.SphereGeometry(0.5, 30, 20), (v) => { const a = Math.atan2(v.z, v.x), q = Math.hypot(v.x, v.z), s = 1 + 0.035 * Math.cos(a * 5) * (0.4 + v.y) + 0.02 * Math.sin(a * 2 + 1), d = Math.exp(-q * q * 30) * 0.1; v.x *= s; v.z *= s; v.y = v.y * 0.83 - d * Math.sign(v.y); }), green: leafy([...Array(5)].flatMap((_, i) => [[blade(0.1, 0.34, -0.1), mx(0, 0.33, 0, -1.32 - r() * 0.25, i * 1.2566 + r() * 0.3, 0)]]).concat([[new T.CylinderGeometry(0.02, 0.028, 0.16, 8), mx(0.01, 0.39, 0, 0.2, 0, 0.1)]])), rot: [0.25, 0, 0.12], axis: [1, 0, 0], y: 0.4 });
  F.push({ kind: 'carrot', body: warp(lathe([[0, -0.78], [0.025, -0.74], [0.07, -0.55], [0.11, -0.3], [0.155, 0.02], [0.185, 0.3], [0.185, 0.42], [0.14, 0.49], [0.06, 0.505], [0, 0.5]], 24), (v) => { const a = Math.atan2(v.z, v.x), k = 1 + 0.025 * Math.sin(v.y * 34 + a) + 0.02 * Math.sin(v.y * 13); v.x = v.x * k + 0.03 * Math.sin(v.y * 3); v.z *= k; }), green: leafy([...Array(6)].map((_, i) => [new T.CylinderGeometry(0.014, 0.024, 0.2 + r() * 0.14, 6), mx(Math.cos(i) * 0.035, 0.58, Math.sin(i) * 0.035, Math.sin(i) * 0.3, 0, -Math.cos(i) * 0.3)])), rot: [0, 0, 1.5708], axis: [0, 1, 0], y: 0.19 });
  F.push({ kind: 'pepper', body: warp(new T.SphereGeometry(0.46, 32, 20), (v) => { const a = Math.atan2(v.z, v.x), q = Math.hypot(v.x, v.z), t = v.y / 0.46, k = 1 + 0.085 * Math.cos(a * 4) * (0.65 - t * 0.35); const box = Math.pow(1 - Math.min(1, Math.abs(t)) ** 4, 0.25) / Math.max(0.3, Math.sqrt(1 - Math.min(0.999, t * t))); const s = k * Math.min(1.35, box) * (1 - 0.09 * (t < 0 ? -t : 0)); v.x *= s; v.z *= s; v.y = v.y * 1.08 - Math.exp(-q * q * 26) * 0.12 * Math.sign(v.y) + (t < -0.5 ? 0.035 * Math.cos(a * 4) : 0); }), green: leafy([[new T.CylinderGeometry(0.035, 0.05, 0.3, 10), mx(0.02, 0.5, 0, 0.25, 0, -0.2)], [new T.CylinderGeometry(0.05, 0.12, 0.05, 12), mx(0, 0.385, 0)]]), rot: [0.15, 0.3, 0.1], axis: [1, 0, 0], y: 0.46 });
  F.push({ kind: 'shiitake', body: warp(lathe([[0, 0.3], [0.12, 0.295], [0.27, 0.24], [0.4, 0.13], [0.47, 0.01], [0.455, -0.05], [0.41, -0.06], [0.3, -0.03], [0.12, -0.02], [0.105, -0.1], [0.1, -0.26], [0.115, -0.36], [0.08, -0.39], [0, -0.39]], 30), (v) => { const a = Math.atan2(v.z, v.x), q = Math.hypot(v.x, v.z); const k = 1 + 0.03 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7); v.x *= k; v.z *= k; if (q > 0.25) v.y += 0.025 * Math.sin(a * 2); }), green: null, rot: [0.1, 0, 0.1], axis: [1, 0, 0], y: 0.36 });
  F.push({ kind: 'onion', body: warp(lathe([[0, -0.4], [0.06, -0.41], [0.24, -0.36], [0.4, -0.2], [0.47, 0.0], [0.43, 0.18], [0.28, 0.34], [0.12, 0.44], [0.055, 0.56], [0.04, 0.7], [0.02, 0.72], [0, 0.72]], 30), (v) => { const a = Math.atan2(v.z, v.x), k = 1 + 0.012 * Math.sin(a * 9) + 0.02 * Math.sin(a * 2); v.x *= k; v.z *= k; if (v.y > 0.45) { v.x += (v.y - 0.45) * 0.3; } }), green: null, rot: [0.2, 0, 0.35], axis: [1, 0, 0], y: 0.42 });
  F.push({ kind: 'corn', body: warp(lathe([[0, -0.7], [0.1, -0.7], [0.2, -0.6], [0.265, -0.3], [0.27, 0.05], [0.235, 0.38], [0.15, 0.62], [0.06, 0.74], [0, 0.76]].flatMap((p, i, A) => i < A.length - 1 ? [0, 0.25, 0.5, 0.75].map((t) => [p[0] + (A[i + 1][0] - p[0]) * t, p[1] + (A[i + 1][1] - p[1]) * t]) : [p]), 64), (v) => { const a = Math.atan2(v.z, v.x), q = Math.hypot(v.x, v.z); if (q < 0.05) return; const row = Math.abs(Math.sin(a * 8)), k = Math.abs(Math.sin(v.y * 30)); const h = Math.pow(row, 0.5) * Math.pow(k, 0.5) * 0.035 - 0.02; v.x *= 1 + h / q; v.z *= 1 + h / q; }), green: leafy([...Array(5)].map((_, i) => [blade(0.34, 0.95 + r() * 0.2, 0.22), mx(Math.sin(i * 1.2566) * 0.19, -0.74, Math.cos(i * 1.2566) * 0.19, 0.12, i * 1.2566, 0)])), rot: [0, 0.2, 1.5708], axis: [0, 1, 0], y: 0.29 });
  return F;
}
