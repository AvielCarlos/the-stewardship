/* Sends a sign-up form to our own service and says what happened, on the page. Each site keeps a copy of this file.
   <form data-join="list" data-to="https://…/join"> with a .join-note for messages and a hidden .join-done for the thank-you. */
for (const form of document.querySelectorAll('form[data-join]')) {
  const button = form.querySelector('[type=submit]'), note = form.querySelector('.join-note'), place = note.nextElementSibling, done = form.parentElement.querySelector('.join-done'), word = button.textContent;
  button.disabled = false;
  const at = name => name && [...form.elements].find(e => e.name === name);
  const say = (text, field) => { note.textContent = text; note.hidden = !text; form.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid')); const e = at(field), near = e?.closest('fieldset, [class*=pair] > div'); if (near) near.append(note); else place.before(note); if (e) { e.setAttribute('aria-invalid', 'true'); e.focus(); } };
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (button.disabled) return;
    const b = { list: form.dataset.join, agree: !form.elements.agree || form.elements.agree.checked };
    for (const [k, v] of new FormData(form)) if (k !== 'agree') { if (form.querySelector(`[type=checkbox][name="${k}"]`)) (b[k] ||= []).push(v); else b[k] = v; }
    for (const set of form.querySelectorAll('[data-need]')) if (!set.querySelector(':checked')) return say(set.dataset.need, set.querySelector('input').name);
    say(''); button.disabled = true; button.textContent = 'Sending…';
    let r, x = {}; try { r = await fetch(form.dataset.to, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b), credentials: 'omit', referrerPolicy: 'no-referrer' }); x = await r.json(); } catch {}
    button.disabled = false; button.textContent = word;
    if (r?.ok && x.ok) { form.reset(); form.hidden = true; done.hidden = false; done.focus(); done.scrollIntoView({ block: 'center' }); return; }
    say(x.error || 'That didn’t go through, and nothing was saved. Please check your connection and try again.', x.field);
  });
}
