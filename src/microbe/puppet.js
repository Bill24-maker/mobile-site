// A painted cut-out that behaves like a soft body: the head tilts on the neck, hair and capes lag behind,
// arms swing, eyes blink, the chest breathes. A height map gives it volume, so it can turn and take light.
import { T } from '../shared/gfx.js';
import { RIG, POSES, ORDER } from './data.js';
const K = 1240; // picture pixels per unit, so a character is about one unit tall
const V2 = (x, y) => new T.Vector2(x, y);

export const VERT = `uniform sampler2D hm; uniform vec4 hr; uniform vec2 sz,hc; uniform float ax,nk,t,br,ti,sw,al,ar,ls,dz,hop; varying vec2 u; varying vec3 vN,vV; varying float vH; varying vec2 vP;
  vec2 rot(vec2 p,vec2 c,float a){ float s=sin(a),k=cos(a); p-=c; return vec2(p.x*k-p.y*s,p.x*s+p.y*k)+c; }
  float H(vec2 q){ return texture2D(hm,hr.xy+clamp(q,.01,.99)*hr.zw).r; }
  void main(){ u=uv; vec2 p=vec2((uv.x-.5)*sz.x,uv.y*sz.y-8./1240.); vP=p; float h=H(uv); vec2 d=(p-hc)/.27; float hd=length(d);
    float wh=smoothstep(nk-.035,nk+.05,p.y)*smoothstep(1.75,1.2,hd); float side=p.x-ax,as=abs(side);
    float wa=smoothstep(.11,.21,as)*smoothstep(.16,.30,p.y)*(1.-wh*.8); float wo=smoothstep(.72,1.35,hd)*wh;
    float up=smoothstep(0.,.55,p.y); p.y+=br*.010*up*(1.-wh*.2)+br*.004*wh; p.x+=side*br*.012*(1.-wh)*smoothstep(.2,.4,p.y);
    float lower=smoothstep(.10,.19,as)*(1.-wh)*smoothstep(.62,.30,p.y)*smoothstep(.12,.26,p.y);
    vec2 sh=vec2(ax+sign(side)*.10,nk-.045); p=mix(p,rot(p,sh,side<0.?al:ar),wa);
    p.x+=lower*(sw*.05+sin(t*2.1+p.y*9.)*.006); p=mix(p,rot(p,hc,ls+sin(t*1.9+hd*3.)*.012*wo),wo); p=mix(p,rot(p,vec2(ax,nk-.01),ti),wh); p.x+=ti*-.10*up*(1.-wh);
    float e=.012; vec2 g=vec2(H(uv+vec2(e,0.))-H(uv-vec2(e,0.)),H(uv+vec2(0.,e))-H(uv-vec2(0.,e))); vec3 n=normalize(vec3(-g*1.55,1.)); vN=normalize(normalMatrix*n); float z=(texture2D(hm,hr.xy+clamp(uv,.01,.99)*hr.zw).g-.35)*dz*(1.+wh*.55); vH=h; vec4 w=modelViewMatrix*vec4(p,z,1.); vV=-w.xyz; gl_Position=projectionMatrix*w; }`;
