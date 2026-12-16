/* Search palette: one box that finds anything on oromiyaa.et (pages, cities, places, addresses, apps, songs,
 * phrases, holidays). Opens with Ctrl/⌘ K, "/" or the search button. Matching is search-core.js, shared with the
 * search page: Afaan Oromoo, English and Amharic names, sourced aliases, then close spellings. */
(function () {
  const O = window.Oromia;
  const { el } = O;
  let dlg, input, list, status, items = null, hits = [], at = -1, loading = null;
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
    ['Cities', 'cities', 'Finfinnee, Adama, Jimma, Bishooftuu and more'], ['Map of Oromia', 'map', 'zones, places, safety status'],
    ['Plan a trip', 'plan', 'day by day itinerary'], ['Getting around', 'travel', 'flights coaches train ride apps taxi minibus'],
    ['Get ready checklist', 'ready', 'visa SIM money yellow card'], ['Coming home: diaspora guide', 'coming-home', 'diaspora yellow card invest'],
    ['Apps to download', 'apps', 'telebirr bank ride delivery'], ['Tours and vlogs', 'tours', 'tour operators videos films'],
    ['Festivals and holidays', 'events', 'calendar Timket Meskel Eid'], ['Irreecha guide', 'irreecha', 'thanksgiving Hora Arsadi'],
    ['Culture and Gadaa', 'culture', 'Gadaa food dress proverb'], ['Learn Qubee', 'qubee', 'alphabet reading letters'],
    ['Phrasebook and quiz', 'words', 'Afaan Oromoo words phrases'], ['Music player', 'music', 'songs artists Oromo music'],
    ['Directory', 'directory', 'hospital hotel office bank university'], ['Tools', 'tools', 'Ethiopian calendar time converter prayer times birr exchange'],
    ['Emergency numbers', 'tools#emergency', 'police 991 ambulance 907'], ['Contribute', 'contribute', 'suggest add fix translate record'],
    ['About and privacy', 'about', 'credits licences privacy']
  ];
  const POPULAR = [
    { kind: 'place', t: 'Bale Mountains National Park', sub: 'National park', h: 'place?p=bale-mountains' }, { kind: 'city', t: 'Finfinnee', sub: 'Addis Ababa', h: 'city?c=finfinnee' },
    { kind: 'page', t: 'Irreecha guide', sub: '', h: 'irreecha' }, { kind: 'page', t: 'Getting around', sub: '', h: 'travel' },
    { kind: 'page', t: 'Emergency numbers', sub: 'Police 991 · Ambulance 907', h: 'tools#emergency' }, { kind: 'page', t: 'Apps to download', sub: '', h: 'apps' }];

  const S = window.OromiaSearch;
  const KIND_OF = { city: 'city', place: 'place', zone: 'zone', address: 'address', phrase: 'phrase', holiday: 'holiday', app: 'app', song: 'song', guide: 'page' };
  let groups = [], note = '', opener = null;
  async function build() {
    await S.load();
    items = true;
  }
  // Results as one list (for arrow keys), with each group's heading kept for display.
  function search(q) {
    const r = S.query(q, 24);
    note = r.note;
    groups = r.groups.filter(g => g.items.length);
    return groups.flatMap(g => g.items.map(x => ({ kind: KIND_OF[x.kind] || 'page', t: x.title, sub: x.sub, h: x.href, group: g.label })));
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
      const pop = POPULAR;
      hits = recent.length ? recent.concat(pop.filter(p => !recent.some(r => r.h === p.h))).slice(0, 8) : pop;
      list.replaceChildren(el('li', { class: 'pal-head', role: 'presentation', text: recent.length ? 'Recent and popular' : 'Popular' }), ...hits.map(row));
      status.textContent = '';
      return;
    }
    hits = search(q);
    if (at >= hits.length) at = hits.length - 1;
    if (!hits.length) {
      list.replaceChildren(el('li', { class: 'pal-empty', role: 'presentation' }, [
        el('strong', { text: note || 'Nothing found for “' + q.trim() + '”' }),
        el('span', { text: 'Try another spelling, a town, or a word like hospital, bus or coffee.' }),
        el('a', { href: 'contribute?type=place&item=' + encodeURIComponent(q.trim()), text: 'Is something missing? Tell us →' })
      ]));
      status.textContent = 'No results';
      return;
    }
    const rows = [];
    hits.forEach((x, i) => { if (x.group && (i === 0 || hits[i - 1].group !== x.group)) rows.push(el('li', { class: 'pal-head', role: 'presentation', text: x.group })); rows.push(row(x, i)); });
    list.replaceChildren(...rows);
    status.textContent = O.tf(hits.length === 1 ? '{n} result' : '{n} results', { n: hits.length }) + (note ? '. ' + note : '');
    const cur = list.querySelector('[aria-selected="true"]'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  }

  function make() {
    input = el('input', { type: 'search', dir: 'auto', class: 'pal-input', placeholder: 'Search places, cities, offices, apps, songs…', 'aria-label': 'Search oromiyaa.et', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'pal-list', 'aria-autocomplete': 'list', autocomplete: 'off', spellcheck: 'false' });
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
        el('div', { class: 'pal-foot' }, [el('span', { 'aria-hidden': 'true' }, [el('kbd', { text: '↑' }), el('kbd', { text: '↓' }), ' to move']), el('span', { 'aria-hidden': 'true' }, [el('kbd', { text: 'Enter' }), ' to open']), el('a', { href: 'search', text: 'Full search page →', onclick: e => { if (input.value.trim()) { e.preventDefault(); location.href = 'search?q=' + encodeURIComponent(input.value.trim()); } } })])
      ])
    ]);
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { document.documentElement.classList.remove('pal-open'); if (opener && opener.isConnected) opener.focus(); });
    input.addEventListener('input', () => { at = input.value.trim() ? 0 : -1; draw(); setActive(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { at = Math.min(hits.length - 1, at + 1); draw(); setActive(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { at = Math.max(0, at - 1); draw(); setActive(); e.preventDefault(); }
      else if (e.key === 'Enter') {
        const x = hits[at >= 0 ? at : (input.value.trim() ? 0 : -1)];
        if (x) { remember(x); location.href = x.h; dlg.close(); }
        else if (input.value.trim()) location.href = 'search?q=' + encodeURIComponent(input.value.trim());
        e.preventDefault();
      }
    });
    document.body.append(dlg);
  }
  function setActive() { if (at >= 0) input.setAttribute('aria-activedescendant', 'pal-' + at); else input.removeAttribute('aria-activedescendant'); }

  window.OromiaPalette = {
    open(q) {
      if (!dlg) make();
      if (!dlg.open) { opener = document.activeElement; dlg.showModal(); document.documentElement.classList.add('pal-open'); }
      input.value = q || ''; at = q ? 0 : -1;
      input.focus();
      draw();
      if (!items) {
        loading = loading || build();
        loading.then(() => { draw(); setActive(); }).catch(e => { loading = null; list.replaceChildren(el('li', { class: 'pal-empty', role: 'presentation' }, [el('strong', { text: e.message }), el('a', { href: 'search', text: 'Open the search page →' })])); status.textContent = e.message; });
      }
    }
  };
})();
