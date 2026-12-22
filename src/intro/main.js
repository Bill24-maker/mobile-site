// Opening of the home page: a drone comes down a dark hall behind a pane of glass, breaks through and leaves the screen.
// The canvas lies over the whole page. The hall is only visible between the top bar and the dock, so whatever
// passes in front of those two bars reads as being outside the phone.
import * as T from 'three'; import { sheet, hubs } from './morph.js'; import { shatter } from './glass.js';

const HIT = 1.25, LEN = 2.75, D = 3, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const COMMON = `precision highp float; uniform vec2 uRes; uniform float uAsp,uRev,uT,uDz; uniform vec2 uC; uniform vec4 uWin; uniform vec2 uShake; uniform sampler2D uBack,uPage;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);} float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
vec2 plane(vec2 uv){return vec2((uv.x*2.-1.)*uAsp,uv.y*2.-1.);}
float inside(vec2 p){return step(uWin.x,p.x)*step(p.x,uWin.y)*step(uWin.z,p.y)*step(p.y,uWin.w);}
// 0 = the dark hall, 1 = the page has taken over. Opens from the point of impact with a ragged front
float open_(vec2 p){vec2 d=p-uC;float r=length(d),a=atan(d.y,d.x);return 1.-smoothstep(uRev-.34,uRev,r*(1.+.22*(ns(vec2(a*2.6+7.,uRev*1.4))-.5)+.1*sin(a*9.)));}
float lit(vec2 p){return max(open_(p),1.-inside(p));} // the bars above and below are page from the start
vec3 behind(vec2 uv){uv=clamp(uv,.002,.998);return mix(texture2D(uBack,uv).rgb,texture2D(uPage,uv).rgb,lit(plane(uv)));}`;

// the hall: a plain box seen from inside, lamps that switch on as the drone passes under them
const HALL = `
float lamp(vec2 q,float soft){float k=3.4,i=floor(q.y/k),y=(q.y/k-i-.5)*k;float on=smoothstep(-2.4,.6,uDz-((i+.5)*k));float fl=on<.98&&on>.05?step(.35,h1(floor(uT*38.)+i)):1.;
 float b=smoothstep(.95+soft,.95-soft,abs(y))*smoothstep(.17+soft,.17-soft,abs(abs(q.x)-.86));return b*(on*fl*1.0+.045);}
vec3 hall(vec2 p){vec3 ro=vec3(uShake,3.),rd=normalize(vec3(p-uShake,-3.));const vec3 B=vec3(1.75,1.5,0.);
 if(abs(rd.x)<1e-4)rd.x=1e-4;if(abs(rd.y)<1e-4)rd.y=1e-4;float tx=((rd.x>0.?B.x:-B.x)-ro.x)/rd.x,ty=((rd.y>0.?B.y:-B.y)-ro.y)/rd.y,t=min(tx,ty);vec3 q=ro+rd*t;float z=q.z,fog=exp(z*.052);vec3 c;
 if(ty<tx){ if(rd.y>0.){float seam=smoothstep(.03,.0,abs(fract(z*.294)-.5)-.47);c=vec3(.030,.033,.037)*(1.-.5*seam)+vec3(1.,.985,.95)*lamp(vec2(q.x,z),.02)*1.25;}
   else {float g=ns(q.xz*vec2(9.,2.4))*.5+ns(q.xz*31.)*.5,r=lamp(vec2(q.x*(1.+.05*g),z*1.02+g*.35),.24+.14*g);c=vec3(.021,.023,.026)*(1.+.7*g)+vec3(.92,.95,1.)*r*.34*(.55+.7*g);} }
 else {float s=q.x>0.?1.:0.,pan=fract(z*.42),j=smoothstep(.018,.0,min(pan,1.-pan)),w=ns(vec2(z*.42*3.,q.y*2.))*.4+.8,near=0.;float i=floor(z/3.4);float on=smoothstep(-2.4,.6,uDz-((i+.5)*3.4));near=on*(.55+.45*cos((z/3.4-i-.5)*3.1))*smoothstep(-1.5,1.4,q.y);
   c=vec3(.028,.031,.034)*w+vec3(.24,.25,.26)*near*w;c*=1.-.65*j;float st=smoothstep(.115,.105,abs(q.y+.32));c=mix(c,vec3(.89,.03,.075)*(.10+.95*near+.0),st);c*=1.-.5*smoothstep(.03,.0,abs(q.y+1.42)); }
 c*=fog; vec2 e=abs(p-vec2(0.,.012))-vec2(.030,.040);float door=smoothstep(.004,-.003,max(e.x,e.y));c+=vec3(.90,.94,1.)*door*.85+vec3(.36,.39,.43)*exp(-dot(p,p)*26.)*.10;float sp=smoothstep(.034,.0,abs(p.x))*smoothstep(-.03,-.05,p.y)*exp((p.y+.03)*9.);c+=vec3(.5,.53,.58)*sp*.22;return c;}`;