export const FRAG = `uniform sampler2D map; uniform vec4 mr; uniform vec2 px; uniform vec4 e1,e2; uniform float bl,sil,fl,op,rimk,night,t; uniform vec3 rim,key,silc; varying vec2 u; varying vec3 vN,vV; varying float vH; varying vec2 vP;
  vec4 tx(vec2 q){ return texture2D(map,mr.xy+q*mr.zw); }
  void lid(inout vec4 c,vec4 e,float b){ vec2 q=(u-e.xy)/e.zw; float r=length(q*vec2(.94,.90)); if(r>1.22||b<.02) return; float L=mix(1.30,-.38,b)-.16*(1.-q.x*q.x)*b; // edge of the lid, falling
    vec3 sk=(texture2D(map,mr.xy+(e.xy-vec2(0.,e.w*1.52))*mr.zw,2.5).rgb+texture2D(map,mr.xy+(e.xy+vec2(0.,e.w*1.34))*mr.zw,2.5).rgb*.35)/1.35; float in1=smoothstep(1.20,1.06,r); float ab=smoothstep(L-.03,L+.03,q.y); vec3 s=sk*(.985-.05*smoothstep(1.,-.3,q.y)); float shut=smoothstep(.75,1.,b);
    c.rgb=mix(c.rgb,s,in1*max(ab,shut)); float ln=smoothstep(.13,.05,abs(q.y-L)-.05*(1.-q.x*q.x))*smoothstep(1.06,.92,abs(q.x)); c.rgb=mix(c.rgb,vec3(.10,.035,.02),ln*in1*smoothstep(.02,.2,b)); }
  void main(){ vec4 c=tx(u); if(c.a<.01) discard; lid(c,e1,bl); lid(c,e2,bl);
    vec3 N=normalize(vN),V=normalize(vV); if(!gl_FrontFacing) N=-N; float l0=dot(tx(u+vec2(px.x*2.,0.)).rgb-tx(u-vec2(px.x*2.,0.)).rgb,vec3(.33)),l1=dot(tx(u+vec2(0.,px.y*2.)).rgb-tx(u-vec2(0.,px.y*2.)).rgb,vec3(.33)); vec3 n=normalize(N+vec3(-l0,-l1,0.)*.22);
    vec3 L=normalize(vec3(-.45,.75,.62)); float d=dot(n,L)*.5+.5; vec3 k=c.rgb*mix(vec3(.66,.62,.76),vec3(1.10,1.07,1.02),smoothstep(.22,.86,d))*key; float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); vec3 h=normalize(L+V); k+=vec3(1.,.96,.88)*pow(max(dot(n,h),0.),34.)*.20*(.4+c.g);
    float fr=pow(1.-clamp(N.z,0.,1.),1.7); float side=smoothstep(-.2,.9,N.x*.9+N.y*.35); k+=rim*fr*side*rimk*(.35+c.rgb); k*=mix(vec3(1.),vec3(.50,.56,.86),night); k+=rim*fr*night*.35;
    vec3 so=silc*(.10+.20*vH)+rim*pow(1.-clamp(N.z,0.,1.),1.3)*1.6+rim*smoothstep(.9,.2,c.a)*.6; k=mix(k,so,sil); k=mix(k,vec3(1.,.985,.94)*1.6,fl); gl_FragColor=vec4(k,c.a*op);
    #include <colorspace_fragment>
  }`;

const loader = new T.TextureLoader(), cache = new Map();
export const url = (n) => new URL('./' + n, import.meta.url).href;
export function tex(n, opt = {}) { const k = n + (opt.key || ''); if (cache.has(k)) return cache.get(k); const p = new Promise((ok, no) => loader.load(url(n), (t) => { t.colorSpace = opt.data ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = opt.wrap || T.ClampToEdgeWrapping; if (opt.data) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } ok(t); }, undefined, no)); cache.set(k, p); p.catch(() => cache.delete(k)); return p; }
const geo = new T.PlaneGeometry(1, 1, 26, 36);

