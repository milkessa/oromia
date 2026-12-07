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
    const chip = (label, value, href) => el(href ? 'a' : 'span', { class: 'live-chip', href: href || null }, [el('small', { text: label }), el('strong', { text: value })]);
    const paint = (extra) => {
      const t = O.ethiopian.time();
      const [ey, em, ed] = O.ethiopian.today();
      box.replaceChildren(...[
        chip('Ethiopian time', t.hour + ':' + String(t.minute).padStart(2, '0') + ' ' + t.part.en, 'tools.html'),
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
      if (n) extra.push(chip('Next holiday', n.name + ' · ' + (n.days === 0 ? 'today' : 'in ' + n.days + 'd'), 'events.html'));
    } catch (e) { /* skip */ }
    paint(extra);
    setInterval(() => paint(extra), 30000);
  }
  async function nextHoliday() {
    const data = await O.loadJSON('data/events.json');
    const now = new Date(), start = new Date(now); start.setHours(0, 0, 0, 0);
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
    return list[0] ? { name: list[0].name, days: Math.ceil((list[0].date - start) / 864e5) } : null;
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
    { id: 'wild', om: 'Bineensota', en: 'Wildlife', color: '#1D5A3B', items: ['bale-mountains', 'awash', 'babile', 'abijata-shalla'] },
    { id: 'lakes', om: 'Haroowwan', en: 'Lakes and craters', color: '#234E70', items: ['wanchi-dandi', 'langano', 'bishoftu-lakes', 'batu', 'dendi'] },
    { id: 'peaks', om: 'Gaarreen', en: 'Mountains and hikes', color: '#5B3A6B', items: ['bale-mountains', 'arsi-mountains', 'zuqualaa', 'menagesha'] },
    { id: 'past', om: 'Seenaa fi amantii', en: 'History and faith', color: '#6B3A1E', items: ['abba-jifar', 'dirree-sheek-huseen', 'nekemte-museum', 'borana-wells'] },
    { id: 'warm', om: 'Burqaa fi holqa', en: 'Hot springs and caves', color: '#A4521C', items: ['sodere', 'ambo', 'sof-umar'] },
    { id: 'city', om: 'Jireenya magaalaa', en: 'City life', color: '#8C2A1C', items: ['city:finfinnee', 'city:adama', 'city:bishoftu', 'city:jimma'] },
    { id: 'fest', om: 'Ayyaana', en: 'Festivals', color: '#8A5410', items: ['fest:irreecha', 'fest:events'] }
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
    if (it.wiki || it.photo) O.heroPhoto(hero, it, 'rgba(23,18,13,.78)');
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
    $('glance-card').replaceChildren(el('p', { class: 'note', text: 'Hover or tap a pin.' }));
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

  /* ------------------------------------------------------------ start */
  document.addEventListener('DOMContentLoaded', async () => {
    heroLive();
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
    glance(); watch();
    O.onLang(() => { drawTabs(); });
  });
})();
