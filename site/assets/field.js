/* The living field behind every page: seven lotuses on one spine, drawn in WebGL2 with no libraries.
   Petal counts follow the traditional lotuses (4, 6, 10, 12, 16, 2, 1000). Scrolling climbs the spine.
   Each <section data-cam="…"> names the view the camera should hold while it is on screen. */
(() => {
const canvas = document.getElementById('field');
if (!canvas) return;
const root = document.documentElement;
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { root.classList.add('no-gl'); return; }

const TAU = Math.PI * 2, STEP = 3.3, SEGS = 10;
const HUE = [[1,.25,.27],[1,.5,.2],[1,.8,.25],[.2,.88,.58],[.22,.68,1],[.44,.45,1],[.8,.52,1]];
const PETALS = [4, 6, 10, 12, 16, 2, 1000];

/* ---------- geometry ---------- */
const L = [], T = [], N_GROUPS = 25;           // line instances, triangle vertices
const G = { lotus: i => i, inner: i => 7 + i, solid: i => 14 + i, spine: 21, floor: 22, halo: 23, dome: 24 };
const line = (pts, g, w = 1) => {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) L.push(...pts[i], ...pts[i + 1], i / n, (i + 1) / n, g, w);
};
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const tri = (a, b, c, g, ua, ub, uc) => {
  const n = norm(cross(sub(b, a), sub(c, a)));
  T.push(...a, ...n, g, ua, ...b, ...n, g, ub, ...c, ...n, g, uc);
};
const circle = (r, y, g, w, n = 96, cx = 0, cz = 0) =>
  line(Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(i / n * TAU), y, cz + r * Math.sin(i / n * TAU)]), g, w);

function petal({ a, r0, len, w, lift, cup, y = 0, g, segs = SEGS, lw = 1, vein = false }) {
  const ca = Math.cos(a), sa = Math.sin(a);
  const P = (u, v) => {
    const half = w * Math.sin(Math.PI * Math.pow(u, .78));
    const r = r0 + len * u * (1 - .12 * u * (lift > .6 ? 1 : 0)), t = half * v;
    const h = y + lift * u * u + cup * v * v * half;
    return [r * ca - t * sa, h, r * sa + t * ca];
  };
  const edge = s => Array.from({ length: segs + 1 }, (_, i) => P(i / segs, s));
  line(edge(1), g, lw); line(edge(-1), g, lw);
  if (vein) line(edge(0), g, lw * .45);
  const V = [-1, -.5, 0, .5, 1], m = Math.max(4, segs - 2);
  for (let i = 0; i < m; i++) for (let j = 0; j < 4; j++) {
    const u0 = i / m, u1 = (i + 1) / m, a0 = P(u0, V[j]), b0 = P(u0, V[j+1]), a1 = P(u1, V[j]), b1 = P(u1, V[j+1]);
    if (i) tri(a0, b0, b1, g, u0, u0, u1);
    tri(a0, b1, a1, g, u0, u1, u1);
  }
}

function solid(points, g, scale, w = 1.2) {
  const p = points.map(q => norm(q).map(v => v * scale));
  let min = 9;
  for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) min = Math.min(min, Math.hypot(...sub(p[i], p[j])));
  for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++)
    if (Math.hypot(...sub(p[i], p[j])) < min * 1.05) line([p[i], p[j]], g, w);
  const seen = new Set();
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) for (let k = j + 1; k < p.length; k++) {
    const n = norm(cross(sub(p[j], p[i]), sub(p[k], p[i]))), d = p.map(q => dot(n, sub(q, p[i])));
    if (!(d.every(x => x < 1e-4) || d.every(x => x > -1e-4))) continue;
    const face = p.map((_, q) => q).filter(q => Math.abs(d[q]) < 1e-4), key = face.join();
    if (seen.has(key)) continue; seen.add(key);
    const c = face.reduce((s, q) => s.map((v, x) => v + p[q][x] / face.length), [0, 0, 0]);
    const e1 = norm(sub(p[face[0]], c)), e2 = cross(n, e1);
    face.sort((x, y) => Math.atan2(dot(sub(p[x], c), e2), dot(sub(p[x], c), e1)) - Math.atan2(dot(sub(p[y], c), e2), dot(sub(p[y], c), e1)));
    face.forEach((q, x) => tri(c, p[q], p[face[(x + 1) % face.length]], g, 0, .8, .8));
  }
  return p;
}