const QV = 'varying vec2 vUv; void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';

// flat colours and text of one bar, taken from the live layout
function paint(x, root, white) {
  const b0 = root.getBoundingClientRect(); if (white) { x.fillStyle = '#fff'; x.fillRect(b0.left, b0.top, b0.width, b0.height); }
  const walk = document.createTreeWalker(root, 5); let n = root; x.textBaseline = 'alphabetic';
  while (n) {
    if (n.nodeType === 1) { const c = getComputedStyle(n), b = n.getBoundingClientRect(); if (b.width && !/, 0\)$|transparent/.test(c.backgroundColor)) { x.fillStyle = c.backgroundColor; x.fillRect(b.left, b.top, b.width, b.height); } if (parseFloat(c.borderTopWidth)) { x.fillStyle = c.borderTopColor; x.fillRect(b.left, b.top, b.width, parseFloat(c.borderTopWidth)); } if (parseFloat(c.borderBottomWidth)) { x.fillStyle = c.borderBottomColor; x.fillRect(b.left, b.bottom - 1.5, b.width, 1.5); } }
    else if (n.data.trim()) { const g = document.createRange(); g.selectNodeContents(n); const b = g.getBoundingClientRect(), c = getComputedStyle(n.parentElement), f = parseFloat(c.fontSize); if (b.width) { x.fillStyle = c.color; x.font = `${c.fontWeight} ${f}px ${c.fontFamily}`; x.fillText(n.data.trim(), b.left, b.top + b.height / 2 + f * 0.36, b.width + 2); } }
    n = walk.nextNode();
  }
}

