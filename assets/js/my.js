/* My Oromiyaa: everything the site remembers for this visitor, on this device only.
   Saved places, trip, lessons, contributions, offline saving, recent searches; export, import and clear. */
(function () {
  const O = window.Oromia;
  const { el, store, loadJSON } = O;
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
  /* ---------- Export, import, clear ----------
   * Only the settings and progress listed here are copied, each checked before it is brought back.
   * Payment details and the record of what you sent to the team are never put in the file. */
  const str = (v, max) => typeof v === 'string' && v.length <= (max || 80);
  const ALLOW = {
    'oromia.saved': v => Array.isArray(v) && v.length <= 300 && v.every(x => x && ['place', 'city'].includes(x.type) && str(x.id) && (x.name == null || str(x.name, 160))),
    'oromia.lessons': v => v && typeof v === 'object' && !Array.isArray(v) && Object.entries(v).every(([k, a]) => str(k) && Array.isArray(a) && a.length <= 200 && a.every(x => str(x, 160))),
    'oromia.quizBest': v => Number.isInteger(v) && v >= 0 && v <= 100,
    'oromia.recent': v => Array.isArray(v) && v.length <= 8 && v.every(x => str(x)),
    'oromia.tripDate': v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v),
    'oromia.tripLen': v => Number.isInteger(v) && v >= 1 && v <= 30,
    'oromia.homeZone': v => str(v),
    'oromia.route': v => str(v),
    'oromia.prayer': v => v && typeof v === 'object' && (v.city == null || str(v.city)) && (v.hanafi == null || typeof v.hanafi === 'boolean'),
    'oromia.lang': v => ['om', 'en', 'am', 'ar', 'zh', 'fr'].includes(v),
    'oromia.age': v => Number.isInteger(v) && v >= 0 && v <= 130
  };
  function collect() {
    const out = {};
    Object.keys(ALLOW).forEach(k => { const v = store.get(k, undefined); if (v !== undefined && ALLOW[k](v)) out[k] = v; });
    return out;
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ site: 'oromiyaa.et', version: 2, exported: new Date().toISOString(), data: collect() }, null, 1)], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'my-oromiyaa.json' });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function importData(file, msg) {
    if (file.size > 200 * 1024) { msg.textContent = 'That file is too big to be a My Oromiyaa copy.'; return; }
    const r = new FileReader();
    r.onload = () => {
      let j;
      try { j = JSON.parse(r.result); } catch (e) { msg.textContent = 'That file could not be read. Choose the my-oromiyaa.json file you saved.'; return; }
      if (!j || j.site !== 'oromiyaa.et' || !j.data || typeof j.data !== 'object') { msg.textContent = 'That is not a My Oromiyaa copy.'; return; }
      let ok = 0, skipped = 0;
      Object.entries(j.data).forEach(([k, raw]) => {
        let v = raw;
        if (typeof raw === 'string' && j.version !== 2) { try { v = JSON.parse(raw); } catch (e) { v = raw; } } // copies from the first version stored text
        if (ALLOW[k] && ALLOW[k](v)) { store.set(k, v); ok++; } else skipped++;
      });
      msg.textContent = 'Brought back ' + ok + (ok === 1 ? ' item' : ' items') + (skipped ? ', skipped ' + skipped + ' that did not look right' : '') + '.';
      draw();
    };
    r.onerror = () => { msg.textContent = 'That file could not be read.'; };
    r.readAsText(file);
  }
  function dataCard() {
    const msg = el('p', { class: 'note', role: 'status' });
    const file = el('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', tabindex: '-1', 'aria-hidden': 'true', onchange: e => { if (e.target.files[0]) importData(e.target.files[0], msg); e.target.value = ''; } });
    const clear = el('button', { class: 'btn btn-line', type: 'button', onclick: async () => {
      const yes = await O.confirm('Clear everything on this phone?', 'Clear everything', 'Saved places, lesson progress, your trip date, settings and the list of points waiting for review will be deleted from this device. Save a copy first if you want to keep them.');
      if (!yes) return;
      try { Object.keys(localStorage).filter(k => k.startsWith('oromia.')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* blocked */ }
      try { await caches.delete(PACKS); } catch (e) { /* none */ }
      msg.textContent = 'Everything was cleared.';
      draw();
    } }, ['Clear everything']);
    return card('Your data', [
      el('p', { class: 'note', text: 'Nothing here is sent to us. Browsers can wipe it when you clear site data, so save a copy to move it to a new phone. The copy holds your saved places, progress and settings only: never payment details or what you sent to the team.' }),
      msg, file
    ], [el('button', { class: 'btn btn-line', type: 'button', onclick: exportData }, ['Save a copy']), el('button', { class: 'btn btn-line', type: 'button', onclick: () => file.click() }, ['Bring back a copy']), clear]);
  }

  /* ---------- Offline: save sections of the site before a trip ----------
   * Emergency numbers and the directory are always saved. These are optional, and use the browser's storage. */
  const PACKS = 'oromia-packs';
  const SHELL = ['assets/css/app.css', 'assets/js/common.js', 'assets/img/odaa-mark.png', 'assets/img/favicon.png'];
  const PACK_LIST = [
    { id: 'places', title: 'Cities, places and trip plans', files: ['cities', 'city', 'place', 'plan', 'assets/js/art.js', 'assets/js/cities.js', 'assets/js/city.js', 'assets/js/praytimes.js', 'assets/js/place.js', 'assets/js/plan.js', 'data/cities.json', 'data/places.json', 'data/zones.json', 'data/circuits.json'] },
    { id: 'words', title: 'Phrasebook, lessons and Qubee', files: ['words', 'qubee', 'assets/js/words.js', 'assets/js/qubee.js', 'data/phrases.json'] },
    { id: 'culture', title: 'Culture, festivals and Irreecha', files: ['culture', 'events', 'irreecha', 'assets/js/culture.js', 'assets/js/events.js', 'assets/js/irreecha.js', 'data/events.json'] },
    { id: 'travel', title: 'Getting around, checklist, coming home', files: ['travel', 'ready', 'coming-home', 'assets/js/travel.js', 'assets/js/ready.js', 'assets/js/coming-home.js', 'data/cities.json', 'data/places.json', 'data/zones.json'] }
  ];
  const kb = n => n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
  async function savePack(p, btn, status) {
    if (!('caches' in window)) { status.textContent = 'This browser cannot save pages for offline use.'; return; }
    btn.disabled = true; status.textContent = 'Saving…';
    const files = p.files.concat(SHELL, O.lang !== 'en' ? ['data/i18n/' + O.lang + '.json'] : []);
    let bytes = 0, failed = 0;
    try {
      const cache = await caches.open(PACKS);
      for (const f of files) {
        try {
          const res = await fetch(f, { cache: 'no-cache' });
          if (!res.ok) { failed++; continue; }
          bytes += (await res.clone().blob()).size;
          await cache.put(f, res);
        } catch (e) { failed++; }
      }
    } catch (e) { failed = files.length; }
    const packs = store.get('oromia.packs', {});
    if (failed === files.length) { status.textContent = 'Could not save. Check your connection and try again.'; btn.disabled = false; return; }
    packs[p.id] = { date: new Date().toISOString().slice(0, 10), bytes, partial: failed > 0 };
    store.set('oromia.packs', packs);
    draw();
  }
  async function removePack(p) {
    try { const cache = await caches.open(PACKS); await Promise.all(p.files.map(f => cache.delete(f))); } catch (e) { /* none */ }
    const packs = store.get('oromia.packs', {}); delete packs[p.id]; store.set('oromia.packs', packs);
    draw();
  }
  function offlineCard() {
    const packs = store.get('oromia.packs', {});
    return card('Offline on this phone', [
      el('p', { class: 'note', text: 'Emergency numbers and the directory are always saved. Every page you open is kept too. Save more here before a trip without signal.' }),
      el('ul', { class: 'pack-list' }, PACK_LIST.map(p => {
        const st = packs[p.id];
        const status = el('small', { class: 'note', role: 'status', text: st ? 'Saved ' + st.date + ' · ' + kb(st.bytes) + (st.partial ? ' · some parts could not be saved' : '') : 'Not saved' });
        const btn = el('button', { class: 'btn ' + (st ? 'btn-line' : 'btn-red'), type: 'button', 'aria-label': (st ? 'Update ' : 'Save ') + p.title + ' for offline use' }, [st ? 'Update' : 'Save']);
        btn.addEventListener('click', () => savePack(p, btn, status));
        return el('li', {}, [
          el('span', {}, [el('strong', { text: p.title }), status]),
          el('span', { class: 'pack-btns' }, [btn, st ? el('button', { class: 'btn btn-line', type: 'button', 'aria-label': 'Remove ' + p.title + ' from this phone', onclick: () => removePack(p) }, ['Remove']) : null].filter(Boolean))
        ]);
      })),
      el('p', { class: 'note', text: 'Saved copies update themselves whenever you open those pages online. Maps need signal.' }),
      installLine()
    ]);
  }

  /* ---------- Add to home screen (moved here from the home page) ---------- */
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; draw(); });
  function installLine() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (standalone) return el('p', { class: 'note', text: O.tf('Installed on this phone.') });
    if (deferredInstall) return el('button', { class: 'btn btn-line', type: 'button', onclick: async () => { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; draw(); } }, [O.tf('Add to home screen')]);
    return el('p', { class: 'note', text: /iPhone|iPad|iPod/.test(navigator.userAgent) ? O.tf('On iPhone: tap Share in Safari, then “Add to Home Screen”.') : O.tf('To keep it like an app: open your browser menu and choose “Install app” or “Add to Home screen”.') });
  }

  // Events marked "I'm going" on Eessa haa deemnu? (/eessa), still to come.
  function goingCard() {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const list = Object.entries(store.get('oromia.going', {})).filter(([, v]) => new Date(v.date + 'T00:00:00') >= t0).sort((a, b) => a[1].date.localeCompare(b[1].date));
    return card('My plans', [
      list.length ? el('ul', {}, list.map(([id, v]) => el('li', {}, [
        el('a', { href: 'eessa#e=' + encodeURIComponent(id), class: 'ugc', dir: 'auto', text: v.title }), ' · ' + O.fmtDate(v.date) + (v.start ? ' ' + v.start : '')
      ]))) : el('p', { class: 'note', text: 'Nothing planned yet. Tap “I’m going” on a meetup and it appears here.' })
    ], [link('eessa', 'Eessa haa deemnu?')]);
  }

  function draw() {
    document.getElementById('my-body').replaceChildren(learnCard(), goingCard(), savedCard(), tripCard(), offlineCard(), contribCard(), settingsCard(), dataCard());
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