const PHI = (1 + Math.sqrt(5)) / 2, S = [-1, 1];
const tetra = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
const cube = S.flatMap(x => S.flatMap(y => S.map(z => [x, y, z])));
const icosa = S.flatMap(a => S.flatMap(b => [[0, a, b*PHI], [a, b*PHI, 0], [b*PHI, 0, a]]));
const dodeca = cube.concat(S.flatMap(a => S.flatMap(b => [[0, a/PHI, b*PHI], [a/PHI, b*PHI, 0], [b*PHI, 0, a/PHI]])));
const cubocta = S.flatMap(a => S.flatMap(b => [[a, b, 0], [a, 0, b], [0, a, b]]));

for (let i = 0; i < 6; i++) {
  const n = PETALS[i], two = n === 2;
  const w = two ? .92 : Math.min(.74, 1.42 * Math.PI / n * 1.12), off = two ? 0 : Math.PI / 4;
  for (let k = 0; k < n; k++) {
    petal({ a: off + k / n * TAU, r0: .78, len: two ? 1.75 : 1.3, w, lift: .34, cup: .5, g: G.lotus(i), lw: 1.35, segs: 16, vein: true });
    petal({ a: off + (k + (two ? 0 : .5)) / n * TAU, r0: .7, len: two ? 1.05 : .86, w: w * .74, lift: .72, cup: .6, g: G.inner(i), lw: .9, segs: 12 });
  }
  circle(.78, 0, G.lotus(i), 1.3); circle(.7, 0, G.inner(i), .7); circle(2.3, .1, G.inner(i), .45);
}
/* crown: twenty rings of fifty petals */
for (let t = 0; t < 20; t++) {
  const f = t / 19, el = f * 1.32, R = 1.72;
  for (let k = 0; k < 50; k++) {
    const r = R * Math.cos(el) + .06;
    petal({ a: (k + (t % 2) / 2) / 50 * TAU, r0: r * .8, len: .2 + .46 * (1 - f), w: Math.max(.018, r * TAU / 50 * .46), lift: .3 + .2 * f, cup: .3, y: R * .62 * Math.sin(el) - .3, g: t % 2 ? G.inner(6) : G.lotus(6), segs: 5, lw: .5 });
  }
}
circle(2.45, -.1, G.lotus(6), .8);

solid(cube, G.solid(0), .5); solid(icosa, G.solid(1), .52); solid(tetra, G.solid(2), .62);
solid(tetra, G.solid(3), .64); solid(tetra.map(p => p.map(v => -v)), G.solid(3), .64); solid(dodeca, G.solid(4), .54);
{ const p = solid(cubocta, G.solid(5), .66, 1); p.push([0, 0, 0]);          // Metatron: 13 points, every one joined to every other
  for (let i = 0; i < 13; i++) for (let j = 0; j < i; j++) line([p[i], p[j]], G.solid(5), .4); }
for (let k = 0; k < 22; k++) line(Array.from({ length: 41 }, (_, i) => {     // torus
  const v = i / 40 * TAU, u = k / 22 * TAU + v, r = .5 + .27 * Math.cos(v); return [r * Math.cos(u), .27 * Math.sin(v), r * Math.sin(u)]; }), G.solid(6), .6);