export class Puppet extends T.Mesh {
  constructor(id, height, small) {
    const u = { map: { value: null }, hm: { value: height }, mr: { value: new T.Vector4(0, 0, 1, 1) }, hr: { value: new T.Vector4() }, sz: { value: V2(1, 1) }, hc: { value: V2(0, 0) }, px: { value: V2(0.002, 0.002) }, ax: { value: 0 }, nk: { value: 0.6 }, e1: { value: new T.Vector4() }, e2: { value: new T.Vector4() }, dz: { value: 0.26 }, rimk: { value: 1.1 }, key: { value: new T.Color(1, 1, 1) }, rim: { value: new T.Color(1, 0.9, 0.75) }, silc: { value: new T.Color(0.2, 0.1, 0.2) } }; for (const k of ['t', 'br', 'ti', 'sw', 'al', 'ar', 'ls', 'hop', 'bl', 'sil', 'fl', 'night']) u[k] = { value: 0 }; u.op = { value: 1 };
    super(geo, new T.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: T.DoubleSide, depthWrite: false })); this.u = u; this.who = id; this.i = ORDER.indexOf(id); this.small = small; this.frustumCulled = false; this.time = Math.random() * 9; this.next = 1 + Math.random() * 3; this.b = -1; this.lag = 0; this.vel = 0; this.px0 = 0; this.pose = ''; this.maps = {};
    if (small) { u.map.value = small; } this.set('idle');
  }
  use(pose, t) { this.maps[pose] = t; if (this.pose === pose) this.u.map.value = t; }
  set(pose) {
    if (this.pose === pose || (!this.small && this.pose && !this.maps[pose])) return; this.pose = pose; const r = RIG[this.who][pose], j = POSES.indexOf(pose), [w, h] = r.s, u = this.u; u.sz.value.set(w / K, h / K); u.hr.value.set(this.i / 5, 1 - (j + 1) / 3, 1 / 5, 1 / 3);
    if (this.small) { const k = 248 / 1260, sw = Math.min(222, Math.round(w * k)), sh = Math.round(h * k), x = this.i * 224 + Math.floor((224 - sw) / 2), y = j * 256 + 256 - sh - 2; u.mr.value.set(x / 1120, 1 - (y + sh) / 768, sw / 1120, sh / 768); u.px.value.set(1 / sw, 1 / sh); } else { if (this.maps[pose]) u.map.value = this.maps[pose]; u.px.value.set(1.4 / w, 1.4 / h); }
    const X = (x) => (x + 24) / w, Y = (y) => 1 - (y + 24) / h, e = r.e; u.e1.value.set(X(e[0]), Y(e[1]), e[4] * 1.06 / w, e[5] / h); u.e2.value.set(X(e[2]), Y(e[3]), e[4] * 1.06 / w, e[5] / h); const mx = (X((e[0] + e[2]) / 2) - 0.5) * w / K; u.hc.value.set(mx, (h - 24 - (e[1] + e[3]) / 2 + 46) / K); u.nk.value = (h - 24 - r.n) / K; u.ax.value = mx * 0.8;
  }
  // m: {tilt, arm, amp} extra motion on top of breathing
  live(dt, m = {}) {
    const u = this.u; this.time += dt; const t = this.time; u.t.value = t; u.br.value = Math.sin(t * 2.3) * (m.amp ?? 1); this.next -= dt; if (this.next < 0) { this.b = 0; this.next = Math.random() < 0.22 ? 0.22 : 1.8 + Math.random() * 3.4; } if (this.b >= 0) { this.b += dt; const k = this.b / 0.2; u.bl.value = k < 0.4 ? k / 0.4 : k < 0.55 ? 1 : Math.max(0, 1 - (k - 0.55) / 0.45); if (k >= 1) { this.b = -1; u.bl.value = 0; } }
    const tilt = (m.tilt || 0) + Math.sin(t * 0.9) * 0.022, x = this.position.x + tilt * 2.2 + this.rotation.z * 3; const a = (tilt * 1.0 + (this.px0 - x) * 1.6 - this.lag) * 90 - this.vel * 9; this.px0 += (x - this.px0) * Math.min(1, dt * 10); this.vel += a * Math.min(dt, 0.03); this.lag += this.vel * Math.min(dt, 0.03); this.lag = Math.max(-0.3, Math.min(0.3, this.lag));
    u.ti.value = tilt; u.ls.value = -this.lag * 0.55; u.sw.value = -this.lag * 2.2 + Math.sin(t * 1.4) * 0.25; const arm = m.arm || 0; u.al.value = Math.sin(t * 2.3 + 0.4) * 0.03 + arm; u.ar.value = -Math.sin(t * 2.3) * 0.03 - (m.arm2 ?? arm);
  }
}
