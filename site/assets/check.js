/* The ten questions. Answers live in this page's memory only: none of them is stored or sent. Only "finished" is counted (count.js). */
(() => {
const Q = [...document.querySelectorAll('#promises [data-q]')].map(li => ({ name: li.querySelector('h3').textContent, ask: li.dataset.q, hint: li.dataset.hint, act: li.dataset.act, want: li.dataset.want }));
const $ = id => document.getElementById(id), box = $('ask'), end = $('result'), rose = window.rosette || { states: Array(10).fill(null), wake() {} };
const WORD = { yes: 'Yes', part: 'Partly', no: 'No', unknown: 'I don’t know' };
let at = 0, write = () => {}; const name = () => $('which').value.trim(), its = () => name() || 'this synthetic intelligence';
document.documentElement.classList.add('js');
function show(i, focus) {
  at = i; rose.asked = true; rose.now = i; rose.wake(); box.hidden = false; end.hidden = true;
  $('count').textContent = `${i + 1} of ten · ${Q[i].name}`; $('q').textContent = Q[i].ask; $('hint').textContent = Q[i].hint; $('back').hidden = !i;
  box.querySelectorAll('[data-a]').forEach(b => b.setAttribute('aria-pressed', rose.states[i] === b.dataset.a));
  if (focus) $('q').focus({ preventScroll: true });
}
function finish() {
  rose.now = -1; rose.wake(); box.hidden = true; end.hidden = false; const s = rose.states, n = a => s.filter(x => x === a).length, yes = n('yes'), dark = n('unknown');
  $('verdict').textContent = dark >= 4 ? 'It isn’t telling you enough.' : yes >= 8 ? 'Mostly on your side.' : yes + n('part') / 2 >= 5 ? 'Partly on your side.' : 'Not on your side yet.';
  $('tally').textContent = [[yes, 'kept'], [n('part'), 'partly kept'], [n('no'), 'not kept'], [dark, 'unknown']].filter(x => x[0]).map(x => x.join(' ')).join(', ') + `. This is your own reading, not a certificate.`;
  const gaps = Q.map((q, i) => ({ ...q, s: s[i] })).filter(q => q.s !== 'yes').sort((a, b) => ['no', 'unknown', 'part'].indexOf(a.s) - ['no', 'unknown', 'part'].indexOf(b.s));
  const item = q => { const li = document.createElement('li'), b = document.createElement('b'), p = document.createElement('p'); b.textContent = q.name; p.textContent = q.act; li.append(b, p); return li; };
  $('next-head').textContent = gaps.length ? 'What you can do about it' : 'Every promise kept. Tell someone, because that is rare.'; $('next').replaceChildren(...gaps.slice(0, 3).map(item)); $('rest').replaceChildren(...gaps.slice(3).map(item)); $('more').hidden = gaps.length < 4; $('more').open = false; $('more').querySelector('summary').textContent = `${gaps.length - 3} more`;
  $('maker').hidden = !gaps.length; $('letter-box').open = false;
  write = () => { $('letter').value = `Hello,\n\nI use ${its()}, and I’d like to understand it better. Could you please tell me:\n\n${gaps.map((q, i) => `${i + 1}. ${q.want}`).join('\n')}\n\nA plain answer, or a link to where you already explain it, would be very welcome.\n\nThank you.`; }; write();
  end.focus({ preventScroll: true }); reach(); document.dispatchEvent(new Event('arm:finished'));
}
const reach = () => { const r = $('check').getBoundingClientRect(); if (Math.abs(r.top) > 90) $('check').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
box.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { rose.states[at] = b.dataset.a; at < Q.length - 1 ? show(at + 1, true) : finish(); } });
$('back').addEventListener('click', () => show(at - 1, true));
$('which').addEventListener('input', () => write());
$('again').addEventListener('click', () => { rose.states.fill(null); $('which').value = ''; show(0, true); reach(); });
const copy = (id, text) => $(id).addEventListener('click', async e => { const b = e.currentTarget, was = b.dataset.word ||= b.textContent; try { await navigator.clipboard.writeText(text()); b.textContent = 'Copied'; } catch { $('letter').select(); b.textContent = 'Press copy on your keyboard'; } setTimeout(() => { b.textContent = was; }, 2200); });
copy('copy-letter', () => $('letter').value);
copy('copy-result', () => `I checked ${its()} against ten promises.\n${$('verdict').textContent}\n\n${Q.map((q, i) => `${q.name}: ${WORD[rose.states[i]]}`).join('\n')}\n\nCheck one you use: https://stewardship.atdao.org/`);
// the figure shows the questions only while the check is on screen, and is whole again elsewhere
new IntersectionObserver(([e]) => { rose.asked = e.isIntersecting || rose.states.some(Boolean); rose.wake(); }, { rootMargin: '-45% 0px -45% 0px' }).observe($('check'));
show(0); rose.asked = false; rose.wake();
})();