{ const lo = -4, hi = STEP * 6 + 3.4, n = 420;                              // central channel and the two that weave around it
  line(Array.from({ length: 61 }, (_, i) => [0, lo + (hi - lo) * i / 60, 0]), G.spine, 1);
  for (const s of S) line(Array.from({ length: n + 1 }, (_, i) => {
    const y = lo + (hi - lo) * i / n, a = y / STEP * Math.PI, r = .62 * Math.sin(a) * s; return [r, y, r * .0 + .34 * Math.sin(a * 2) * s]; }), G.spine, 1.1); }
{ const r = 1.35;                                                          // Flower of Life beneath the root
  for (let q = -3; q <= 3; q++) for (let s = -3; s <= 3; s++) if (Math.abs(q + s) <= 3)
    circle(r, 0, G.floor, .75, 60, r * (q + s / 2), r * s * Math.sqrt(3) / 2);
  circle(r * 4, 0, G.floor, 1, 128); circle(r * 4.12, 0, G.floor, .6, 128); }
{ const len = Math.hypot(1, PHI), up = ([x, y, z]) => [x, (y + z * PHI) / len, (z - y * PHI) / len];   // geodesic domes standing on it
  const v = icosa.map(p => up(p)), at = p => norm(p), faces = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) for (let k = 0; k < j; k++)
    if ([[i, j], [j, k], [i, k]].every(([a, b]) => Math.hypot(...sub(v[a], v[b])) < 2.1)) {
      const [a, b, c] = [v[i], v[j], v[k]], m = (p, q) => at(p.map((n, x) => n + q[x])), ab = m(a, b), bc = m(b, c), ca = m(c, a);
      faces.push([at(a), ab, ca], [at(b), bc, ab], [at(c), ca, bc], [ab, bc, ca]); }
  const dome = (r, cx, cz, w) => { const seen = new Set(), put = p => [cx + p[0] * r, p[1] * r, cz + p[2] * r];
    for (const f of faces) if (f.every(p => p[1] > -1e-3)) {
      tri(...f.map(put), G.dome, .55, .55, .55);
      f.forEach((p, i) => { const q = f[(i + 1) % 3], key = [p, q].map(n => n.map(x => Math.round(x * 99) + 0).join()).sort().join('|');
        if (!seen.has(key)) { seen.add(key); line([put(p), put(q)], G.dome, w); } }); } };
  dome(1.35, 0, 0, 1.1);
  for (let k = 0; k < 6; k++) dome(.68, 2.7 * Math.cos(k / 6 * TAU), 2.7 * Math.sin(k / 6 * TAU), .8); }
for (let k = 0; k < 3; k++) circle(5.4 + k * .16, 0, G.halo, .5, 160);

/* ---------- gl ---------- */
const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
const prog = (v, f) => { const p = gl.createProgram(), h = '#version 300 es\nprecision highp float;\n';
  gl.attachShader(p, sh(gl.VERTEX_SHADER, h + v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, h + f)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u }; };
const HEAD = `uniform mat4 VP; uniform mat4 M[${N_GROUPS}]; uniform vec4 C[${N_GROUPS}]; uniform vec2 off;`;

