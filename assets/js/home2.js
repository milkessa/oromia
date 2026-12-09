/* Home page, part two: live facts in the hero, instant search suggestions, the mood picker with
 * "Surprise me", the at-a-glance map, and the films and music strip. */
(function () {
  const O = window.Oromia;
  const { el } = O;
  const $ = id => document.getElementById(id);
  let places = {}, cities = {}, videos = [], operators = [], songs = [];

  /* ------------------------------------------------------------ shared: video in a dialog */
  function openVideo(id, title) {
    let dlg = $('video-dialog');
    if (!dlg) {
      dlg = el('dialog', { id: 'video-dialog', class: 'video-dialog', 'aria-label': 'Video' });
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', () => dlg.replaceChildren());
      document.body.append(dlg);
    }
    dlg.replaceChildren(
      el('div', { class: 'vd-frame' }, [el('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0', title, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true })]),
      el('div', { class: 'vd-bar' }, [el('strong', { text: title }), el('a', { href: 'https://www.youtube.com/watch?v=' + id, target: '_blank', rel: 'noopener', text: 'YouTube' }), el('button', { class: 'btn btn-paper', type: 'button', onclick: () => dlg.close() }, ['Close'])])
    );
    dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
  }
  const thumb = (id, q) => 'https://i.ytimg.com/vi/' + id + '/' + (q || 'hqdefault') + '.jpg';

  /* ------------------------------------------------------------ hero: live facts */
  async function heroLive() {
    const box = $('hero-live'); if (!box) return;
    // One quiet line of facts; each item keeps its label for screen readers and as a tooltip.
    const chip = (label, value, href) => el(href ? 'a' : 'span', { class: 'live-item', href: href || null, title: label, 'aria-label': label + ': ' + value, text: value });
    const paint = (extra) => {
      const t = O.ethiopian.time();
      const [ey, em, ed] = O.ethiopian.today();
      box.replaceChildren(...[
        chip('Ethiopian time', t.hour + ':' + String(t.minute).padStart(2, '0') + ' ' + t.part.en + ' (Ethiopian time)', 'tools.html'),
        chip('Today', ed + ' ' + O.ethiopian.monthName(em, 'om') + ' ' + ey, 'tools.html'),
      ].concat(extra || []));
    };
    paint();
    const extra = [];
    try {
      const w = await O.weather(9.03, 38.74);
      const d = O.describeWeather(w.current.weather_code);
      extra.push(chip('Finfinnee now', Math.round(w.current.temperature_2m) + '°C · ' + d.text, 'city.html?c=finfinnee'));
    } catch (e) { /* offline */ }
    try {
      const n = await nextHoliday();
      if (n) { const short = n.name.replace(/\s*\(.*\)\s*/, ''); extra.push(chip('Next holiday: ' + n.name, n.days === 0 ? short + ' is today' : short + ' in ' + n.days + (n.days === 1 ? ' day' : ' days'), 'events.html')); }
    } catch (e) { /* skip */ }
    paint(extra);
    setInterval(() => paint(extra), 30000);
  }
  O.nextHoliday = () => nextHoliday();
  async function nextHoliday() {
    const data = await O.loadJSON('data/events.json');
    // Count days by the date in Ethiopia (UTC+3), so 'today' matches the Ethiopian date shown beside it.
    const et = O.ethiopian.now(), now = new Date(et.y, et.m - 1, et.d), start = new Date(now);
    const nyDay = y => ((y + 1) % 4 === 0 ? 12 : 11);
    const list = [];
    [now.getFullYear(), now.getFullYear() + 1].forEach(y => data.fixed.forEach(e => {
      let d;
      if (e.id === 'timket') { const [gy, gm, gd] = O.ethiopian.toGregorian(y - 8, 5, 11); d = new Date(gy, gm - 1, gd); }
      else d = new Date(y, e.month - 1, e.id === 'newyear' ? nyDay(y) : e.id === 'meskel' ? nyDay(y) + 16 : e.day);
      if (d >= start) list.push({ name: e.name, date: d });
    }));
    data.dated.filter(e => e.date).forEach(e => { const d = new Date(e.date + 'T00:00:00'); if (d >= start) list.push({ name: e.name, date: d }); });
    list.sort((a, b) => a.date - b.date);
    return list[0] ? { name: list[0].name, date: list[0].date, days: Math.ceil((list[0].date - start) / 864e5) } : null;
  }

  /* ------------------------------------------------------------ hero: instant search */
  const PAGES = [
    ['Map of Oromia', 'map.html', 'Page'], ['Plan a trip', 'plan.html', 'Page'], ['Getting around', 'travel.html', 'Page'], ['Directory: hospitals, hotels, offices', 'directory.html', 'Page'],
    ['Festivals and holidays', 'events.html', 'Page'], ['Irreecha guide', 'irreecha.html', 'Page'], ['Learn Qubee', 'qubee.html', 'Page'], ['Phrasebook', 'words.html', 'Page'],
    ['Tours and vlogs', 'tours.html', 'Page'], ['Apps to download', 'apps.html', 'Page'], ['Oromo music player', 'music.html', 'Page'], ['Coming home: diaspora guide', 'coming-home.html', 'Page'],
    ['Culture and Gadaa', 'culture.html', 'Page'], ['Tools: date converter, prayer times, birr', 'tools.html', 'Page'], ['Emergency numbers', 'tools.html#emergency', 'Page']
  ];
  let index = [];
  function buildIndex(apps) {
    index = PAGES.map(([t, h, k]) => ({ t, h, k }))
      .concat(Object.values(cities).map(c => ({ t: c.name, alt: c.alt || '', h: 'city.html?c=' + c.id, k: 'City' })))
      .concat(Object.values(places).map(p => ({ t: p.name, alt: p.type || '', h: 'place.html?p=' + p.id, k: 'Place' })))
      .concat((apps || []).map(a => ({ t: a.name, alt: a.what, h: 'apps.html#app-' + a.id, k: 'App' })))
      .concat(songs.map(s => ({ t: s.title + ' · ' + s.artist, h: 'music.html?play=' + s.id, k: 'Song' })));
  }
  function suggest() {
    const input = $('q'); if (!input) return;
    const form = input.closest('form');
    const list = el('ul', { class: 'suggest-list', id: 'suggest', role: 'listbox', hidden: true });
    form.append(list);
    input.setAttribute('autocomplete', 'off'); input.setAttribute('role', 'combobox'); input.setAttribute('aria-controls', 'suggest'); input.setAttribute('aria-expanded', 'false');
    let hits = [], at = -1;
    const draw = () => {
      list.replaceChildren(...hits.map((h, i) => el('li', { role: 'option', 'aria-selected': String(i === at), id: 'sg-' + i }, [
        el('a', { href: h.h }, [el('span', { class: 'sg-k', text: h.k }), el('span', { class: 'sg-t', text: h.t })])
      ])));
      list.hidden = !hits.length; input.setAttribute('aria-expanded', String(!!hits.length));
      if (at >= 0) input.setAttribute('aria-activedescendant', 'sg-' + at); else input.removeAttribute('aria-activedescendant');
    };
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      at = -1;
      if (q.length < 2) { hits = []; return draw(); }
      const score = x => { const t = x.t.toLowerCase(); return t.startsWith(q) ? 0 : t.includes(q) ? 1 : (x.alt || '').toLowerCase().includes(q) ? 2 : 9; };
      hits = index.map(x => [score(x), x]).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0]).slice(0, 7).map(([, x]) => x);
      draw();
    });
    input.addEventListener('keydown', e => {
      if (list.hidden) return;
      if (e.key === 'ArrowDown') { at = Math.min(hits.length - 1, at + 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { at = Math.max(-1, at - 1); draw(); e.preventDefault(); }
      else if (e.key === 'Enter' && at >= 0) { location.href = hits[at].h; e.preventDefault(); }
      else if (e.key === 'Escape') { hits = []; draw(); }
    });
    document.addEventListener('click', e => { if (!form.contains(e.target)) { hits = []; draw(); } });
  }

  /* ------------------------------------------------------------ moods + surprise me */
  const MOODS = [
    { id: 'wild', om: 'Bineensota', en: 'Wildlife', color: '#0F7A4F', items: ['bale-mountains', 'awash', 'babile', 'abijata-shalla'] },
    { id: 'lakes', om: 'Haroowwan', en: 'Lakes and craters', color: '#234E70', items: ['wanchi-dandi', 'langano', 'bishoftu-lakes', 'batu', 'dendi'] },
    { id: 'peaks', om: 'Gaarreen', en: 'Mountains and hikes', color: '#5B3A6B', items: ['bale-mountains', 'arsi-mountains', 'zuqualaa', 'menagesha'] },
    { id: 'past', om: 'Seenaa fi amantii', en: 'History and faith', color: '#6B3A1E', items: ['abba-jifar', 'dirree-sheek-huseen', 'nekemte-museum', 'borana-wells'] },
    { id: 'warm', om: 'Burqaa fi holqa', en: 'Hot springs and caves', color: '#A4521C', items: ['sodere', 'ambo', 'sof-umar'] },
    { id: 'city', om: 'Jireenya magaalaa', en: 'City life', color: '#0B5D3B', items: ['city:finfinnee', 'city:adama', 'city:bishoftu', 'city:jimma'] },
    { id: 'fest', om: 'Ayyaana', en: 'Festivals', color: '#8A5A12', items: ['fest:irreecha', 'fest:events'] }
  ];
  const FEST = {
    irreecha: { name: 'Irreecha', type: 'Festival of thanksgiving', summary: 'At the end of the rains, millions gather at Hora Finfinnee and Hora Arsadi with green grass and flowers to give thanks.', href: 'irreecha.html', wiki: 'Irreecha', video: '6Cn_2smdHMw' },
    events: { name: 'Every holiday this year', type: 'Calendar', summary: 'Timket, Meskel, Eid and the rest, with countdowns in the Ethiopian and Gregorian calendars.', href: 'events.html' }
  };
  function item(key) {
    if (key.startsWith('city:')) { const c = cities[key.slice(5)]; return c && { key, name: c.name, type: c.role || 'City', summary: c.summary || '', href: 'city.html?c=' + c.id, wiki: c.wiki, place: c.id === 'finfinnee' ? 'finfinnee' : null }; }
    if (key.startsWith('fest:')) { const f = FEST[key.slice(5)]; return f && Object.assign({ key }, f); }
    const p = places[key]; return p && { key, name: p.name, type: p.type || '', summary: p.summary || '', href: 'place.html?p=' + p.id, wiki: p.wiki, photo: p.photo, place: p.id };
  }
  let mood = O.store.get('oromia.mood', 'lakes'), pickKey = null;
  function drawTabs() {
    $('mood-tabs').replaceChildren(...MOODS.map(m => el('button', { class: 'mood-tab', role: 'tab', style: '--c:' + m.color, 'aria-selected': String(m.id === mood), onclick: () => { mood = m.id; pickKey = null; O.store.set('oromia.mood', mood); drawTabs(); drawStage(); } }, [
      el('span', { class: 'mood-dot', 'aria-hidden': 'true' }), el('span', { class: 'bi', text: m.om + ' · ' + m.en })
    ])));
  }
  function drawStage(spin) {
    const m = MOODS.find(x => x.id === mood) || MOODS[0];
    const items = m.items.map(item).filter(Boolean);
    const it = items.find(x => x.key === pickKey) || items[0];
    pickKey = it.key;
    const vid = it.video || (videos.find(v => v.place && v.place === it.place) || {}).id;
    const vidTitle = vid ? ((videos.find(v => v.id === vid) || {}).title || it.name) : '';
    const tours = it.place ? operators.filter(o => o.trips.some(t => t.places.includes(it.place))).length : 0;
    const hero = el('article', { class: 'mood-hero' + (spin ? ' spin' : ''), style: '--c:' + m.color }, [
      el('div', { class: 'mood-shade' }),
      el('div', { class: 'mood-body' }, [
        el('p', { class: 'mood-type', text: it.type }),
        el('h3', { text: it.name }),
        it.summary ? el('p', { class: 'mood-sum', text: it.summary }) : el('p', { class: 'mood-sum', text: 'Photos, how to get there and the best season are on its page.' }),
        el('div', { class: 'mood-actions' }, [
          el('a', { class: 'btn btn-paper', href: it.href, text: 'Explore →' }),
          vid ? el('button', { class: 'btn btn-glass', type: 'button', onclick: () => openVideo(vid, vidTitle) }, [el('span', { 'aria-hidden': 'true', text: '▶ ' }), 'Watch the film']) : null,
          tours ? el('a', { class: 'btn btn-glass', href: 'tours.html?place=' + it.place + '#operators', text: tours + (tours === 1 ? ' tour goes here' : ' tours go here') }) : null
        ].filter(Boolean))
      ])
    ]);
    if (it.wiki || it.photo) O.heroPhoto(hero, it, 'rgba(16, 20, 17,.78)');
    const rail = el('div', { class: 'mood-rail', role: 'list' }, items.map(x => el('button', { class: 'mood-pick' + (x.key === it.key ? ' on' : ''), role: 'listitem', style: '--c:' + m.color, onclick: () => { pickKey = x.key; drawStage(); } }, [
      el('span', { class: 'mp-name', text: x.name }), el('span', { class: 'mp-type', text: x.type })
    ])));
    $('mood-stage').replaceChildren(hero, rail);
  }
  function surprise() {
    const all = MOODS.flatMap(m => m.items.map(k => [m.id, k])).filter(([, k]) => item(k));
    const btn = $('surprise'); btn.disabled = true;
    const steps = O.reduceMotion ? 1 : 12;
    let n = 0;
    const roll = () => {
      const [mid, key] = all[Math.floor(Math.random() * all.length)];
      mood = mid; pickKey = key; drawTabs(); drawStage(n === steps - 1);
      if (++n < steps) setTimeout(roll, 60 + n * 18); else { btn.disabled = false; O.store.set('oromia.mood', mood); }
    };
    roll();
  }

  /* ------------------------------------------------------------ at-a-glance map (SVG, no library) */
  const GROUPS = { nature: ['bale-mountains', 'awash', 'babile', 'abijata-shalla', 'wanchi-dandi', 'langano', 'bishoftu-lakes', 'batu', 'dendi', 'arsi-mountains', 'zuqualaa', 'menagesha', 'sodere', 'ambo', 'sof-umar'], culture: ['abba-jifar', 'dirree-sheek-huseen', 'nekemte-museum', 'borana-wells', 'haramaya'] };
  let glanceFilter = 'all';
  const NOLABEL = ['sheger', 'bishoftu']; // too close to Finfinnee to label without overlap; still on the map
  async function glance() {
    const host = $('glance-map'); if (!host) return;
    let geo; try { geo = await O.loadJSON('data/oromia-zones.geojson'); } catch (e) { host.remove(); return; }
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    const walk = (c, f) => typeof c[0] === 'number' ? f(c) : c.forEach(x => walk(x, f));
    geo.features.forEach(ft => walk(ft.geometry.coordinates, ([x, y]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }));
    const k = Math.cos((minY + maxY) / 2 * Math.PI / 180), W = 600, pad = 14;
    const sx = (W - 2 * pad) / ((maxX - minX) * k), H = Math.round((maxY - minY) * sx + 2 * pad);
    const P = (lon, lat) => [pad + (lon - minX) * k * sx, pad + (maxY - lat) * sx];
    const pathOf = g => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(poly => poly.map(ring => 'M' + ring.map(([x, y]) => P(x, y).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z').join('')).join('');
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('class', 'glance-svg'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Map of Oromia with cities and places');
    const add = (parent, tag, attrs) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([a, v]) => n.setAttribute(a, v)); parent.append(n); return n; };
    const zg = add(svg, 'g', { class: 'g-zones' });
    geo.features.filter(f => !f.properties.outline).forEach(f => { const p = add(zg, 'path', { d: pathOf(f.geometry), class: 'g-zone' }); add(p, 'title', {}).textContent = f.properties.name; });
    const ol = geo.features.find(f => f.properties.outline); if (ol) add(svg, 'path', { d: pathOf(ol.geometry), class: 'g-outline' });
    const pins = add(svg, 'g', { class: 'g-pins' });
    const pinsList = [];
    const pin = (x, y, cls, label, info, href, group) => {
      const a = add(pins, 'a', { href, class: 'g-pin ' + cls, 'data-group': group, tabindex: '0', 'aria-label': label });
      add(a, 'circle', { cx: x, cy: y, r: 16, class: 'g-hit' });
      add(a, 'circle', { cx: x, cy: y, r: cls.includes('capital') ? 9 : cls.includes('city') ? 6.5 : 5.5, class: 'g-dot' });
      if (cls.includes('capital')) add(a, 'circle', { cx: x, cy: y, r: 9, class: 'g-pulse' });
      if (cls.includes('city') && !NOLABEL.includes(info.id)) { const left = ['ambo', 'shashamane'].includes(info.id); const t = add(a, 'text', { x: left ? x - 10 : x + 12, y: y + 4, 'text-anchor': left ? 'end' : 'start', class: 'g-label' + (cls.includes('capital') ? ' cap' : '') }); t.textContent = label; }
      const show = () => { $('glance-card').replaceChildren(el('p', { class: 'mood-type', text: info.type }), el('h3', { text: label }), info.sum ? el('p', { text: info.sum }) : null, el('a', { class: 'btn btn-red', href, text: 'Open →' })); pinsList.forEach(p => p.classList.toggle('on', p === a)); };
      a.addEventListener('mouseenter', show); a.addEventListener('focus', show);
      a.addEventListener('click', e => { if (matchMedia('(hover: none)').matches && !a.classList.contains('on')) { e.preventDefault(); show(); } });
      pinsList.push(a);
    };
    Object.values(places).forEach(p => { if (p.lat == null) return; const [x, y] = P(p.lon, p.lat); pin(x, y, GROUPS.culture.includes(p.id) ? 'culture' : 'nature', p.name, { type: p.type, sum: p.summary }, 'place.html?p=' + p.id, GROUPS.culture.includes(p.id) ? 'culture' : 'nature'); });
    Object.values(cities).forEach(c => { if (c.lat == null) return; const [x, y] = P(c.lon, c.lat); pin(x, y, 'city' + (c.featured ? ' capital' : ''), c.name, { id: c.id, type: c.role || 'City', sum: c.summary }, 'city.html?c=' + c.id, 'city'); });
    host.replaceChildren(svg);
    const cap = pinsList.find(p => p.classList.contains('capital'));
    if (cap) cap.dispatchEvent(new Event('focus')); else $('glance-card').replaceChildren(el('p', { class: 'note', text: 'Hover or tap a pin.' }));
    const filters = [['all', 'Everything'], ['city', 'Cities'], ['nature', 'Nature'], ['culture', 'Culture']];
    const drawF = () => $('glance-filter').replaceChildren(...filters.map(([id, label]) => el('button', { class: 'pill', 'aria-pressed': String(glanceFilter === id), onclick: () => { glanceFilter = id; drawF(); pinsList.forEach(p => p.classList.toggle('dim', id !== 'all' && p.dataset.group !== id)); } }, [label])));
    drawF();
  }

  /* ------------------------------------------------------------ films and music */
  function watch() {
    const reel = $('home-reel'); if (!reel) return;
    reel.replaceChildren(...videos.slice(0, 10).map(v => el('button', { class: 'reel-card', type: 'button', onclick: () => openVideo(v.id, v.title), 'aria-label': 'Play: ' + v.title }, [
      el('span', { class: 'reel-img' }, [el('img', { src: thumb(v.id), alt: '', loading: 'lazy' }), el('span', { class: 'reel-play', 'aria-hidden': 'true', text: '▶' }), v.official ? el('span', { class: 'badge-official', text: 'Visit Oromia' }) : null]),
      el('span', { class: 'reel-title', text: v.title })
    ])));
    const music = $('home-music'); if (!music || !songs.length) return;
    const top = songs.slice(0, 6);
    music.replaceChildren(
      el('div', { class: 'hm-head' }, [
        el('div', { class: 'mp-eq on', 'aria-hidden': 'true' }, [el('i'), el('i'), el('i'), el('i'), el('i')]),
        el('div', {}, [el('p', { class: 'mood-type', text: 'Oromo music player' }), el('h3', { text: 'Press play and keep exploring' })]),
        el('a', { class: 'btn btn-paper', href: 'music.html', text: 'Open the player' })
      ]),
      el('div', { class: 'hm-songs' }, top.map((s, i) => el('a', { class: 'hm-song', href: 'music.html?play=' + s.id + '#player' }, [
        el('span', { class: 'hm-n', text: String(i + 1).padStart(2, '0') }),
        el('img', { src: thumb(s.id, 'mqdefault'), alt: '', loading: 'lazy' }),
        el('span', { class: 'hm-t' }, [el('strong', { text: s.title }), el('small', { text: s.artist })]),
        el('span', { class: 'hm-play', 'aria-hidden': 'true', text: '▶' })
      ])))
    );
  }


  /* ------------------------------------------------------------ play with Oromia (bento) */
  const GRADES = [['Daballe', 0, 8, 'Childhood, free of duties'], ['Junior Gaammee', 9, 16, 'The years of learning'], ['Foollee', 17, 24, 'Training as a young defender'], ['Kuusaa', 25, 32, 'Serving in defence'], ['Raabaa Doorii', 33, 40, 'Preparing to lead'], ['Gadaa', 41, 48, 'The years of leadership'], ['Yuuba I', 49, 56, 'Advising those in power'], ['Yuuba II–III', 57, 72, 'Keepers of the law'], ['Gadaamoojjii', 73, 80, 'Conducting the rites'], ['Jaarsa', 81, 120, 'Honoured elders']];
  const INTERESTS = [['lakes', 'Lakes'], ['mountains', 'Mountains'], ['wildlife', 'Wildlife'], ['culture', 'Culture'], ['coffee', 'Coffee'], ['hiking', 'Hiking'], ['city', 'City life'], ['hot springs', 'Hot springs']];
  const ICO = p => '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="' + p + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function tile(cls, kicker, title, body, more) {
    return el('article', { class: 'tile-b ' + cls }, [
      el('header', { class: 'tb-head' }, [el('p', { class: 'mood-type', text: kicker }), more ? el('a', { class: 'tb-more', href: more[1], text: more[0] + ' →' }) : null]),
      title ? el('h3', { class: 'tb-title', text: title }) : null
    ].concat(body).filter(Boolean));
  }

  async function countdownTile() {
    const n = await nextHoliday().catch(() => null);
    const digits = el('div', { class: 'cd' });
    const name = el('h3', { class: 'tb-title', text: n ? n.name : 'Holidays' });
    const when = el('p', { class: 'tb-sub', text: n ? n.date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '' });
    const unit = (v, l) => el('div', { class: 'cd-u' }, [el('strong', { text: String(v).padStart(2, '0') }), el('small', { text: l })]);
    const paint = () => {
      if (!n) return;
      // count to midnight at the start of the holiday, Ethiopia time (UTC+3)
      const target = Date.UTC(n.date.getFullYear(), n.date.getMonth(), n.date.getDate()) - 3 * 3600e3;
      let ms = Math.max(0, target - Date.now());
      const d = Math.floor(ms / 864e5); ms -= d * 864e5;
      const h = Math.floor(ms / 36e5); ms -= h * 36e5;
      const m = Math.floor(ms / 6e4); const sec = Math.floor((ms - m * 6e4) / 1000);
      digits.replaceChildren(unit(d, 'days'), unit(h, 'hours'), unit(m, 'min'), unit(sec, 'sec'));
    };
    paint(); setInterval(paint, 1000);
    return tile('tb-count', 'Ayyaana itti aanu · Next holiday', null, [name, when, digits], ['All holidays', 'events.html']);
  }

  function todayTile() {
    const clock = el('div', { class: 'td-clock' });
    const conv = el('p', { class: 'td-conv', 'aria-live': 'polite' });
    const input = el('input', { type: 'date', class: 'select', 'aria-label': 'Pick a date to convert' });
    const paint = () => {
      const t = O.ethiopian.time(), [ey, em, ed] = O.ethiopian.today();
      clock.replaceChildren(
        el('div', {}, [el('strong', { class: 'td-big', text: ed + ' ' + O.ethiopian.monthName(em, 'om') }), el('span', { class: 'td-year', text: String(ey) })]),
        el('div', { class: 'td-time' }, [el('strong', { text: t.hour + ':' + String(t.minute).padStart(2, '0') }), el('small', { text: 'sa’aatii ' + t.part.om })])
      );
    };
    input.addEventListener('input', () => {
      if (!input.value) { conv.textContent = ''; return; }
      const [y, m, d] = input.value.split('-').map(Number);
      const [ey, em, ed] = O.ethiopian.fromGregorian(y, m, d);
      conv.replaceChildren('In the Ethiopian calendar: ', el('strong', { text: ed + ' ' + O.ethiopian.monthName(em, 'om') + ' ' + ey }));
    });
    paint(); setInterval(paint, 30000);
    return tile('tb-today', 'Har’a · Today in Ethiopia', null, [clock, el('label', { class: 'td-label', text: 'Your birthday, or any date:' }), input, conv], ['Calendar tools', 'tools.html']);
  }

  async function quizTile() {
    let all = [];
    try { all = (await O.loadJSON('data/phrases.json')).groups.flatMap(g => g.items).filter(p => p.om && p.en); } catch (e) { /* none */ }
    const box = el('div', { class: 'qz' });
    let streak = 0, best = O.store.get('oromia.homeBest', 0);
    const ask = () => {
      if (all.length < 4) return;
      const pick = all.slice().sort(() => Math.random() - .5);
      const q = pick[0], opts = pick.slice(0, 3).sort(() => Math.random() - .5);
      box.replaceChildren(
        el('p', { class: 'qz-q' }, ['What does ', el('strong', { text: '“' + q.om + '”' }), ' mean?']),
        el('div', { class: 'qz-opts' }, opts.map(o => el('button', { class: 'qz-opt', type: 'button', onclick: ev => {
          const right = o === q;
          box.querySelectorAll('.qz-opt').forEach(b => { b.disabled = true; if (b.textContent === q.en) b.classList.add('right'); });
          if (!right) ev.currentTarget.classList.add('wrong');
          streak = right ? streak + 1 : 0; if (streak > best) { best = streak; O.store.set('oromia.homeBest', best); }
          box.append(el('div', { class: 'qz-foot' }, [el('span', { class: right ? 'qz-yes' : 'qz-no', text: right ? 'Sirrii! Correct.' : 'Not quite.' }), el('span', { class: 'qz-streak', text: '🔥 ' + streak + ' · best ' + best }), el('button', { class: 'btn btn-red', type: 'button', onclick: ask }, ['Next'])]));
        } }, [o.en])))
      );
    };
    ask();
    return tile('tb-quiz', 'Afaan Oromoo · Quick quiz', null, [box], ['Phrasebook', 'words.html']);
  }

  function gadaaTile() {
    const age = O.store.get('oromia.age', 30);
    const slider = el('input', { type: 'range', min: '0', max: '95', value: String(age), 'aria-label': 'Your age', class: 'gd-range' });
    const out = el('div', { class: 'gd-out', 'aria-live': 'polite' });
    const segs = el('div', { class: 'gd-segs', 'aria-hidden': 'true' }, GRADES.map(() => el('i')));
    const paint = () => {
      const a = Number(slider.value); O.store.set('oromia.age', a);
      const i = GRADES.findIndex(g => a >= g[1] && a <= g[2]); const g = GRADES[i];
      [...segs.children].forEach((s, j) => s.classList.toggle('on', j <= i));
      out.replaceChildren(el('span', { class: 'gd-age', text: 'Age ' + a }), el('strong', { class: 'gd-name', text: g[0] }), el('span', { class: 'gd-role', text: g[3] + (a < 41 ? ' · ' + (41 - a) + ' years to leadership' : '') }));
    };
    slider.addEventListener('input', paint); paint();
    return tile('tb-gadaa', 'Sirna Gadaa · Your life stage', 'Where would you stand?', [out, segs, slider], ['Gadaa explained', 'culture.html']);
  }

  function tripTile() {
    let days = 4; const picked = new Set(['lakes', 'culture']);
    const num = el('strong', { class: 'tp-days' });
    const chips = el('div', { class: 'tp-chips' });
    const go = el('a', { class: 'btn btn-red tp-go' });
    const paint = () => {
      num.textContent = String(days);
      chips.replaceChildren(...INTERESTS.map(([id, l]) => el('button', { type: 'button', class: 'tp-chip', 'aria-pressed': String(picked.has(id)), onclick: () => { picked.has(id) ? picked.delete(id) : picked.add(id); paint(); } }, [l])));
      go.href = 'plan.html#' + new URLSearchParams({ d: days, i: [...picked].join(','), s: '1' }).toString();
      go.textContent = 'Build my ' + days + '-day plan →';
    };
    const step = d => () => { days = Math.min(14, Math.max(1, days + d)); paint(); };
    paint();
    return tile('tb-trip', 'Karoora · Trip builder', null, [
      el('div', { class: 'tp-row' }, [el('span', { text: 'I have' }), el('button', { class: 'tp-step', type: 'button', 'aria-label': 'One day less', onclick: step(-1), text: '−' }), num, el('button', { class: 'tp-step', type: 'button', 'aria-label': 'One day more', onclick: step(1), text: '+' }), el('span', { text: 'days and I love…' })]),
      chips, go
    ]);
  }

  const DOCK = [
    ['Irreecha', 'irreecha.html', 'M12 21V9M12 9c0-3 2-5 5-6-1 3-2 5-5 6zM12 12c0-3-2-5-5-6 1 3 2 5 5 6zM6 21h12'],
    ['Getting around', 'travel.html', 'M5 17h14l-1.6-5.2A2 2 0 0 0 15.5 10.4h-7a2 2 0 0 0-1.9 1.4zM7 17v2M17 17v2'],
    ['Map', 'map.html', 'M9 4l6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14'],
    ['Apps', 'apps.html', 'M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2'],
    ['Tours and vlogs', 'tours.html', 'M3 7h13v10H3zM16 10l5-3v10l-5-3'],
    ['Music', 'music.html', 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
    ['Coming home', 'coming-home.html', 'M4 11l8-6 8 6M6 10v9h12v-9M10 19v-5h4v5'],
    ['Get ready', 'ready.html', 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9'],
    ['Learn Qubee', 'qubee.html', 'M4 19V5h6a3 3 0 0 1 0 6H4M14 19l3-8 3 8M15 16h4'],
    ['Directory', 'directory.html', 'M4 4h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM18 8h2M18 12h2M8 9h6M8 13h6'],
    ['Contribute', 'contribute.html', 'M12 5v14M5 12h14']
  ];
  async function playSection() {
    const bento = $('bento'); if (!bento) return;
    bento.replaceChildren(await countdownTile(), todayTile(), await quizTile());
    if ($('dock')) $('dock').replaceChildren(...DOCK.map(([l, h, p], i) => el('a', { class: 'dock-item', href: h, style: '--i:' + i }, [el('span', { class: 'dock-ico', html: ICO(p) }), el('span', { class: 'dock-l', text: l })])));
  }


  /* ------------------------------------------------------------ how long do you have? */
  const LENGTHS = [[1, 'One day', 'A stopover or a free day in Finfinnee'], [3, 'A weekend', 'The city and one escape'], [7, 'A week', 'Lakes, mountains and the city'], [14, 'Two weeks', 'The south-east, coffee country and more']];
  const ALL_TAGS = new Set(['lakes', 'culture', 'mountains', 'wildlife', 'coffee', 'hiking', 'city']);
  function tripPlan(days, circuits, zoneAdv) {
    const flagged = c => c.zones.some(z => zoneAdv[z]);
    const pool = circuits.filter(c => !flagged(c)).map(c => ({ c, score: c.tags.filter(t => ALL_TAGS.has(t)).length })).sort((a, b) => b.score - a.score || a.c.days.length - b.c.days.length);
    const city = circuits.find(c => c.id === 'city');
    const plan = []; let left = days;
    if (days >= 3) { plan.push({ ...city.days[0], circuit: city }); left--; }
    for (const { c } of pool) { if (left <= 0) break; if (c.id === 'city' || c.days.length > left) continue; c.days.forEach(d => plan.push({ ...d, circuit: c })); left -= c.days.length; }
    const extra = city.days.slice(days >= 3 ? 1 : 0);
    while (left > 0) { const d = extra.shift(); plan.push(d ? { ...d, circuit: city } : { title: 'Free day in Finfinnee', stops: ['Your choice: markets, cafés, a museum'], circuit: { name: 'Your choice' } }); left--; }
    return plan;
  }
  async function tripSection() {
    if (!$('trip-tabs')) return;
    let circuits = [], zoneAdv = {};
    let cnames = {};
    try { const [c, z, ci] = await Promise.all([O.loadJSON('data/circuits.json'), O.loadJSON('data/zones.json'), O.loadJSON('data/cities.json')]); circuits = c.circuits; z.zones.forEach(x => { zoneAdv[x.id] = x.advisory; }); ci.cities.forEach(x => { cnames[x.id] = x.name; }); }
    catch (e) { $('trip-plan').replaceChildren(el('p', { class: 'empty', text: 'Trip ideas could not load. Try the planner instead.' }), el('a', { class: 'btn btn-red', href: 'plan.html', text: 'Open the planner' })); return; }
    let pick = O.store.get('oromia.tripLen', 3);
    const paint = () => {
      O.store.set('oromia.tripLen', pick);
      $('trip-tabs').replaceChildren(...LENGTHS.map(([d, label, hint]) => el('button', { class: 'trip-tab', role: 'tab', 'aria-selected': String(d === pick), onclick: () => { pick = d; paint(); } }, [el('strong', { text: label }), el('small', { text: hint })])));
      const plan = tripPlan(pick, circuits, zoneAdv);
      const away = plan.filter(p => p.circuit && p.circuit.id && p.circuit.id !== 'city').length;
      // The gist, not every day: the towns you stay in, in order, with how many days each, and a few highlights.
      const legs = [];
      plan.forEach(d => { const c = d.city || 'finfinnee', last = legs[legs.length - 1]; if (last && last.city === c) last.days++; else legs.push({ city: c, days: 1 }); });
      const highlights = [...new Set(plan.filter(d => d.circuit && d.circuit.id && d.circuit.id !== 'city' && !/^Drive|^Fly|^Return|^Back/i.test(d.title)).map(d => d.title))].slice(0, 3);
      const href = 'plan.html#' + new URLSearchParams({ d: pick, i: [...ALL_TAGS].join(','), s: '1' }).toString();
      $('trip-plan').replaceChildren(el('div', { class: 'tp-card' }, [
        el('div', { class: 'tp-head' }, [
          el('p', { class: 'tp-big' }, [el('strong', { text: String(pick) }), ' ' + (pick === 1 ? 'day' : 'days')]),
          el('p', { class: 'tp-sub', text: (pick - away) + ' in Finfinnee · ' + away + ' out in Oromia · avoids zones under travel advisories' })
        ]),
        el('ol', { class: 'tp-route', 'aria-label': 'Where you stay' }, legs.map(l => el('li', {}, [
          el('span', { class: 'tp-dot', 'aria-hidden': 'true' }),
          el('strong', { text: cnames[l.city] || l.city }),
          el('small', { text: l.days + (l.days === 1 ? ' day' : ' days') })
        ]))),
        highlights.length ? el('div', { class: 'tp-high' }, [el('p', { class: 'tp-label', text: 'Highlights' }), el('ul', {}, highlights.map(h => el('li', { text: h })))]) : null,
        el('div', { class: 'tp-actions' }, [
          el('a', { class: 'btn btn-red', href, text: 'See the day-by-day plan →' }),
          el('a', { class: 'btn btn-line', href: 'travel.html', text: 'How to get around' })
        ])
      ].filter(Boolean)));
    };
    paint();
  }

  /* ------------------------------------------------------------ essentials */
  const ESSENTIALS = O.ESSENTIALS;
  // Compact tiles: an icon and a title (plus a short line on wide screens), like an app's home screen.
  const ESS_ICONS = {
    'travel.html': ['<rect x="4" y="3.5" width="16" height="14" rx="3"/><path d="M4 11h16M7.5 20.5v-3M16.5 20.5v-3"/><circle cx="8" cy="14.5" r="1"/><circle cx="16" cy="14.5" r="1"/>', '#E6EEFA', '#2457A6'],
    'apps.html': ['<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>', '#EEEAF8', '#5B4BA8'],
    'ready.html': ['<path d="M5 12.5l4 4 10-10"/><rect x="3" y="3" width="18" height="18" rx="4"/>', '#E3F1E8', '#0B5D3B'],
    'coming-home.html': ['<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>', '#FBEEDB', '#8A5A12'],
    'directory.html': ['<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', '#E2F2F1', '#12706A'],
    'tools.html#emergency': ['<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17v.5"/>', '#FCEDEB', '#9E2A20'],
    'tools.html': ['<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', '#E6EEFA', '#2457A6'],
    'words.html': ['<path d="M4 5h11a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3z"/><path d="M8 9h6M8 13h4"/>', '#E2F2F1', '#12706A'],
    'events.html': ['<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', '#FBEEDB', '#8A5A12'],
    'irreecha.html': ['<path d="M12 21c-4-3-7-6-7-10a7 7 0 0 1 14 0c0 4-3 7-7 10z"/><path d="M12 8v6M9 11h6"/>', '#E3F1E8', '#0B5D3B']
  };
  function essentials() {
    const list = $('essentials-list'); if (!list) return;
    list.className = 'ess-grid';
    list.replaceChildren(...ESSENTIALS.map(([t, h, d]) => {
      const [ic, bg, fg] = ESS_ICONS[h] || ESS_ICONS['ready.html'];
      return el('li', {}, [el('a', { class: 'ess-tile', href: h }, [
        el('span', { class: 'q-ico', style: '--qb:' + bg + ';--qc:' + fg, html: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ic + '</svg>' }),
        el('span', { class: 'ess-t' }, [el('strong', { text: t }), el('small', { text: d })])
      ])]);
    }));
    const b = $('ess-search'); if (b) { b.className = 'ess-search-link'; b.textContent = 'Search everything →'; b.addEventListener('click', () => O.openSearch()); }
  }

  /* ------------------------------------------------------------ install (add to home screen) */
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; drawInstall(); });
  function drawInstall() {
    const box = $('install-actions'), note = $('install-note'); if (!box) return;
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    if (standalone) { box.replaceChildren(el('span', { class: 'done-chip', text: '✓ Installed on this device' })); note.textContent = ''; return; }
    if (deferredInstall) {
      box.replaceChildren(el('button', { class: 'btn btn-red', type: 'button', onclick: async () => {
        deferredInstall.prompt(); const r = await deferredInstall.userChoice; deferredInstall = null;
        note.textContent = r.outcome === 'accepted' ? 'Installed. Look for oromiyaa.et on your home screen.' : 'No problem: you can install it any time from your browser menu.';
        drawInstall();
      } }, ['Add to home screen']));
      note.textContent = '';
    } else {
      box.replaceChildren();
      note.textContent = ios ? 'On iPhone: tap the Share button in Safari, then “Add to Home Screen”.' : 'Open your browser menu and choose “Install app” or “Add to Home screen”.';
    }
  }

  /* ------------------------------------------------------------ hero search opens the palette */
  function heroSearch() {
    const b = $('hero-search'); if (!b) return;
    b.addEventListener('click', () => O.openSearch());
  }

  /* ------------------------------------------------------------ start */
  document.addEventListener('DOMContentLoaded', async () => {
    heroLive(); heroSearch(); essentials(); drawInstall(); tripSection();
    let apps = [];
    try {
      const [p, c, v, o, s, a] = await Promise.all([
        O.loadJSON('data/places.json'), O.loadJSON('data/cities.json'), O.loadJSON('data/videos.json').catch(() => ({ videos: [] })),
        O.loadJSON('data/operators.json').catch(() => ({ operators: [] })), O.loadJSON('data/songs.json').catch(() => ({ songs: [] })), O.loadJSON('data/apps.json').catch(() => ({ apps: [] }))
      ]);
      p.places.forEach(x => { places[x.id] = x; }); c.cities.forEach(x => { cities[x.id] = x; });
      videos = v.videos; operators = o.operators; songs = s.songs; apps = a.apps;
    } catch (e) { return; }
    buildIndex(apps); suggest();
    if ($('mood-tabs')) { drawTabs(); drawStage(); $('surprise').addEventListener('click', surprise); }
    glance(); watch(); playSection();
    O.onLang(() => { drawTabs(); });
  });
})();
