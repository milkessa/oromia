/* My Oromiyaa: everything the site remembers for this visitor, on this device only.
   Saved places, trip, lessons, contributions, recent searches; export, import and clear. */
(function () {
  const O = window.Oromia;
  const { el, store, loadJSON } = O;
  const KEEP_OUT = ['oromia.payTo', 'oromia.payMethod'];   // payment details never go into an export file
  let phrases = null, zones = null, cities = null;

  const card = (title, kids, actions) => el('section', { class: 'my-card' }, [el('h2', { text: title }), ...kids.filter(Boolean), actions && actions.length ? el('div', { class: 'actions' }, actions) : null]);
  const link = (href, text, cls) => el('a', { class: cls || 'btn btn-line', href, text });

  function savedCard() {
    const list = O.getSaved();
    return card('Saved places', [
      list.length ? el('p', { class: 'big', text: String(list.length) }) : el('p', { class: 'note', text: 'Nothing saved yet. Tap Save on any place or city and it appears here.' }),
      list.length ? el('ul', {}, list.map(s => el('li', {}, [
        el('a', { href: (s.type === 'city' ? 'city?c=' : 'place?p=') + encodeURIComponent(s.id), text: s.name || s.id }),
        el('button', { class: 'x-btn', type: 'button', 'aria-label': 'Remove ' + (s.name || s.id), text: '×', onclick: () => { O.toggleSaved(s.type, s.id, s.name); draw(); } })
      ]))) : null
    ], [link('cities', 'Find places'), list.length ? link('plan#saved', 'Plan a trip with them') : null].filter(Boolean));
  }

  function tripCard() {
    const date = store.get('oromia.tripDate', ''), len = store.get('oromia.tripLen', 0), home = store.get('oromia.homeZone', '');
    const kids = [];
    if (date) {
      const days = Math.ceil((new Date(date + 'T00:00:00') - new Date()) / 864e5);
      kids.push(el('p', { class: 'big', text: days > 0 ? days + (days === 1 ? ' day' : ' days') : days === 0 ? 'Today' : 'Arrived' }));
      kids.push(el('p', { class: 'note', text: 'Until you land, on ' + date + '.' }));
    }
    if (len) kids.push(el('p', {}, ['Trip length you picked: ', el('strong', { text: len + (len === 1 ? ' day' : ' days') })]));
    if (home) {
      const z = zones && zones.find(x => x.id === home);
      kids.push(el('p', {}, ['Home zone: ', el('strong', { text: z ? z.name : home })]));
    }
    if (!kids.length) kids.push(el('p', { class: 'note', text: 'No trip yet. Set your landing date on Coming home, or build a plan.' }));
    return card('My trip', kids, [link('plan', 'Trip planner'), link('coming-home', 'Coming home')]);
  }

  function learnCard() {
    const lessons = store.get('oromia.lessons', {});
    const groups = phrases ? phrases.groups : [];
    const total = groups.reduce((s, g) => s + g.items.length, 0);
    const done = groups.reduce((s, g) => s + (lessons[g.id] || []).filter(om => g.items.some(p => p.om === om)).length, 0);
    const best = store.get('oromia.quizBest', 0);
    const next = groups.find(g => (lessons[g.id] || []).length < g.items.length);
    return card('My Afaan Oromoo', [
      el('p', { class: 'big', text: done + (total ? ' / ' + total : '') }),
      el('p', { class: 'note', text: 'phrases learned in the lessons' }),
      total ? el('div', { class: 'pts-meter', role: 'img', 'aria-label': Math.round(done / total * 100) + '% learned' }, [el('span', { style: { width: Math.round(done / total * 100) + '%' } })]) : null,
      best ? el('p', {}, ['Best quiz score: ', el('strong', { text: best + ' of 8' })]) : null,
      next ? el('p', {}, ['Next lesson: ', el('strong', { text: next.name })]) : null
    ], [link('words#lessons', done ? 'Continue lessons' : 'Start lesson 1', 'btn btn-red'), link('qubee', 'Qubee letters')]);
  }

  function contribCard() {
    const sent = store.get('oromia.sent', []);
    const pts = sent.reduce((s, x) => s + (x.points || 0), 0);
    return card('My contributions', [
      el('p', { class: 'big', text: String(sent.length) }),
      el('p', { class: 'note', text: sent.length ? 'sent from this device' + (pts ? ', ' + pts.toLocaleString('en-US') + ' points waiting for review' : '') + '. Points count only once the team accepts each one.' : 'Nothing sent yet. A fixed phone number, a photo or a word all help.' }),
      sent.length ? el('ul', {}, sent.slice(-4).reverse().map(x => el('li', {}, [el('span', { text: x.type + (x.item ? ': ' + x.item : '') }), el('small', { class: 'note', text: x.date })]))) : null
    ], [link('contribute', 'Help build the site', 'btn btn-red')]);
  }

  function settingsCard() {
    const prayer = store.get('oromia.prayer', {});
    const city = prayer.city && cities ? (cities.find(c => c.id === prayer.city) || {}).name : '';
    const recent = store.get('oromia.recent', []);
    const LANGS = { om: 'Afaan Oromoo', en: 'English', am: 'አማርኛ', ar: 'العربية', zh: '中文', fr: 'Français' };
    return card('My settings', [
      el('p', {}, ['Language: ', el('strong', { text: LANGS[O.lang] || O.lang })]),
      city ? el('p', {}, ['Prayer times for: ', el('strong', { text: city })]) : null,
      recent.length ? el('p', { class: 'note' }, ['Recent searches: ', recent.slice(0, 4).join(', ')]) : null,
      recent.length ? el('button', { class: 'linkish', type: 'button', onclick: () => { store.set('oromia.recent', []); draw(); } }, ['Clear recent searches']) : null
    ], [link('tools#prayer', 'Prayer times'), link('search', 'Search')]);
  }

  /* ---------- Export, import, clear ---------- */
  function allKeys() {
    const out = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('oromia.') && !KEEP_OUT.includes(k)) out[k] = localStorage.getItem(k);
      }
    } catch (e) { /* storage blocked */ }
    return out;
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ site: 'oromiyaa.et', exported: new Date().toISOString(), data: allKeys() }, null, 1)], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'my-oromiyaa.json' });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function importData(file, msg) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result);
        if (!j || j.site !== 'oromiyaa.et' || typeof j.data !== 'object') throw new Error('not an oromiyaa.et file');
        let n = 0;
        Object.entries(j.data).forEach(([k, v]) => { if (k.startsWith('oromia.') && !KEEP_OUT.includes(k) && typeof v === 'string') { try { localStorage.setItem(k, v); n++; } catch (e) { /* full */ } } });
        msg.textContent = 'Brought back ' + n + ' items. Reloading…';
        setTimeout(() => location.reload(), 800);
      } catch (e) { msg.textContent = 'That file could not be read: ' + e.message + '.'; }
    };
    r.readAsText(file);
  }
  function dataCard() {
    const msg = el('p', { class: 'note', 'aria-live': 'polite' });
    const file = el('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: e => e.target.files[0] && importData(e.target.files[0], msg) });
    let armed = false;
    const clear = el('button', { class: 'btn btn-line', type: 'button', onclick: () => {
      if (!armed) { armed = true; clear.textContent = 'Tap again to delete everything'; setTimeout(() => { armed = false; clear.textContent = 'Clear everything'; }, 4000); return; }
      Object.keys(allKeys()).concat(KEEP_OUT).forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* blocked */ } });
      location.reload();
    } }, ['Clear everything']);
    return card('Your data', [
      el('p', { class: 'note', text: 'Nothing here is sent to us. Browsers can wipe it when you clear site data, so save a copy to move it to a new phone. Payment details are never included in the copy.' }),
      msg, file
    ], [el('button', { class: 'btn btn-line', type: 'button', onclick: exportData }, ['Save a copy']), el('button', { class: 'btn btn-line', type: 'button', onclick: () => file.click() }, ['Bring back a copy']), clear]);
  }

  function draw() {
    document.getElementById('my-body').replaceChildren(learnCard(), savedCard(), tripCard(), contribCard(), settingsCard(), dataCard());
  }

  document.addEventListener('DOMContentLoaded', async () => {
    draw();
    try {
      const [ph, zn, ci] = await Promise.all(['phrases', 'zones', 'cities'].map(f => loadJSON('data/' + f + '.json').catch(() => null)));
      phrases = ph; zones = zn && zn.zones; cities = ci && ci.cities;
    } catch (e) { /* offline: cards still show what is stored */ }
    draw();
  });
  O.onLang(draw);
})();