let bgP, lineP, meshP, dustP;
try {
bgP = prog(`void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`,
`uniform vec2 res,at;uniform vec3 hue;uniform float dim;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=(gl_FragCoord.xy/res*2.-1.);vec2 q=(p-at)*vec2(res.x/res.y,1.);float d=length(q);
vec3 deep=hue*.045+vec3(.012,.011,.02);vec3 c=deep+hue*(.2*exp(-d*d*1.1)+.06*exp(-d*.9))*dim;
c*=1.-.35*smoothstep(.6,1.9,length(p));o=vec4(c+(h(gl_FragCoord.xy)-.5)/160.,1.);}`);

lineP = prog(`layout(location=0)in vec2 q;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in vec2 t;layout(location=4)in vec2 g;
${HEAD}uniform vec2 res;uniform float px;out float d;out float w;out float gw;out float vt;out vec4 col;flat out float gi;
void main(){int i=int(g.x);vec4 A=VP*M[i]*vec4(a,1.),B=VP*M[i]*vec4(b,1.);float n=.15;
if(A.w<n&&B.w<n){gl_Position=vec4(2.,2.,2.,1.);return;}
if(A.w<n)A=mix(A,B,(n-A.w)/(B.w-A.w));if(B.w<n)B=mix(B,A,(n-B.w)/(A.w-B.w));
vec2 sa=A.xy/A.w*res,sb=B.xy/B.w*res,dir=sb-sa;float l=length(dir);dir=l>1e-4?dir/l:vec2(1.,0.);
vec4 P=mix(A,B,q.x);float k=clamp(9./P.w,.35,2.2);w=g.y*px*k*.62;gw=px*(3.+5.*k)*(.55+.45*g.y);float r=w+gw*1.6;d=q.y*r;
P.xy+=vec2(-dir.y,dir.x)*q.y*r/res*2.*P.w*.5;P.xy+=off*P.w;gl_Position=P;vt=mix(t.x,t.y,q.x);gi=g.x;
col=C[i];col.a*=smoothstep(.2,1.6,P.w)*mix(1.,.2,smoothstep(16.,60.,P.w));}`,
`in float d,w,gw,vt;in vec4 col;flat in float gi;uniform float time;out vec4 o;
void main(){float x=abs(d),core=1.-smoothstep(max(w-.7,0.),w+.7,x),glow=exp(-x*x/(gw*gw))*.16;
float k=gi>20.5&&gi<21.5?7.:1.;float pulse=pow(.5+.5*cos(6.2832*(vt*k-time*(k>2.?.32:.09))),k>2.?18.:8.);
float e=.5+pulse*(k>2.?2.6:.75);o=vec4((mix(col.rgb,vec3(1.),core*(.16+.4*pulse))*core*.72+col.rgb*glow)*e*col.a,1.);}`);

meshP = prog(`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 g;${HEAD}uniform vec3 eye;out vec3 vn;out vec3 ve;out float u;out vec4 col;flat out float sp;
void main(){int i=int(g.x);sp=i>13?.22:.03;vec4 W=M[i]*vec4(p,1.);vn=mat3(M[i])*n;ve=eye-W.xyz;u=g.y;vec4 P=VP*W;P.xy+=off*P.w;gl_Position=P;col=C[i];
col.a*=smoothstep(.3,2.,P.w)*mix(1.,.2,smoothstep(16.,60.,P.w));}`,
`in vec3 vn,ve;in float u;in vec4 col;flat in float sp;out vec4 o;void main(){vec3 v=normalize(ve),n=normalize(vn);float f=abs(dot(n,v)),rim=pow(1.-f,2.4);
vec3 l=normalize(vec3(.4,.85,.3));float s=pow(abs(dot(n,normalize(l+v))),40.);
o=vec4((col.rgb*(.035+.2*rim+.13*u*u*u)+vec3(1.,.96,.9)*s*sp)*col.a,1.);}`);

dustP = prog(`layout(location=0)in vec4 p;uniform mat4 VP;uniform vec2 off;uniform float time,px,sp;out float a;out float m;
void main(){vec3 q=p.xyz;float lo=-5.,h=31.;q.y=lo+mod(q.y-lo+time*(.05+.14*p.w),h);float r=time*.03*(.4+p.w);q.xz=mat2(cos(r),-sin(r),sin(r),cos(r))*q.xz;
vec4 P=VP*vec4(q,1.);float w=P.w;P.xy+=off*w;gl_Position=P;gl_PointSize=clamp(px*(1.+p.w*2.)*13./w,1.,11.*px);m=(q.y+1.)/20.;
a=smoothstep(.6,3.,w)*(1.-smoothstep(16.,44.,w))*(.35+.65*sin(time*(.3+p.w)+p.x*9.)*.5+.3);}`,
`in float a,m;uniform vec3 H[7];uniform float dim;out vec4 o;void main(){vec2 c=gl_PointCoord*2.-1.;float d=dot(c,c);if(d>1.)discard;
float x=clamp(m,0.,.999)*6.;int i=int(x);vec3 h=mix(H[i],H[min(i+1,6)],fract(x));o=vec4(mix(h,vec3(1.),.35)*exp(-d*3.5)*a*.55*dim,1.);}`);
} catch (err) { console.warn('field:', err.message); root.classList.add('no-gl'); return; }

