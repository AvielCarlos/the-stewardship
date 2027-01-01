/* Ten circles, each passing through one shared center: the figure behind every page of The Stewardship.
   One circle per promise. The rule is the family's seed: every circle reaches exactly as far as the heart of the whole.
   The same ten return smaller by the square root of three, turned half a step. No libraries, no WebGL.
   When the tenth question is answered its lines stand a little apart, turn until they agree, and hold still for a breath (alignment, from the shared seed).
   Other scripts set rosette.states[i] to 'yes' | 'part' | 'no' | 'unknown' | null, and rosette.now to the circle being asked about. */
(() => {
const canvas = document.getElementById('field'), g = canvas?.getContext('2d'); if (!g) return;
const TAU = Math.PI * 2, R3 = Math.sqrt(3), N = 10, SEG = 84, root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)'), tall = matchMedia('(max-width:900px),(max-aspect-ratio:95/100)');
const api = window.rosette = { states: Array(N).fill(null), now: -1, asked: false, wake() { kick(); } };
const hue = i => 288 - 34 * Math.cos(i / N * TAU);
const lit = Array(N).fill(.5), rise = Array(N).fill(0);               // what is drawn now, always on its way to what is asked
const SETTLE = .35 * R3 ** 3;                                         // 1.8 seconds, and it always arrives
let done = 99;                                                        // seconds since the tenth answer
let W, H, D, paused = still.matches || read() === '1', frame = 0, last = 0, clock = 8, pose = null, px = 0, py = 0, tx = 0, ty = 0;
function read() { try { return localStorage.getItem('still'); } catch { return null; } }

const spots = {                                                       // center x, center y, radius of one circle, strength
  hero:  () => tall.matches ? [W / 2, H * .285, Math.min(W * .225, H * .118), 1] : [W * .715, H * .5, Math.min(W * .135, H * .222), 1],
  check: () => tall.matches ? [W / 2, 72 + H * .15, Math.min(W * .15, H * .072), 1] : [Math.max(W / 2 - 620, W * .05) + Math.min(W * .21, 290), Math.min(H * .53, desk.getBoundingClientRect().bottom - Math.min(W * .0925, H * .185, 156) * 2.1), Math.min(W * .0925, H * .185, 156), 1], // it leaves with its own section, so the next heading never crosses it
  rest:  () => tall.matches ? [W / 2, H * .5, W * .3, .14] : [W * .84, H * .55, Math.min(W * .15, H * .25), .34],
};
const desk = document.querySelector('#check') || document.body;
const parts = [...document.querySelectorAll('[data-rose]')];
const here = () => { let best = null, most = 0; for (const el of parts) { const r = el.getBoundingClientRect(), s = Math.min(r.bottom, H) - Math.max(r.top, 0); if (s > most) { most = s; best = el; } } return spots[best?.dataset.rose || 'rest'](); };
function size() { D = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * D; canvas.height = H * D; draw(); }

/* a loop is a circle through the center, tipped up around it: flat when open, a bud when closed */
function loop(i, size, turn, lift, rx, ry, cx, cy, R) {
  const a = i / N * TAU + turn - TAU / 4, ca = Math.cos(a), sa = Math.sin(a), cl = Math.cos(lift), sl = Math.sin(lift), crx = Math.cos(rx), srx = Math.sin(rx), cry = Math.cos(ry), sry = Math.sin(ry), p = [];
  for (let k = 0; k <= SEG; k++) {
    const t = k / SEG * TAU, out = (1 - Math.cos(t)) * size, side = Math.sin(t) * size;
    let x = out * cl * ca - side * sa, y = out * cl * sa + side * ca, z = out * sl, q;
    q = y * crx - z * srx; z = y * srx + z * crx; y = q; q = x * cry + z * sry; z = -x * sry + z * cry; x = q;
    const d = 6 / (6 - z); p.push(cx + x * R * d, cy + y * R * d);
  }
  return p;
}
const trace = p => { g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); };

