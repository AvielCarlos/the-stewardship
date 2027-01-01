/* Counts page views, finished visits and the one optional answer, as daily totals. It sends one plain name at a time, such as "relics helped yes", to our own counter
   (count/README.md in AvielCarlos/atdao), and nothing about who, which choice or which device. The browser keeps one thing, and only if someone presses "Stop counting me": that they did. "Do not track" and Global Privacy Control switch it off. */
(() => {
const { count: to, arm } = document.body.dataset, ask = document.getElementById('helped'), live = location.hostname === arm + '.atdao.org' || self.COUNT_TEST;
if (!to || !live || navigator.globalPrivacyControl || navigator.doNotTrack === '1' || (navigator.webdriver && !self.COUNT_TEST)) return;
let off = false; try { off = localStorage.getItem('count') === 'off'; } catch {}
const stop = document.querySelector('[data-count-choice]');
if (stop) { const show = () => { stop.textContent = off ? 'Count me again' : 'Stop counting me'; if (ask && off) ask.hidden = true; }; stop.hidden = false; show(); stop.addEventListener('click', () => { off = !off; try { off ? localStorage.setItem('count', 'off') : localStorage.removeItem('count'); } catch {} show(); }); }
const send = body => { if (off) return; fetch(to, { method: 'POST', body, credentials: 'omit', keepalive: true, referrerPolicy: 'no-referrer' }).catch(() => {}); };
send(arm + '.atdao.org' + location.pathname);
const once = new Set(), tell = what => { if (!once.has(what)) { once.add(what); send(arm + ' ' + what); } };
document.addEventListener('arm:finished', () => tell('finished'));
document.addEventListener('arm:helped', e => { if (!once.has('helped yes') && !once.has('helped no')) tell('helped ' + (e.detail === 'yes' ? 'yes' : 'no')); });
if (!ask || off) return;
ask.hidden = false;
ask.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tell('helped ' + b.value); const said = ask.querySelector('[role=status]'); ask.querySelector('.row').remove(); said.textContent = b.value === 'yes' ? 'Thank you. We will do more of what helped.' : 'Thank you for saying so. This is how we find what to make better.'; said.focus({ preventScroll: true }); });
})();