const buf = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
const vao = (setup) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); setup(); gl.bindVertexArray(null); return v; };
const attr = (loc, size, stride, at, div) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, at * 4); if (div) gl.vertexAttribDivisor(loc, 1); };
const lineV = vao(() => { buf([0,-1, 1,-1, 0,1, 1,1]); attr(0, 2, 2, 0); buf(L); attr(1, 3, 10, 0, 1); attr(2, 3, 10, 3, 1); attr(3, 2, 10, 6, 1); attr(4, 2, 10, 8, 1); });
const meshV = vao(() => { buf(T); attr(0, 3, 8, 0); attr(1, 3, 8, 3); attr(2, 2, 8, 6); });
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const DUST = 900, dustV = vao(() => { buf(Array.from({ length: DUST }, () => { const a = rnd() * TAU, r = 1 + 11 * Math.sqrt(rnd()); return [r * Math.cos(a), rnd() * 31 - 5, r * Math.sin(a), rnd()]; }).flat()); attr(0, 4, 4, 0); });
const nLines = L.length / 10, nTris = T.length / 8;

/* ---------- camera views ---------- */
const mid = STEP * 3;
const VIEWS = { hero: { y: mid - .2, d: 17.5, pitch: .34, yaw: -.5, roll: -.2, x: .4, f: -1 }, all: { y: mid, d: 30, pitch: .16, yaw: 7.4, roll: 0, x: .42, f: -1 },
  above: { y: STEP * 6, d: 11.5, pitch: 1.55, yaw: 8.2, roll: 0, x: 0, f: -2 }, rest: { y: -1, d: 15, pitch: .62, yaw: 9.4, roll: 0, x: 0, f: -3 },
  ground: { y: -1.5, d: 11.6, pitch: .5, yaw: -.35, roll: 0, x: -.48, f: -4 } };
for (let i = 0; i < 7; i++) VIEWS[i] = { y: STEP * i + .12, d: i === 6 ? 9.4 : 8.6, pitch: [.42,.5,.44,.52,.46,.4,.36][i], yaw: .4 + i * .85, roll: 0, x: i % 2 ? -.44 : .44, f: i };
const sections = [...document.querySelectorAll('[data-cam]')].map(el => ({ el, v: { ...VIEWS[el.dataset.cam], ...(el.dataset.side ? { x: +el.dataset.side } : {}) } }));
const dimAll = +(document.body.dataset.dim || 1);
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
let marks = [];
const measure = () => { marks = sections.map(s => { const r = s.el.getBoundingClientRect(); return r.top + scrollY + r.height / 2; }); };
const weights = f => Array.from({ length: 7 }, (_, i) => f >= 0 ? (i === f ? 1 : .13) : f === -1 ? 1.2 : f === -2 ? [1.5,1.4,1.3,1.1,.95,.9,.36][i] : f === -4 ? [.3,.12,.05,.05,.05,.05,.05][i] : .1);
const hueOf = f => f >= 0 ? HUE[f] : f === -1 ? [.42,.3,.72] : f === -2 ? [.52,.36,.8] : f === -4 ? [.6,.4,.18] : [.7,.22,.3];
const floorOf = f => ({ '-4': 1.25, '-3': 1, '-2': .5, 0: .5 })[f] ?? .3, domeOf = f => ({ '-4': 1.15, '-3': .4, '-2': 0, '-1': .45, 0: .12 })[f] ?? 0;
const spineOf = f => f === -4 ? .3 : f === -2 ? .12 : f < 0 ? .85 : .4;
function target() {
  const y = scrollY + innerHeight / 2; let i = 0;
  if (!marks.length) return null;
  while (i < marks.length - 1 && y > marks[i + 1]) i++;
  const j = Math.min(i + 1, marks.length - 1), raw = j === i ? 0 : Math.min(1, Math.max(0, (y - marks[i]) / (marks[j] - marks[i])));
  const t = ease(Math.min(1, Math.max(0, (raw - .12) / .76))), a = sections[i].v, b = sections[j].v, o = {};
  for (const k of ['y', 'd', 'pitch', 'yaw', 'roll', 'x']) o[k] = lerp(a[k], b[k], t);
  const wa = weights(a.f), wb = weights(b.f), ha = hueOf(a.f), hb = hueOf(b.f);
  o.w = wa.map((v, k) => lerp(v, wb[k], t)); o.h = ha.map((v, k) => lerp(v, hb[k], t));
  o.floor = lerp(floorOf(a.f), floorOf(b.f), t); o.dome = lerp(domeOf(a.f), domeOf(b.f), t); o.earth = lerp(a.f === -4 ? 1 : 0, b.f === -4 ? 1 : 0, t);
  o.open = lerp(a.f === -2 ? 1 : 0, b.f === -2 ? 1 : 0, t);
  o.spine = lerp(spineOf(a.f), spineOf(b.f), t);
  return o;
}

