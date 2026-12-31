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
