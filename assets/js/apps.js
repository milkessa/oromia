/* Apps to download: every app people need in Oromia, by category, with store links for their phone,
 * a starter pack, and ticks for what you have installed (kept on this device). */
(function () {
  const O = window.Oromia;
  const { el } = O;
  const HAVE = 'oromia.appsHave';
  const ua = navigator.userAgent || '';
  const device = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'both';
  let data, cats = {}, state = { cat: 'all', who: 'all', q: '' };

  const have = () => O.store.get(HAVE, []);
  const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 2.8v18.4c0 .5.5.8 1 .6l15.6-8.9c.5-.3.5-.9 0-1.2L5 2.2c-.5-.2-1 .1-1 .6z" fill="currentColor"/></svg>';
  const APPLE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.8-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.1-1.2 2.9-2.4.9-1.3 1.3-2.6 1.3-2.7 0 0-2.4-.9-2.4-4.1zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z" fill="currentColor"/></svg>';

  function tile(a) {
    const c = cats[a.cat] || { color: '#46392B' };
    if (a.icon) return el('img', { class: 'app-icon', src: a.icon, alt: '', width: '64', height: '64' });
    return el('span', { class: 'app-icon mono', style: '--c:' + c.color, 'aria-hidden': 'true' }, [el('span', { text: a.mono || a.name[0] })]);
  }

  function storeButtons(a) {
    const b = [];
    const android = a.android && el('a', { class: 'store', href: a.android, target: '_blank', rel: 'noopener', html: PLAY + '<span><small>Get it on</small>Google Play</span>', 'aria-label': a.name + ' on Google Play' });
    const ios = a.ios && el('a', { class: 'store', href: a.ios, target: '_blank', rel: 'noopener', html: APPLE + '<span><small>Download on the</small>App Store</span>', 'aria-label': a.name + ' on the App Store' });
    if (device === 'ios') { if (ios) b.push(ios); if (android) b.push(android); }
    else { if (android) b.push(android); if (ios) b.push(ios); }
    if (!a.ios && a.android) b.push(el('span', { class: 'note store-note', text: 'Android only for now' }));
    return b;
  }

  function card(a) {
    const mine = have().includes(a.id);
    const c = cats[a.cat] || {};
    return el('article', { class: 'app' + (mine ? ' got' : ''), id: 'app-' + a.id }, [
      el('div', { class: 'app-top' }, [
        tile(a),
        el('div', { class: 'app-name' }, [
          el('h3', { text: a.name }),
          el('p', { class: 'app-by', text: a.by }),
          el('span', { class: 'app-cat', style: '--c:' + (c.color || '#46392B'), text: c.en || '' })
        ]),
        el('label', { class: 'got-it', title: 'I have this app' }, [
          el('input', { type: 'checkbox', checked: mine ? true : null, onchange: e => { const h = have().filter(x => x !== a.id); if (e.target.checked) h.push(a.id); O.store.set(HAVE, h); render(); } }),
          el('span', { text: mine ? 'Installed' : 'Got it?' })
        ])
      ]),
      el('p', { class: 'app-what', text: a.what }),
      el('div', { class: 'stores' }, storeButtons(a))
    ]);
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    return data.apps.filter(a =>
      (state.cat === 'all' || (state.cat === 'starter' ? a.essential : a.cat === state.cat)) &&
      (state.who === 'all' || a.who.includes(state.who)) &&
      (!q || (a.name + ' ' + a.by + ' ' + a.what + ' ' + (cats[a.cat] ? cats[a.cat].en : '')).toLowerCase().includes(q)));
  }

  function render() {
    const list = filtered();
    const pack = data.apps.filter(a => a.essential);
    const got = pack.filter(a => have().includes(a.id)).length;
    document.getElementById('pack-ring').style.setProperty('--p', Math.round(got / pack.length * 100));
    document.getElementById('pack-num').textContent = got + '/' + pack.length;
    document.getElementById('pack-list').replaceChildren(...pack.map(a => el('a', { href: '#app-' + a.id, class: 'pack-item' + (have().includes(a.id) ? ' got' : ''), onclick: () => { state.cat = 'all'; state.q = ''; document.getElementById('app-q').value = ''; drawFilters(); render(); } }, [tile(a), el('span', { text: a.name })])));
    document.getElementById('app-count').textContent = list.length + (list.length === 1 ? ' app' : ' apps');
    const grid = document.getElementById('app-grid');
    if (!list.length) { grid.replaceChildren(el('p', { class: 'empty', text: 'No app matches. Try another word or category.' })); return; }
    if (state.cat === 'all' && !state.q) {
      grid.replaceChildren(...data.categories.map(c => {
        const items = list.filter(a => a.cat === c.id);
        if (!items.length) return null;
        return el('section', { class: 'app-group' }, [
          el('h3', { class: 'app-group-title', style: '--c:' + c.color }, [el('span', { class: 'bi', text: c.om + ' · ' + c.en }), el('small', { text: items.length + (items.length === 1 ? ' app' : ' apps') })]),
          el('div', { class: 'app-grid' }, items.map(card))
        ]);
      }).filter(Boolean));
    } else grid.replaceChildren(el('div', { class: 'app-grid' }, list.map(card)));
  }

  function drawFilters() {
    document.getElementById('app-cats').replaceChildren(...[['all', 'All'], ['starter', '★ Starter pack']].concat(data.categories.map(c => [c.id, c.en])).map(([id, label]) =>
      el('button', { class: 'pill', 'aria-pressed': String(state.cat === id), onclick: () => { state.cat = id; drawFilters(); render(); } }, [label])));
    document.getElementById('app-who').replaceChildren(...[['all', 'Everyone'], ['visitor', 'Visiting'], ['diaspora', 'Coming home'], ['resident', 'Living here']].map(([id, label]) =>
      el('button', { class: 'pill', 'aria-pressed': String(state.who === id), onclick: () => { state.who = id; drawFilters(); render(); } }, [label])));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try { data = await O.loadJSON('data/apps.json'); } catch (e) { document.getElementById('page').replaceChildren(el('p', { class: 'empty', text: 'This page could not load: ' + e.message })); return; }
    data.categories.forEach(c => { cats[c.id] = c; });
    const q = el('input', { id: 'app-q', type: 'search', class: 'select', placeholder: 'Search apps: bank, taxi, food, bus…', 'aria-label': 'Search apps', oninput: e => { state.q = e.target.value; render(); } });
    document.getElementById('page').replaceChildren(
      el('div', { class: 'wrap' }, [el('div', { class: 'page-head' }, [
        el('p', { class: 'kicker', text: 'Appiiwwan · Apps to download' }),
        el('h1', { text: 'Your phone, ready for Oromia' }),
        el('p', { text: 'Mobile money, banks, rides, food delivery, flights, buses and the rest: every app worth having in Finfinnee and across Oromia, with a download link for your phone.' })
      ])]),
      el('section', { class: 'section deep' }, [el('div', { class: 'wrap' }, [
        el('div', { class: 'starter' }, [
          el('div', { class: 'pack-ring', id: 'pack-ring', role: 'img', 'aria-label': 'Starter pack progress' }, [el('strong', { id: 'pack-num' }), el('small', { text: 'installed' })]),
          el('div', { class: 'pack-body' }, [
            el('p', { class: 'kicker', text: 'Qophii · Starter pack' }),
            el('h2', { class: 'pack-title', text: 'Install these before you land' }),
            el('p', { class: 'note', text: 'Tick each app as you install it; your ticks stay on this device. Most need an Ethiopian SIM, which you can buy at the airport with your passport.' }),
            el('div', { class: 'pack-list', id: 'pack-list' })
          ])
        ])
      ])]),
      el('section', { class: 'section' }, [el('div', { class: 'wrap' }, [
        el('div', { class: 'app-tools' }, [
          q,
          el('div', { class: 'pill-group', id: 'app-cats', role: 'group', 'aria-label': 'Category' }),
          el('div', { class: 'app-who-row' }, [el('span', { class: 'finder-label', text: 'I am' }), el('div', { class: 'pill-group', id: 'app-who', role: 'group', 'aria-label': 'Who is it for' })]),
          el('p', { class: 'count', id: 'app-count', 'aria-live': 'polite' })
        ]),
        el('div', { id: 'app-grid' }),
        el('div', { class: 'op-notes' }, [
          el('p', { class: 'note', text: 'Store links checked ' + new Date(data.checked + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + '. ' + (device === 'both' ? 'Both stores are shown.' : 'Links for your phone are shown first.') + ' Only download from the official store, and never share a PIN or one-time code.' }),
          el('p', { class: 'note' }, ['Icons are simple letter tiles, not the companies’ logos. An app we should add, or one that stopped working? ', el('a', { href: 'contribute.html?type=error', text: 'Tell us' }), '.'])
        ])
      ])])
    );
    drawFilters(); render();
  });
})();