/* ---------- maths ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; };
const model = (y, ry, rx, s) => { const c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rx), f = Math.sin(rx);
  return [c*s, 0, -d*s, 0, d*f*s, e*s, c*f*s, 0, d*e*s, -f*s, c*e*s, 0, 0, y, 0, 1]; };
function viewProj(c, aspect) {
  const cp = Math.cos(c.pitch), eye = [c.d*cp*Math.sin(c.yaw), c.y + c.d*Math.sin(c.pitch), c.d*cp*Math.cos(c.yaw)];
  const f = norm(sub([0, c.y, 0], eye)); let r = norm([-f[2], 0, f[0]]); let u = cross(r, f);
  const k = Math.cos(c.roll), s = Math.sin(c.roll); [r, u] = [r.map((v, i) => v*k + u[i]*s), u.map((v, i) => v*k - r[i]*s)];
  const V = [r[0],u[0],-f[0],0, r[1],u[1],-f[1],0, r[2],u[2],-f[2],0, -dot(r,eye),-dot(u,eye),dot(f,eye),1];
  const t = 1 / Math.tan(.31), n = .1, z = 90;
  return { eye, vp: mul([t/aspect,0,0,0, 0,t,0,0, 0,0,(z+n)/(n-z),-1, 0,0,2*z*n/(n-z),0], V) };
}

/* ---------- loop ---------- */
let scale = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.6 : 1.75), W = 0, H = 0, cur = null, clock = 40, last = 0, slow = 0, px = 0, py = 0, mx = 0, my = 0, raf = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let paused = calm.matches; try { const s = localStorage.getItem('motion'); if (s) paused = s === 'off'; } catch {}
const size = () => { W = canvas.width = Math.round(canvas.clientWidth * scale); H = canvas.height = Math.round(canvas.clientHeight * scale); measure(); };

