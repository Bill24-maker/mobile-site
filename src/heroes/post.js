// High setting only: multisampled HDR frame, small bloom, colour grade, vignette and hit pulse.
// The last frame is kept so the wet floor can mirror it.
import { T } from '../shared/gfx.js';
const VS = 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; const o = { type: T.HalfFloatType, samples: 4 }; this.a = [new T.WebGLRenderTarget(4, 4, o), new T.WebGLRenderTarget(4, 4, o)]; this.i = 0; const s = { type: T.HalfFloatType, depthBuffer: false }; this.b = [0, 1, 2, 3].map(() => new T.WebGLRenderTarget(4, 4, s)); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.q);
    const m = (f, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.br = m('varying vec2 u; uniform sampler2D a; uniform vec2 p; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i%2)-.5,float(i/2)-.5)*2.; vec3 q=texture2D(a,u+o*p).rgb; q=(q.r>=0.&&q.g>=0.&&q.b>=0.)?min(q,vec3(5.)):vec3(0.); c+=q; } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(1.05,2.6,l),1.); }', { a: { value: null }, p: { value: new T.Vector2() } });
    this.bl = m('varying vec2 u; uniform sampler2D a; uniform vec2 d; void main(){ vec3 c=texture2D(a,u).rgb*.2270; c+=(texture2D(a,u+d*1.3846).rgb+texture2D(a,u-d*1.3846).rgb)*.3162; c+=(texture2D(a,u+d*3.2308).rgb+texture2D(a,u-d*3.2308).rgb)*.0703; gl_FragColor=vec4(c,1.); }', { a: { value: null }, d: { value: new T.Vector2() } });
    this.fin = m(`varying vec2 u; uniform sampler2D a,b1,b2; uniform float hit,ice,t,ex; uniform vec2 px; vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); } float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){ vec2 q=u-.5; float r=dot(q,q); vec2 ca=q*r*(.006+hit*.03); vec3 c=vec3(texture2D(a,u+ca).r,texture2D(a,u).g,texture2D(a,u-ca).b); c+=texture2D(b1,u).rgb*.30+texture2D(b2,u).rgb*.34; c*=ex; c=aces(c*.82); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.16); c=mix(c*mix(vec3(.90,.97,1.10),vec3(1.06,1.,.93),smoothstep(.1,.7,l)),c,ice*.6); c*=1.-smoothstep(.16,.62,r)*mix(.62,.28,ice); c=mix(c,vec3(.75,.02,.02),hit*smoothstep(.1,.5,r)*.8); c=pow(c,vec3(1./2.2)); c+=(h(u*919.+t)-.5)*.022; gl_FragColor=vec4(c,1.); }`, { a: { value: null }, b1: { value: null }, b2: { value: null }, hit: { value: 0 }, ice: { value: 0 }, t: { value: 0 }, ex: { value: 1 }, px: { value: new T.Vector2() } });
  }
  size(w, h) { for (const t of this.a) t.setSize(w, h); const q = [Math.max(2, w >> 2), Math.max(2, h >> 2)], e = [Math.max(2, w >> 4), Math.max(2, h >> 4)]; this.b[0].setSize(...q); this.b[1].setSize(...q); this.b[2].setSize(...e); this.b[3].setSize(...e); this.br.uniforms.p.value.set(1 / w, 1 / h); }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.s, this.cam); }
  render(scene, cam, o) {
    const r = this.r, cur = this.a[this.i], [b0, b1, b2, b3] = this.b, bl = this.bl.uniforms; r.setRenderTarget(cur); r.render(scene, cam); this.br.uniforms.a.value = cur.texture; this.pass(this.br, b0); const blur = (x, y, t, dx, dy) => { bl.a.value = x.texture; bl.d.value.set(dx / x.width, dy / x.height); this.pass(this.bl, t); }; blur(b0, 0, b1, 1, 0); blur(b1, 0, b0, 0, 1); blur(b0, 0, b2, 1, 0); blur(b2, 0, b3, 0, 1); blur(b3, 0, b2, 1.6, 0); blur(b2, 0, b3, 0, 1.6);
    const u = this.fin.uniforms; u.a.value = cur.texture; u.b1.value = b0.texture; u.b2.value = b3.texture; Object.assign(u.hit, { value: o.hit }); u.ice.value = o.ice; u.t.value = o.t % 7; u.ex.value = o.ex ?? 1; this.pass(this.fin, null); this.i ^= 1; return cur.texture;
  }
}