export async function mount(host, opts = {}) {
  const base = opts.base || new URL('../intro/', import.meta.url).href, cv = document.createElement('canvas'); cv.className = 'intro-cv';
  const r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance', stencil: false }); r.autoClear = false; r.setClearColor(0, 0);
  let W = innerWidth, H = innerHeight; const big = Math.max(W, H) > 1100, dpr = Math.min(devicePixelRatio || 1, big ? 1.5 : 2); r.setPixelRatio(dpr); r.setSize(W, H, false);
  const load = (n) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => { const t = new T.Texture(i); t.colorSpace = T.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; ok(t); }; i.onerror = no; i.src = base + n + '.webp'; });
  const [t1, t2, t3, tg, tc] = await Promise.all(['d1', 'd2', 'd3', 'glass', 'chips'].map(load)); if (opts.dead && opts.dead()) { r.dispose(); throw new Error('late'); }

  const asp = W / H, px = (e, k, d) => { const n = document.querySelector(e); if (!n || !n.getClientRects().length || getComputedStyle(n).position !== 'fixed') return d; return n.getBoundingClientRect()[k]; }, top = px('.top', 'bottom', 0), bot = px('.dock', 'top', H), wy1 = 1 - 2 * top / H, wy0 = 1 - 2 * bot / H, cy = (wy0 + wy1) / 2 + 0.02;
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // what the page looks like once it is there, drawn from the real positions: only used to be seen bent through the glass
  const pc = document.createElement('canvas'); { const k = Math.min(1, 900 / H); pc.width = Math.round(W * k); pc.height = Math.round(H * k); const x = pc.getContext('2d'); x.scale(k, k); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); const box = (e) => { const n = document.querySelector(e); return n && n.getClientRects().length ? n.getBoundingClientRect() : null; }; let b = box('.line img'); const im = document.querySelector('.line img'); if (b && im && im.complete && im.naturalWidth) { const q = Math.min(b.width / im.naturalWidth, b.height / im.naturalHeight), w = im.naturalWidth * q, h = im.naturalHeight * q; try { x.drawImage(im, b.left + (b.width - w) / 2, b.top + b.height - h, w, h); } catch (e) { /* not ready */ } }
    x.fillStyle = '#111'; x.textBaseline = 'top'; document.querySelectorAll('.ht .ch').forEach((n) => { const q = n.getBoundingClientRect(), s = parseFloat(getComputedStyle(n).fontSize); x.font = '900 ' + s + 'px "THU Display","Noto Sans TC",sans-serif'; x.fillText(n.textContent, q.left, q.top + s * 0.1); });
    for (const e of ['.hu', '.play', '.top', '.dock']) { const n = document.querySelector(e); if (n && n.getClientRects().length) paint(x, n, e === '.top' || e === '.dock'); } }
  const page = new T.CanvasTexture(pc); page.colorSpace = T.NoColorSpace; page.generateMipmaps = false; page.minFilter = T.LinearFilter;
  const back = new T.WebGLRenderTarget(Math.round(W * dpr * 0.42), Math.round(H * dpr * 0.42), { depthBuffer: false });

  const G = { uRes: { value: new T.Vector2(W * dpr, H * dpr) }, uAsp: { value: asp }, uRev: { value: 0 }, uT: { value: 0 }, uDz: { value: -30 }, uC: { value: new T.Vector2(0, cy) }, uWin: { value: new T.Vector4(-asp, asp, wy0, wy1) }, uShake: { value: new T.Vector2() }, uBack: { value: back.texture }, uPage: { value: page } };
  const cam = new T.PerspectiveCamera(2 * Math.atan(1 / D) * 180 / Math.PI, asp, 0.02, 60); cam.position.set(0, 0, D);
  const M = (o) => new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, ...o, uniforms: { ...G, ...(o.uniforms || {}) }, fragmentShader: COMMON + o.fragmentShader }), quad = new T.PlaneGeometry(2, 2), full = (m) => { const o = new T.Mesh(quad, m); o.frustumCulled = false; return o; };

  // 1 hall, with the shadow the drone throws on the page once it is outside
  const uSh = { value: new T.Vector4(0, 0, 1, 0) }, hall = full(M({ uniforms: { uSh }, vertexShader: QV, fragmentShader: HALL + `varying vec2 vUv; uniform vec4 uSh; void main(){vec2 p=plane(vUv);float w=inside(p),l=open_(p);vec3 c=hall(p);
    vec2 e=vec2(min(p.x-uWin.x,uWin.y-p.x),min(p.y-uWin.z,uWin.w-p.y));c*=.45+.55*smoothstep(0.,.09,min(e.x+.03,e.y));
    float a=w*(1.-l);vec3 o=c*a;float rim=w*l*(1.-l)*4.;o+=vec3(1.)*rim*.55;a=max(a,rim*.55);
    vec2 d=(p-uSh.xy)/uSh.z;float s=uSh.w*exp(-dot(d*vec2(1.,1.7),d*vec2(1.,1.7))*1.5)*(1.-a);a+=s*(1.-a);gl_FragColor=vec4(o,a);}` }));
  const hallB = full(M({ blending: T.NoBlending, vertexShader: QV, fragmentShader: HALL + 'varying vec2 vUv; void main(){gl_FragColor=vec4(hall(plane(vUv)),1.);}' }));

  // 2 the drone: three pictures, one moving surface, four spinning propellers
  const uD = { uLit: { value: 0.3 }, uRim: { value: 1 }, uBlur: { value: 0 }, uClip: { value: 1 } }, DV = 'attribute vec2 aPrev,aNext; uniform float kP,kN; varying vec2 vUv; varying vec3 vW; void main(){vUv=uv;vec3 p=position;p.xy+=aPrev*kP+aNext*kN;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
  const DF = `varying vec2 vUv; varying vec3 vW; uniform sampler2D map; uniform float uA,uLit,uRim,uBlur,uClip; void main(){ if(uClip>.5&&vW.z<0.&&inside(plane(gl_FragCoord.xy/uRes))<.5) discard; vec4 s=vec4(0.);
    if(uBlur<.004){s=texture2D(map,vUv);s.rgb*=s.a;}else{float j=h2(gl_FragCoord.xy);for(int i=0;i<7;i++){vec4 q=texture2D(map,mix(vUv,vec2(.5,.36),uBlur*(float(i)+j)/7.));s+=vec4(q.rgb*q.a,q.a);}s/=7.;}
    vec2 dx=vec2(.0,.030);float m=texture2D(map,vUv+dx,2.6).a,e=smoothstep(.75,.0,m);vec3 c=s.rgb*uLit;c+=s.a*vec3(.93,.97,1.)*e*uRim*(.25+.75*dot(s.rgb,vec3(.5)));gl_FragColor=vec4(c,s.a)*uA;}`;
  const drone = new T.Group(), view = (tex, key, prev, next) => { const m = new T.Mesh(sheet(T, key, prev, next), M({ side: T.DoubleSide, uniforms: { map: { value: tex }, uA: { value: 1 }, kP: { value: 0 }, kN: { value: 0 }, ...uD }, vertexShader: DV, fragmentShader: DF })); m.frustumCulled = false; drone.add(m); return m; };
  for (const t of [t1, t2, t3]) { t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; } const v2 = view(t2, 'd2', null, 'd1'), v1 = view(t1, 'd1', 'd2', 'd3'), v3 = view(t3, 'd3', 'd1', null);
  const uSpin = { value: 0 }, props = [0, 1, 2, 3].map((i) => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), M({ side: T.DoubleSide, uniforms: { uSpin, uDir: { value: i % 3 ? 1 : -1 }, ...uD }, vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){vUv=position.xy;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform float uSpin,uDir,uLit,uClip; void main(){ if(uClip>.5&&vW.z<0.&&inside(plane(gl_FragCoord.xy/uRes))<.5) discard; float r=length(vUv),a=atan(vUv.y,vUv.x)*uDir;if(r>1.)discard;
    float tw=a-uSpin+.35*(1.-r),b=pow(.5+.5*cos(tw*2.),5.),g=pow(.5+.5*cos(tw*2.-.9),2.),body=smoothstep(.07,.13,r)*smoothstep(1.,.985,r),ch=mix(.5,1.,smoothstep(.95,.3,r));
    float al=body*(.20+.20*g+.55*b*ch);vec3 c=vec3(.085,.09,.098)+vec3(.16,.165,.17)*g*b;float tip=smoothstep(.915,.925,r)*smoothstep(1.,.99,r);c=mix(c,vec3(.72,.03,.055),tip*.8);al=max(al,tip*(.16+.5*b));float sh=pow(max(0.,cos(a*uDir-1.9)),14.)+pow(max(0.,cos(a*uDir+1.2)),18.)*.7;c+=vec3(.95,.98,1.)*sh*(.20+.5*b)*body;
    gl_FragColor=vec4(c*(.5+.7*uLit)*al,al);}` })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = i < 2 ? 5 : -1; drone.add(m); return m; });
  v2.renderOrder = 1; v1.renderOrder = 2; v3.renderOrder = 3;

  // 3 the pane while it is whole: only what it reflects. 4 the photographed fracture, added as light
  const uP = { value: 1 }, pane = full(M({ uniforms: { uP }, vertexShader: QV, fragmentShader: `varying vec2 vUv; uniform float uP; void main(){vec2 p=plane(vUv);float w=inside(p);vec2 q=(p-uC)/vec2(max(uAsp,.5),1.);float s=q.x*.8+q.y*.62,m=uT*2.0-1.75;
    float a=smoothstep(.20,.0,abs(s-m))*.30+smoothstep(.035,.0,abs(s-m-.29))*.34+smoothstep(.05,.0,abs(s-m+.33))*.16;a*=.75+.25*ns(p*3.);float st=smoothstep(.9,-.2,length((q-vec2(-.72,.78))*vec2(1.,.8)))*.10;float du=step(.9965,h2(floor(gl_FragCoord.xy/2.)))*.22*ns(p*4.);vec2 e=vec2(min(p.x-uWin.x,uWin.y-p.x),min(p.y-uWin.z,uWin.w-p.y));float ed=smoothstep(.012,.0,e.y)*.5;
    vec3 c=vec3(.93,.98,1.)*(a+st+du)+vec3(.62,.86,.79)*ed*.7;gl_FragColor=vec4(c*w*uP,0.);}` }));
  const uK = { uG: { value: tg }, uGrow: { value: 0 }, uZoom: { value: 1 }, uKa: { value: 0 } }, crack = full(M({ uniforms: uK, vertexShader: QV, fragmentShader: `varying vec2 vUv; uniform sampler2D uG; uniform float uGrow,uZoom,uKa; void main(){vec2 p=plane(vUv),d=p-uC;float r=length(d),a=atan(d.y,d.x);float half_=max(uAsp*1.04,(uWin.w-uWin.z)*.5*.76);vec2 q=d/uZoom/half_*vec2(.5,.375)+vec2(.506,.512);
    float f=uGrow*(1.+.5*(ns(vec2(a*5.,3.))-.5));float m=smoothstep(f,f-.05,r)*inside(p)*step(abs(q.x-.5),.5)*step(abs(q.y-.5),.5);vec3 c=texture2D(uG,q).rgb;c=c*c*1.35+c*.55;c+=vec3(.95,1.,1.)*smoothstep(.09,.0,abs(r-f))*c*2.*step(uGrow,2.2);gl_FragColor=vec4(c*m*uKa,0.);}` }));

  // 5 the solid pieces
  const uS = { uTau: { value: 0 }, uShow: { value: 0 } }, shards = new T.Mesh(shatter(T, { x0: -asp, x1: asp, y0: wy0, y1: wy1, cx: 0, cy, rnd }), M({ transparent: true, depthTest: true, depthWrite: true, blending: T.CustomBlending, uniforms: uS, vertexShader: `attribute float aEdge; attribute vec3 aCen; attribute vec4 aAxis,aVel; uniform float uTau; varying vec3 vN,vP; varying float vE,vZ,vR; vec3 rot(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
    void main(){float t=max(0.,uTau-aCen.z),pre=smoothstep(aCen.z-.05,aCen.z,uTau);float a=aAxis.w*t+pre*.05*(aVel.w-.5)*2.;vec3 p=rot(position,aAxis.xyz,a);vec3 o=aVel.xyz*t+vec3(0.,-1.05*t*t,0.);p+=vec3(aCen.xy,0.)+o+vec3(0.,0.,pre*.012*aVel.w);vN=normalize(rot(normal,aAxis.xyz,a));vP=p;vE=aEdge;vZ=t;vR=aVel.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 vN,vP; varying float vE,vZ,vR; uniform float uShow;
    float strip(vec3 d,vec2 c,vec2 s){vec2 q=abs(vec2(d.x,d.y)/max(.15,abs(d.z))-c)-s;return smoothstep(.10,-.02,max(q.x,q.y));}
    vec3 env(vec3 d){float a=strip(d,vec2(-.9,.7),vec2(.34,.9))*1.15+strip(d,vec2(1.25,.1),vec2(.16,1.5))*.9+strip(d,vec2(.1,1.8),vec2(1.6,.16))*1.0;return vec3(.96,.985,1.)*a+vec3(.05,.055,.06)*(1.+d.y);}
    void main(){vec2 uv=gl_FragCoord.xy/uRes;vec3 V=normalize(vec3(0.,0.,3.)-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float side=step(1.5,vE),rim=side<.5?smoothstep(.15,.9,vE):1.;
      vec2 g=vP.xy*38.+vR*30.;vec3 wob=vec3(ns(g)-.5,ns(g+17.)-.5,0.);N=normalize(N+wob*(side>.5?1.1:.05+.5*rim));float nv=max(.02,dot(N,V)),F=.04+.96*pow(1.-nv,5.);if(side>.5)F=min(F,.42)*smoothstep(.0,.16,nv);float L=lit(plane(uv));
      vec2 off=-N.xy*(side>.5?.16:.045+.10*rim)*vec2(1./uAsp,1.)*.6;vec3 b=behind(uv+off);vec3 R=reflect(-V,N),e=env(R);
      vec3 tint=side>.5?vec3(.60,.80,.735):mix(vec3(.945,.972,.962),vec3(.70,.86,.81),rim*.8);float dk=side>.5?mix(1.,.70,L):mix(1.,.86,L*rim);
      vec3 c=b*tint*dk*(1.-F)+e*(F*1.5+(side>.5?.30:.05)+rim*.16)*mix(1.25,.75,L);float sp=pow(max(0.,dot(R,normalize(vec3(-.5,.72,.62)))),side>.5?26.:130.);c+=vec3(1.)*sp*(side>.5?1.3*smoothstep(.03,.2,nv):1.1);
      c+=vec3(.55,.78,.71)*(side>.5?.13:.07*rim)*(1.-L);
      float al=uShow*smoothstep(2.75,2.2,vP.z);gl_FragColor=vec4(c,1.)*al;if(al<.02)discard;}` })); shards.frustumCulled = false;

  // 6 the photographed pieces, close to the viewer
  const NC = 44, cg = new T.InstancedBufferGeometry(); { const q = new T.PlaneGeometry(1, 1); cg.index = q.index; cg.setAttribute('position', q.attributes.position); cg.setAttribute('uv', q.attributes.uv); const a = [], b = [], c = []; for (let i = 0; i < NC; i++) { const an = rnd() * 6.283, l = rnd(), sp = 0.35 + rnd() * 1.5; a.push(Math.cos(an) * (0.08 + l * 0.42), Math.sin(an) * (0.08 + l * 0.42) + cy, i % 12, 0.07 + Math.pow(rnd(), 2.2) * 0.2); b.push(Math.cos(an) * sp * 0.75, Math.sin(an) * sp * 0.85 + 0.12, 2.0 + rnd() * 3.6, l * 0.07); const v = new T.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); c.push(v.x, v.y, v.z, (rnd() - 0.5) * 11); }
    for (const [n, v] of [['aA', a], ['aB', b], ['aC', c]]) cg.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(v), 4)); cg.instanceCount = NC; }
  tc.generateMipmaps = true; const chips = new T.Mesh(cg, M({ depthTest: true, side: T.DoubleSide, uniforms: { uM: { value: tc }, ...uS }, vertexShader: `attribute vec4 aA,aB,aC; uniform float uTau; varying vec2 vUv; varying float vB,vF,vS; vec3 rot(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
    void main(){float t=max(0.,uTau-aB.w);float a=aC.w*t+aA.z*2.1;vec3 q=rot(vec3(position.xy*aA.w,0.),aC.xyz,a),n=rot(vec3(0.,0.,1.),aC.xyz,a);vec3 p=q+vec3(aA.xy,.02)+aB.xyz*t+vec3(0.,-.9*t*t,0.);vUv=(uv+vec2(mod(aA.z,4.),2.-floor(aA.z/4.)))/vec2(4.,3.);vB=clamp((p.z-1.1)*2.6,0.,4.5);vF=step(.0001,t)*smoothstep(2.8,2.3,p.z);vS=pow(abs(n.z),2.)*.5+pow(max(0.,dot(normalize(n),normalize(vec3(-.4,.6,.7)))),12.)*1.2;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 vUv; varying float vB,vF,vS; uniform sampler2D uM; uniform float uShow; void main(){vec4 s=texture2D(uM,vUv,vB);float a=s.a*vF*uShow;if(a<.01)discard;vec2 uv=gl_FragCoord.xy/uRes;float L=lit(plane(uv)),l=dot(s.rgb,vec3(.33));vec3 b=behind(uv+(l-.3)*vec2(.05,.035));vec3 c=b*mix(mix(vec3(.86,.92,.90),vec3(.62,.75,.71),smoothstep(.25,.7,l)),mix(vec3(.93,.955,.948),vec3(.43,.53,.505),smoothstep(.22,.62,l)),L)+s.rgb*(.75+vS)*mix(1.,.10,L)+vec3(1.)*smoothstep(.78,.98,l)*L*.5;gl_FragColor=vec4(c*a,a);}` })); chips.frustumCulled = false;

  // 7 dust
  const ND = big ? 900 : 620, dg = new T.BufferGeometry(); { const a = [], b = []; for (let i = 0; i < ND; i++) { const an = rnd() * 6.283, l = Math.sqrt(rnd()) * 0.55, s = 0.25 + Math.pow(rnd(), 1.6) * 2.2; a.push(Math.cos(an) * l, Math.sin(an) * l + cy, rnd()); b.push(Math.cos(an) * s * 0.8, Math.sin(an) * s * 0.9 + 0.1, rnd() * 4.4 + 0.2, l * 0.09); } dg.setAttribute('position', new T.Float32BufferAttribute(a, 3)); dg.setAttribute('aB', new T.Float32BufferAttribute(b, 4)); }
  const dust = new T.Points(dg, M({ uniforms: { uPx: { value: dpr * H / 800 }, ...uS }, vertexShader: 'attribute vec4 aB; uniform float uTau,uPx,uT; varying float vA; void main(){float t=max(0.,uTau-aB.w),q=t/(1.+t*.9);vec3 p=vec3(position.xy,.02)+aB.xyz*q+vec3(0.,-.5*t*t,0.);float tw=pow(.5+.5*sin(uT*(16.+position.z*50.)+position.z*90.),3.);vA=step(.0001,t)*(.3+1.1*tw)*smoothstep(1.7,.7,t)*smoothstep(2.8,2.2,p.z);vec4 v=viewMatrix*vec4(p,1.);gl_PointSize=min(26.*uPx,(1.1+position.z*position.z*3.6)*uPx*3./-v.z);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float vA; uniform float uShow; void main(){vec2 q=abs(gl_PointCoord-.5)*2.;float d=length(q),c=smoothstep(1.,.15,d);float L=lit(plane(gl_FragCoord.xy/uRes)),a=c*min(1.,vA)*uShow;gl_FragColor=vec4(mix(vec3(.95,1.,1.)*a*1.2,vec3(.60,.72,.69)*a*.55,L),a*mix(.0,.55,L));}' })); dust.frustumCulled = false;

  // small white lamps on the drone
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3)); const lamps = new T.Points(lg, M({ uniforms: { uLs: { value: 1 }, uLa: { value: 1 }, ...uD }, vertexShader: 'uniform float uLs; varying vec3 vW; void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_PointSize=uLs;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec3 vW; uniform float uLa,uClip; void main(){if(uClip>.5&&vW.z<0.&&inside(plane(gl_FragCoord.xy/uRes))<.5)discard;vec2 q=gl_PointCoord-.5;float d=length(q)*2.,c=smoothstep(.22,.10,d)*1.2+pow(max(0.,1.-d),3.)*.55;gl_FragColor=vec4(vec3(.96,.985,1.)*c*uLa,0.);}' })); lamps.frustumCulled = false; lamps.renderOrder = 4; drone.add(lamps);

  const S = new T.Scene(), SB = new T.Scene(), add = (o, n) => { o.renderOrder = n; S.add(o); }; S.sortObjects = true; SB.add(hallB); hallB.renderOrder = -10; add(hall, -10); S.add(drone); drone.traverse((o) => { if (o !== drone) o.renderOrder += 0; }); add(pane, 20); add(shards, 22); add(crack, 24); add(chips, 26); add(dust, 28);
  const span = Math.min(asp * 0.9, (wy1 - wy0) * 0.62), Lq = [[-0.2, -0.05, 0.2], [0.2, -0.05, 0.2]], tmp = new T.Matrix4(), va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3();

  function pose(t) {
    const b = t - HIT, w = b <= 0 ? 0 : 0.03 * Math.min(b, 0.07) + 0.37 * Math.max(0, b - 0.07) + 0.74 * Math.pow(Math.max(0, b - 0.36), 1.5); G.uT.value = t;
    // flight: from the far end, a lean into the turn, then straight at the viewer
    const u = clamp(t / HIT), e = 1 - Math.pow(1 - u, 1.12), z = b <= 0 ? mix(-31, -0.2 * span, e) : -0.2 * span + w * 3.9, far = 1 - e, q = b <= 0 ? 0.02 + 0.98 * ss(0.42, 0.82, u) + 0.35 * ss(0.8, 1, u) : 1.35 + 0.65 * ss(0, 0.42, b);
    const x = Math.sin((1 - u) * 2.7) * far * 1.15 - far * 0.2, y = cy - 0.02 + far * 0.35 + Math.sin(u * 9) * 0.03 * far + (b > 0 ? -0.29 * Math.sin(Math.PI * clamp(w / 0.6)) + 1.5 * Math.pow(Math.max(0, w - 0.36), 1.7) : 0);
    drone.position.set(x, y, z); drone.scale.setScalar(span); drone.rotation.set((b > 0 ? 0.10 + 0.16 * Math.sin(Math.PI * clamp(w / 0.6)) - 1.1 * Math.max(0, w - 0.34) : -0.02), 0.10 * Math.sin(u * 5) * far + (b > 0 ? w * 0.05 : 0), (u < 1 ? 0.22 * Math.cos((1 - u) * 3.6) * far : 0) + (b > 0 ? Math.sin(b * 30) * 0.02 * Math.exp(-b * 7) - w * 0.10 : 0)); G.uDz.value = z;
    const k = q < 1 ? q : q - 1; v2.visible = q < 1; v1.visible = q > 0.25 && q < 1.999; v3.visible = q > 1.2; v2.material.uniforms.kN.value = q; v1.material.uniforms.kP.value = Math.max(0, 1 - q); v1.material.uniforms.kN.value = Math.max(0, q - 1); v3.material.uniforms.kP.value = Math.max(0, 2 - q);
    v2.material.uniforms.uA.value = 1 - ss(0.72, 0.98, q); v1.material.uniforms.uA.value = q < 1 ? ss(0.3, 0.68, q) : 1 - ss(1.72, 1.98, q); v3.material.uniforms.uA.value = ss(1.25, 1.68, q); v1.renderOrder = q < 1 ? 2 : 1; v3.renderOrder = 2; v2.renderOrder = 1; void k;
    const hb = hubs(q), rl = q < 1 ? -0.21 * (1 - q) : 0, rf = q < 1 ? 0.37 : mix(0.37, 0.52, q - 1); hb.forEach((p, i) => { const rad = (i < 2 ? 0.36 : 0.33) * (q > 1 && i > 1 ? mix(1, 0.72, q - 1) : 1), ro = i < 2 ? rf : mix(0.37, 0.44, clamp(q - 1)); va.set(Math.cos(rl), Math.sin(rl), 0).multiplyScalar(rad); vb.set(-Math.sin(rl) * ro, Math.cos(rl) * ro, -Math.sqrt(1 - ro * ro) * 0.8).multiplyScalar(rad); vc.set(0, 0, 1); tmp.makeBasis(va, vb, vc); tmp.setPosition(p[0], p[1], p[2] + 0.01); props[i].matrix.copy(tmp); props[i].matrixWorldNeedsUpdate = true; });
    uSpin.value = t * (b > 0 && b < 0.4 ? 47 : 71); const pass = 0.5 + 0.5 * Math.cos((z / 3.4 - 0.5) * 6.283), out = b > 0 ? ss(0.25, 0.7, b) : 0; uD.uLit.value = mix(0.30 + 0.34 * ss(0.2, 0.9, u) + 0.24 * pass, 1.02, Math.max(out, b > 0 ? 0.62 : 0)); uD.uRim.value = mix(0.85, 0.0, out); uD.uBlur.value = b > 0 ? 0.30 * ss(0.74, 1.05, b) : 0;
    { const a = lg.attributes.position; Lq.forEach((p, i) => a.setXYZ(i, p[0] * (q < 1 ? mix(0.75, 1, q) : 1) + (q < 1 ? (1 - q) * (i ? 0.12 : -0.02) : 0), p[1] + (q < 1 ? (1 - q) * (i ? -0.17 : 0.1) : 0), p[2])); a.needsUpdate = true; const s = 3 / (D - z); lamps.material.uniforms.uLs.value = clamp(H * dpr * (0.028 + 0.075 * span * s), 8, 150 * dpr); lamps.material.uniforms.uLa.value = (0.75 + 0.25 * ss(0, 0.3, u)) * (1 - out) * (b > 0 ? 0.75 : 1); }
    // break
    const sh = b > 0 ? Math.exp(-b * 7.5) : 0; G.uShake.value.set(Math.sin(t * 91) * 0.03 * sh, Math.cos(t * 77) * 0.03 * sh); cam.position.x = G.uShake.value.x * 0.7; cam.position.y = G.uShake.value.y * 0.7;
    uP.value = b > 0 ? Math.max(0, 1 - b * 14) : ss(0, 0.12, t); uK.uGrow.value = b > 0 ? 0.06 + b * 17 : 0; uK.uKa.value = b > 0 ? 1.05 * (1 - ss(0.16, 0.5, b)) : 0; uK.uZoom.value = 1 + Math.max(0, w) * 2.6;
    uS.uTau.value = b > 0 ? w * 1.55 + 0.02 * ss(0, 0.05, b) : 0; uS.uShow.value = b > 0 ? 1 - ss(1.25, 1.48, b) : 0; shards.visible = chips.visible = dust.visible = b > 0; crack.visible = uK.uKa.value > 0.002; pane.visible = uP.value > 0.002;
    G.uRev.value = b > 0.2 ? Math.pow(ss(0.2, 0.92, b), 1.25) * 3.2 * Math.max(1, asp) : 0; hall.visible = b < 1.5;
    const s2 = 3 / (D - Math.min(2.6, z)); uSh.value.set(x * s2 + 0.05, (y) * s2 - 0.16 - w * 0.3, span * s2 * 1.0, 0.36 * ss(0.4, 0.75, b) * (1 - ss(0.86, 1.06, b))); drone.visible = z < 2.86;
  }
  function draw() { // hall and drone once more, small, for the glass to bend
    if (hall.visible && G.uRev.value < 3) { uD.uClip.value = 0; SB.add(drone); r.setRenderTarget(back); r.clear(); r.render(SB, cam); r.setRenderTarget(null); S.add(drone); uD.uClip.value = 1; } r.clear(); r.render(S, cam);
  }
  for (const t of [t1, t2, t3, tg, tc, page]) r.initTexture(t); pose(HIT + 0.3); try { await r.compileAsync(S, cam); } catch (e) { r.compile(S, cam); } draw(); pose(0); draw();
  const kill = () => { cv.remove(); back.dispose(); r.dispose(); r.forceContextLoss?.(); };
  if (opts.manual) { host.appendChild(cv); return { at(t) { pose(t); draw(); }, HIT, LEN, kill, r, G }; }
  host.appendChild(cv); let done = false, t = 0, last = 0, slow = 0, told = false;
  return { HIT, LEN, stop() { done = true; }, play: () => new Promise((ok) => { const step = (now) => { if (done) { ok(); return; } const raw = last ? (now - last) / 1000 : 0, dt = Math.min(0.06, raw); last = now; t += dt; if (raw > 0.03 && ++slow === 9) { r.setPixelRatio(dpr * 0.62); r.setSize(W, H, false); G.uRes.value.multiplyScalar(0.62); } // a slow phone gets fewer pixels, not fewer frames
      if (!told && t >= HIT) { told = true; opts.onHit?.(); } if (t >= HIT + 0.34) opts.onOpen?.(); if (t >= LEN) { ok(); return; } pose(t); draw(); requestAnimationFrame(step); }; requestAnimationFrame(step); }).then(() => (done ? new Promise((k) => setTimeout(k, 260)) : 0)).then(kill) }; // when skipped, stay for the fade
}