function draw() {
  if (!pose) return; const [cx, cy, R, power] = pose;
  g.setTransform(D, 0, 0, D, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#0c0812'; g.fillRect(0, 0, W, H);
  const halo = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(R * 4.4, W * .36)); halo.addColorStop(0, `rgba(122,74,178,${.34 * power})`); halo.addColorStop(.45, `rgba(64,36,104,${.2 * power})`); halo.addColorStop(1, 'rgba(12,8,18,0)');
  g.fillStyle = halo; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
  const breath = Math.sin(clock * .42), rx = .5 + breath * .05 + py * .12, ry = Math.sin(clock * .17) * .16 + px * .18, turn = clock * .018, apart = paused ? 0 : (1 - Math.min(1, done / SETTLE)) ** 4;
  for (let ring = 2; ring >= 0; ring--) for (let i = 0; i < N; i++) {
    const s = R3 ** -ring, st = api.states[i], on = lit[i], h = hue(i), base = [1, .62, .5][ring] * power;
    const p = loop(i, s, turn * (ring % 2 ? -1 : 1) + (ring % 2 ? TAU / N / 2 : 0) + apart * [(i % 2 ? .3 : -.3), -.9, 1.3][ring], .2 + ring * .16 + rise[i] * .42, rx, ry, cx, cy, R);
    trace(p);
    if (!ring && on > .55) { g.fillStyle = `hsla(${h},80%,68%,${(on - .5) * .075 * power})`; g.fill(); }
    g.setLineDash(api.asked && st === 'unknown' ? [2, 7] : []);
    g.strokeStyle = `hsla(${h},85%,70%,${.07 * on * base})`; g.lineWidth = 9 * s; g.stroke();
    g.strokeStyle = `hsla(${h},88%,74%,${.17 * on * base})`; g.lineWidth = 3.6 * s + .4; g.stroke();
    g.strokeStyle = `hsla(${h},92%,${80 + on * 8}%,${(.1 + .8 * on) * base})`; g.lineWidth = ring ? .8 : 1.15; g.stroke();
    if (!ring && !paused && on > .9) {                                // a lit promise carries a little light, out and home again
      const k = Math.floor((clock * .055 + i * .382) % 1 * SEG) * 2, glow = g.createRadialGradient(p[k], p[k + 1], 0, p[k], p[k + 1], 9); glow.addColorStop(0, `hsla(${h},100%,92%,${.85 * power})`); glow.addColorStop(1, 'transparent'); g.fillStyle = glow; g.fillRect(p[k] - 9, p[k + 1] - 9, 18, 18);
    }
  }
  g.setLineDash([]); const c = R * .42, heart = g.createRadialGradient(cx, cy, 0, cx, cy, c); heart.addColorStop(0, `rgba(255,248,255,${.9 * power})`); heart.addColorStop(.09, `rgba(236,208,255,${.5 * power})`); heart.addColorStop(1, 'transparent'); g.fillStyle = heart; g.fillRect(cx - c, cy - c, c * 2, c * 2);
}
const want = i => { if (!api.asked) return .6; const s = api.states[i]; return s === 'yes' ? 1 : s === 'part' ? .52 : s === 'no' ? .07 : s === 'unknown' ? .34 : i === api.now ? .72 : .17; };
const lifted = i => api.asked && i === api.now ? 1 : api.asked && api.states[i] === 'no' ? -.3 : 0;
function step(t) {
  frame = 0; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; done += dt; if (!paused) clock += dt * Math.min(1, Math.max(0, (done - SETTLE * 2) / SETTLE)); // still while it settles, then it breathes again
  const to = here(), e = still.matches ? 1 : 1 - Math.exp(-dt * 3.4); pose = pose ? pose.map((v, k) => v + (to[k] - v) * e) : to; px += (tx - px) * e; py += (ty - py) * e;
  let moving = pose.some((v, k) => Math.abs(v - to[k]) > (k > 2 ? .004 : .3)) || Math.abs(tx - px) + Math.abs(ty - py) > .004;
  for (let i = 0; i < N; i++) { const a = want(i) - lit[i], b = lifted(i) - rise[i]; lit[i] += a * e; rise[i] += b * e; if (Math.abs(a) + Math.abs(b) > .006) moving = true; }
  draw(); if ((!paused || moving) && !document.hidden) kick();
}
document.addEventListener('arm:finished', () => { done = 0; kick(); });
function kick() { if (!frame) frame = requestAnimationFrame(step); }
addEventListener('resize', () => { size(); kick(); }); addEventListener('scroll', kick, { passive: true }); document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); });
if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { if (paused) return; tx = e.clientX / W * 2 - 1; ty = e.clientY / H * 2 - 1; kick(); }, { passive: true });
document.querySelectorAll('[data-motion]').forEach(b => { const say = () => { b.textContent = paused ? 'Play motion' : 'Pause motion'; b.setAttribute('aria-pressed', paused); }; say(); b.addEventListener('click', () => { paused = !paused; try { localStorage.setItem('still', paused ? '1' : '0'); } catch {} say(); last = performance.now(); kick(); }); });
W = canvas.clientWidth; H = canvas.clientHeight; pose = here(); size(); root.classList.add('gl'); kick();
})();
