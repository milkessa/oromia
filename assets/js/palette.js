/* Search palette: one box that finds anything on oromiyaa.et (pages, cities, places, addresses, apps, songs,
 * phrases, holidays). Opens with Ctrl/⌘ K, "/" or the search button. Fuzzy matching (Fuse.js, loaded
 * from this site) copes with spellings like Bishoftu / Bishooftuu / Debre Zeyit; without it, plain matching. */
(function () {
  const O = window.Oromia;
  const { el } = O;
  let dlg, input, list, status, items = null, fuse = null, hits = [], at = -1, loading = null;
  const RECENT = 'oromia.recentSearch';

  const KIND = {
    page: ['Page', 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5'],
    city: ['City', 'M3 21h18M5 21V9l5-3v15M10 21V4l9 4v13M14 9h2M14 13h2M14 17h2'],
    place: ['Place', 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
    address: ['Address', 'M4 4h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM8 9h6M8 13h6'],
    app: ['App', 'M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2'],
    song: ['Song', 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
    phrase: ['Phrase', 'M4 5h16v11H8l-4 4zM8 9h8M8 12h5'],
    holiday: ['Holiday', 'M4 6h16v14H4zM4 10h16M9 3v5M15 3v5'],
    zone: ['Zone', 'M9 4l6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14']
  };
  const PAGES = [
    ['Cities', 'cities.html', 'Finfinnee, Adama, Jimma, Bishooftuu and more'], ['Map of Oromia', 'map.html', 'zones, places, safety status'],
    ['Plan a trip', 'plan.html', 'day by day itinerary'], ['Getting around', 'travel.html', 'flights coaches train ride apps taxi minibus'],
    ['Get ready checklist', 'ready.html', 'visa SIM money yellow card'], ['Coming home: diaspora guide', 'coming-home.html', 'diaspora yellow card invest'],
    ['Apps to download', 'apps.html', 'telebirr bank ride delivery'], ['Tours and vlogs', 'tours.html', 'tour operators videos films'],
    ['Festivals and holidays', 'events.html', 'calendar Timket Meskel Eid'], ['Irreecha guide', 'irreecha.html', 'thanksgiving Hora Arsadi'],
    ['Culture and Gadaa', 'culture.html', 'Gadaa food dress proverb'], ['Learn Qubee', 'qubee.html', 'alphabet reading letters'],
    ['Phrasebook and quiz', 'words.html', 'Afaan Oromoo words phrases'], ['Music player', 'music.html', 'songs artists Oromo music'],
    ['Directory', 'directory.html', 'hospital hotel office bank university'], ['Tools', 'tools.html', 'Ethiopian calendar time converter prayer times birr exchange'],
    ['Emergency numbers', 'tools.html#emergency', 'police 991 ambulance 907'], ['Contribute', 'contribute.html', 'suggest add fix translate record'],
    ['About and privacy', 'about.html', 'credits licences privacy']
  ];
  const POPULAR = ['Bale Mountains National Park', 'Finfinnee', 'Irreecha guide', 'Getting around', 'Emergency numbers', 'Apps to download'];

  async function build() {
    const get = u => O.loadJSON(u).catch(() => null);
    const [cities, places, dir, apps, songs, phrases, events, zones] = await Promise.all(['data/cities.json', 'data/places.json', 'data/directory.json', 'data/apps.json', 'data/songs.json', 'data/phrases.json', 'data/events.json', 'data/zones.json'].map(get));
    const out = PAGES.map(([t, h, k]) => ({ kind: 'page', t, sub: '', h, k }));
    (cities ? cities.cities : []).forEach(c => out.push({ kind: 'city', t: c.name, sub: c.role || '', h: 'city.html?c=' + c.id, k: [c.alt, c.id, c.wiki].join(' ') }));
    (places ? places.places : []).forEach(p => out.push({ kind: 'place', t: p.name, sub: p.type || '', h: 'place.html?p=' + p.id, k: [p.id, p.zone, p.wiki].join(' ') }));
    (dir ? dir.entries : []).forEach(e => out.push({ kind: 'address', t: e.name, sub: e.city + (e.phone ? ' · ' + e.phone : ''), h: 'directory.html?q=' + encodeURIComponent(e.name), k: [e.cat, e.address].join(' ') }));
    (apps ? apps.apps : []).forEach(a => out.push({ kind: 'app', t: a.name, sub: a.by, h: 'apps.html#app-' + a.id, k: a.what }));
    (songs ? songs.songs : []).forEach(s => out.push({ kind: 'song', t: s.title, sub: s.artist, h: 'music.html?play=' + s.id + '#player', k: s.artist }));
    (phrases ? phrases.groups.flatMap(g => g.items) : []).forEach(p => out.push({ kind: 'phrase', t: p.om, sub: p.en, h: 'words.html', k: [p.en, p.am].join(' ') }));
    (events ? (events.fixed || []).concat(events.dated || []) : []).forEach(e => out.push({ kind: 'holiday', t: e.name, sub: e.date || '', h: 'events.html', k: e.id || '' }));
    (zones ? zones.zones : []).forEach(z => out.push({ kind: 'zone', t: z.name + ' zone', sub: z.capital ? 'Capital: ' + z.capital : '', h: 'map.html#' + z.id, k: z.id }));
    items = out;
    try {
      await new Promise((res, rej) => { if (window.Fuse) return res(); const s = document.createElement('script'); s.src = 'assets/vendor/fuse/fuse.basic.min.js'; s.onload = res; s.onerror = rej; document.head.append(s); });
      fuse = new window.Fuse(items, { keys: [{ name: 't', weight: 3 }, { name: 'sub', weight: 1 }, { name: 'k', weight: 1 }], threshold: 0.34, ignoreLocation: true, minMatchCharLength: 2, includeScore: true });
    } catch (e) { fuse = null; }
  }

  function search(q) {
    q = q.trim();
    if (!q) return [];
    // Fuzzy score, nudged so cities, places and pages come before zones and individual addresses.
    const BOOST = { city: -0.12, place: -0.08, page: -0.06, app: -0.02, song: 0, phrase: 0.02, holiday: 0, zone: 0.06, address: 0.04 };
    if (fuse) return fuse.search(q, { limit: 40 }).map(r => ({ x: r.item, s: r.score + (BOOST[r.item.kind] || 0) })).sort((a, b) => a.s - b.s).slice(0, 24).map(r => r.x);
    const s = q.toLowerCase();
    return items.filter(x => (x.t + ' ' + x.sub + ' ' + x.k).toLowerCase().includes(s)).slice(0, 24);
  }

  function row(x, i) {
    const [label, path] = KIND[x.kind] || KIND.page;
    return el('li', { role: 'option', id: 'pal-' + i, 'aria-selected': String(i === at), class: 'pal-row' }, [
      el('a', { href: x.h, tabindex: '-1', onclick: () => remember(x) }, [
        el('span', { class: 'pal-ico', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="' + path + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' }),
        el('span', { class: 'pal-text' }, [el('strong', { text: x.t }), x.sub ? el('small', { text: x.sub }) : null]),
        el('span', { class: 'pal-kind', text: label })
      ])
    ]);
  }
  function remember(x) {
    const r = O.store.get(RECENT, []).filter(y => y.h !== x.h);
    r.unshift({ t: x.t, h: x.h, kind: x.kind, sub: x.sub }); O.store.set(RECENT, r.slice(0, 5));
  }

  function draw() {
    const q = input.value;
    if (!items) { list.replaceChildren(...[0, 1, 2, 3].map(() => el('li', { class: 'pal-skel', 'aria-hidden': 'true' }))); status.textContent = 'Loading…'; return; }
    if (!q.trim()) {
      const recent = O.store.get(RECENT, []);
      const pop = POPULAR.map(t => items.find(x => x.t === t)).filter(Boolean);
      hits = recent.length ? recent.concat(pop.filter(p => !recent.some(r => r.h === p.h))).slice(0, 8) : pop;
      list.replaceChildren(el('li', { class: 'pal-head', role: 'presentation', text: recent.length ? 'Recent and popular' : 'Popular' }), ...hits.map(row));
      status.textContent = '';
      return;
    }
    hits = search(q);
    if (at >= hits.length) at = hits.length - 1;
    if (!hits.length) {
      list.replaceChildren(el('li', { class: 'pal-empty', role: 'presentation' }, [
        el('strong', { text: 'Nothing found for “' + q.trim() + '”' }),
        el('span', { text: 'Try another spelling, a town, or a word like hospital, bus or coffee.' }),
        el('a', { href: 'contribute.html?type=place&item=' + encodeURIComponent(q.trim()), text: 'Is something missing? Tell us →' })
      ]));
      status.textContent = 'No results';
      return;
    }
    list.replaceChildren(...hits.map(row));
    status.textContent = hits.length + (hits.length === 1 ? ' result' : ' results');
    const cur = list.querySelector('[aria-selected="true"]'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  }

  function make() {
    input = el('input', { type: 'search', class: 'pal-input', placeholder: 'Search places, cities, offices, apps, songs…', 'aria-label': 'Search oromiyaa.et', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'pal-list', 'aria-autocomplete': 'list', autocomplete: 'off', spellcheck: 'false' });
    list = el('ul', { class: 'pal-list', id: 'pal-list', role: 'listbox', 'aria-label': 'Results' });
    status = el('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
    dlg = el('dialog', { class: 'palette', 'aria-label': 'Search' }, [
      el('div', { class: 'pal-box' }, [
        el('div', { class: 'pal-top' }, [
          el('span', { class: 'pal-mag', 'aria-hidden': 'true', html: '<svg width="20" height="20" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' }),
          input,
          el('button', { class: 'pal-close', type: 'button', 'aria-label': 'Close search', onclick: () => dlg.close() }, ['Esc'])
        ]),
        list, status,
        el('div', { class: 'pal-foot', 'aria-hidden': 'true' }, [el('span', {}, [el('kbd', { text: '↑' }), el('kbd', { text: '↓' }), ' to move']), el('span', {}, [el('kbd', { text: 'Enter' }), ' to open']), el('a', { href: 'search.html', tabindex: '-1', text: 'Full search page →' })])
      ])
    ]);
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => document.documentElement.classList.remove('pal-open'));
    input.addEventListener('input', () => { at = input.value.trim() ? 0 : -1; draw(); setActive(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { at = Math.min(hits.length - 1, at + 1); draw(); setActive(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { at = Math.max(0, at - 1); draw(); setActive(); e.preventDefault(); }
      else if (e.key === 'Enter') {
        const x = hits[at >= 0 ? at : (input.value.trim() ? 0 : -1)];
        if (x) { remember(x); location.href = x.h; dlg.close(); }
        else if (input.value.trim()) location.href = 'search.html?q=' + encodeURIComponent(input.value.trim());
        e.preventDefault();
      }
    });
    document.body.append(dlg);
  }
  function setActive() { if (at >= 0) input.setAttribute('aria-activedescendant', 'pal-' + at); else input.removeAttribute('aria-activedescendant'); }

  window.OromiaPalette = {
    open(q) {
      if (!dlg) make();
      if (!dlg.open) { dlg.showModal(); document.documentElement.classList.add('pal-open'); }
      input.value = q || ''; at = q ? 0 : -1;
      input.focus();
      draw();
      if (!items) { loading = loading || build(); loading.then(() => { draw(); setActive(); }); }
    }
  };
})();