function draw() {
  const aspect = W / H, tall = aspect < .95, c = { ...cur };
  if (tall) { c.d *= cur.fit; c.x = 0; }
  c.yaw += px * .16; c.pitch += py * .08;
  const { eye, vp } = viewProj(c, aspect), offX = tall ? 0 : c.x, offY = tall ? .42 * cur.up : 0;
  const M = [], C = [];
  for (let k = 0; k < N_GROUPS; k++) { M.push(null); C.push(null); }
  const breathe = i => 1 + .025 * Math.sin(clock * .8 - i * .9);
  for (let i = 0; i < 7; i++) {
    const y = STEP * i, s = breathe(i) * (1 + cur.open * [2.5, 1.85, 1.35, .95, .5, .12, -.42][i]), a = cur.w[i] * dimAll, core = a * (1 - .8 * cur.open), dir = i % 2 ? -1 : 1, h = HUE[i], dense = i === 6 ? .42 : 1;
    M[G.lotus(i)] = model(y, clock * .11 * dir + i, 0, s); C[G.lotus(i)] = [...h, a * dense];
    M[G.inner(i)] = model(y + .04, -clock * .15 * dir + i, 0, s); C[G.inner(i)] = [...h.map(v => v * .8 + .15), a * .7 * dense];
    M[G.solid(i)] = model(y + (i === 6 ? 1.75 : .56) + .06 * Math.sin(clock * .7 + i), clock * .42 * dir, i === 6 ? .5 + .2 * Math.sin(clock * .3) : clock * .27, s); C[G.solid(i)] = [...h.map(v => v * .55 + .42), core];
  }
  M[G.spine] = model(0, clock * .05, 0, 1); C[G.spine] = [.95, .84, .7, cur.spine * dimAll];
  const land = 1 - .24 * cur.earth;                                       // drawn in a little, so its rim clears the words
  M[G.floor] = model(-2.1, clock * .035, 0, land); C[G.floor] = [1, lerp(.52, .7, cur.earth), lerp(.42, .4, cur.earth), cur.floor * dimAll];
  M[G.halo] = model(-2.1, 0, 0, land + .05 * Math.sin(clock * .5)); C[G.halo] = [1, .7, .5, cur.floor * .6 * dimAll];
  M[G.dome] = model(-2.1, clock * .035, 0, land); C[G.dome] = [1, .8, .52, cur.dome * dimAll];
  const ms = new Float32Array(M.flatMap(m => [...m])), cs = new Float32Array(C.flat());

  gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
  gl.useProgram(bgP.p); gl.uniform2f(bgP.u.res, W, H); gl.uniform2f(bgP.u.at, offX, offY); gl.uniform3fv(bgP.u.hue, cur.h); gl.uniform1f(bgP.u.dim, dimAll); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (const [P, v] of [[meshP, meshV], [lineP, lineV]]) {
    gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.VP, false, vp); gl.uniformMatrix4fv(P.u.M, false, ms); gl.uniform4fv(P.u.C, cs); gl.uniform2f(P.u.off, offX, offY); gl.bindVertexArray(v);
    if (P === meshP) { gl.uniform3fv(P.u.eye, eye); gl.drawArrays(gl.TRIANGLES, 0, nTris); }
    else { gl.uniform2f(P.u.res, W, H); gl.uniform1f(P.u.px, scale); gl.uniform1f(P.u.time, clock); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nLines); }
  }
  gl.useProgram(dustP.p); gl.uniformMatrix4fv(dustP.u.VP, false, vp); gl.uniform2f(dustP.u.off, offX, offY); gl.uniform1f(dustP.u.time, clock); gl.uniform1f(dustP.u.px, scale); gl.uniform1f(dustP.u.dim, dimAll); gl.uniform3fv(dustP.u.H, HUE.flat());
  gl.bindVertexArray(dustV); gl.drawArrays(gl.POINTS, 0, DUST);
}
const fitFor = c => { const a = W / H; return { fit: c.d > 12 ? Math.max(1, .62 / a) : Math.max(1, .86 / a), up: c.d > 12 && c.pitch < 1 ? 0 : c.pitch > 1.2 ? 0 : 1 }; };

function frame(now) {
  raf = 0;
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  const goal = target(); if (!goal) return;
  Object.assign(goal, fitFor(goal));
  if (!cur) cur = goal;
  const k = calm.matches ? 1 : 1 - Math.exp(-dt * 5.5); let move = 0;
  for (const key in goal) if (Array.isArray(goal[key])) cur[key] = cur[key].map((v, i) => lerp(v, goal[key][i], k));
    else { move += Math.abs(goal[key] - cur[key]); cur[key] = lerp(cur[key], goal[key], k); }
  if (!paused) { px = lerp(px, mx, k * .4); py = lerp(py, my, k * .4); clock += dt; }
  draw();
  if (!paused && dt > .034) { if (++slow > 40 && scale > .8) { scale *= .8; slow = 0; size(); } } else slow = Math.max(0, slow - .5);
  if (!paused || move > .002) kick();
}
const kick = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.add('no-gl'); });
addEventListener('resize', () => { size(); kick(); });
addEventListener('scroll', kick, { passive: true });
addEventListener('load', () => { measure(); kick(); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); });
new ResizeObserver(measure).observe(document.body);
document.querySelectorAll('[data-motion]').forEach(b => {
  const label = () => { b.textContent = paused ? 'Play motion' : 'Pause motion'; b.setAttribute('aria-pressed', paused); };
  b.addEventListener('click', () => { paused = !paused; try { localStorage.setItem('motion', paused ? 'off' : 'on'); } catch {} label(); last = performance.now(); kick(); });
  b.hidden = false; label();
});
size(); kick(); root.classList.add('gl');
})();
