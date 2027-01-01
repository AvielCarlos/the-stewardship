/* Marks the current project on the side rail, and keeps the old home-page anchors working. */
(() => {
const moved = { contributions: 'contribute', 'user-dao': 'contribute', governance: 'contribute', vision: 'about', directive: 'about', 'how-it-works': 'connectome', 'whats-live': 'connectome' };
const home = document.body.dataset.page === 'home';
const go = () => { const to = moved[location.hash.slice(1)]; if (home && to) location.replace(document.querySelector(`nav a[data-key="${to}"]`).href); };
go(); addEventListener('hashchange', go);
const rail = document.querySelectorAll('.rail a');
if (rail.length) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    const a = document.querySelector(`.rail a[href="#${e.target.id}"]`); if (!a) return;
    if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }), { rootMargin: '-50% 0px -50% 0px' });
  rail.forEach(a => { const s = document.querySelector(a.hash); if (s) io.observe(s); });
}
const menu = document.querySelector('.menu');
menu?.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
})();
/* away: a mouse that has been here and leaves lets the page rest a little darker. Never for touch, never while someone uses the keyboard, and never before the mouse really moved: browsers send one still mouse event of their own as a page loads (FAMILY.md, "Away") */
(() => {
const body = document.body, page = document.documentElement; let keys = false, seen = false, wait = 0, at = '';
const back = () => { clearTimeout(wait); body.classList.remove('away'); };
page.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse' || !seen || keys) return; clearTimeout(wait); wait = setTimeout(() => body.classList.add('away'), 350); });
for (const n of ['pointerenter', 'pointermove']) page.addEventListener(n, e => { const now = e.clientX + ' ' + e.clientY; if (e.pointerType === 'mouse' && now !== at) { if (at) { seen = true; keys = false; } at = now; } back(); }, { passive: true });
addEventListener('pointerdown', back, { passive: true }); addEventListener('keydown', () => { keys = true; back(); });
})();
