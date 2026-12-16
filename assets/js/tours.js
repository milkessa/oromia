/* Tours and vlogs: a finder for tour operators and their trips, and a video explorer with a map.
 * Data: data/operators.json, data/videos.json, data/places.json, data/cities.json. */
(function () {
  const O = window.Oromia;
  const { el } = O;
  let ops = [], vids = [], places = {}, opData = {}, vidData = {};
  const state = { place: 'all', len: 'all', budget: 4000, sort: 'rating', compare: [], vplace: 'all', playing: null };

  const placeName = id => id === 'finfinnee' ? 'Finfinnee (Addis Ababa)' : (places[id] ? places[id].name : 'Across Oromia');
  const short = id => id === 'finfinnee' ? 'Finfinnee' : (places[id] ? places[id].name.replace(/ National Park| crater lakes and Hora Arsadi| Eco Tourism Village/g, '') : 'Oromia');
  const fmtUSD = n => 'US$' + n.toLocaleString('en-US');
  const fmtDate = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const stars = r => el('span', { class: 'stars', 'aria-hidden': 'true' }, [el('span', { class: 'stars-on', style: '--w:' + (r / 5 * 100) + '%', text: '★★★★★' }), el('span', { class: 'stars-off', text: '★★★★★' })]);

  /* ------------------------------------------------------------ Trip finder */
  const LENS = [['all', 'Any length'], ['short', '1–3 days'], ['mid', '4–7 days'], ['long', '8+ days']];
  const inLen = d => state.len === 'all' || (state.len === 'short' && d <= 3) || (state.len === 'mid' && d >= 4 && d <= 7) || (state.len === 'long' && d >= 8);
  function matches(t) { return inLen(t.days) && t.from_usd <= state.budget && (state.place === 'all' || t.places.includes(state.place)); }

  function finderControls() {
    const placeIds = [...new Set(ops.flatMap(o => o.trips.flatMap(t => t.places)))];
    const box = el('div', { class: 'finder' });
    const draw = () => {
      const budgetOut = el('output', { class: 'budget-out', text: state.budget >= 4000 ? 'Any budget' : 'Up to ' + fmtUSD(state.budget) });
      const slider = el('input', { type: 'range', min: '400', max: '4000', step: '100', value: String(state.budget), 'aria-label': 'Budget per person in US dollars' });
      slider.addEventListener('input', () => { state.budget = Number(slider.value); budgetOut.textContent = state.budget >= 4000 ? 'Any budget' : 'Up to ' + fmtUSD(state.budget); renderOps(); });
      box.replaceChildren(
        el('div', { class: 'finder-row' }, [el('span', { class: 'finder-label', text: 'Where' }), el('div', { class: 'pill-group' },
          [['all', 'Anywhere']].concat(placeIds.map(id => [id, short(id)])).map(([id, label]) => el('button', { class: 'pill', 'aria-pressed': String(state.place === id), onclick: () => { state.place = id; draw(); renderOps(); } }, [label])))]),
        el('div', { class: 'finder-row' }, [el('span', { class: 'finder-label', text: 'How long' }), el('div', { class: 'pill-group' },
          LENS.map(([id, label]) => el('button', { class: 'pill', 'aria-pressed': String(state.len === id), onclick: () => { state.len = id; draw(); renderOps(); } }, [label])))]),
        el('div', { class: 'finder-row' }, [el('span', { class: 'finder-label', text: 'Budget' }), el('div', { class: 'budget' }, [slider, budgetOut])]),
        el('div', { class: 'finder-row' }, [el('span', { class: 'finder-label', text: 'Sort' }), el('div', { class: 'pill-group' },
          [['rating', 'Best rated'], ['price', 'Lowest price'], ['reviews', 'Most reviews']].map(([id, label]) => el('button', { class: 'pill', 'aria-pressed': String(state.sort === id), onclick: () => { state.sort = id; draw(); renderOps(); } }, [label])))])
      );
    };
    draw();
    return box;
  }

  /* ------------------------------------------------------------ Operator cards */
  function opCard(o) {
    const hits = o.trips.filter(matches);
    const cheapest = Math.min(...o.trips.map(t => t.from_usd));
    const inCompare = state.compare.includes(o.id);
    const tripList = el('ul', { class: 'trips' }, o.trips.map(t => {
      const ok = matches(t);
      return el('li', { class: ok ? 'hit' : 'miss' }, [
        el('div', { class: 'trip-top' }, [el('strong', { text: t.title }), el('span', { class: 'trip-price', text: 'from ' + fmtUSD(t.from_usd) })]),
        el('div', { class: 'trip-meta' }, [el('span', { class: 'trip-days', text: t.days + (t.days === 1 ? ' day' : ' days') })].concat(
          t.places.map(id => id === 'finfinnee' ? el('a', { class: 'tag', href: 'city?c=finfinnee', text: 'Finfinnee' }) : el('a', { class: 'tag', href: 'place?p=' + id, text: short(id) }))))
      ]);
    }));
    return el('article', { class: 'op' + (hits.length ? '' : ' faded'), id: 'op-' + o.id }, [
      el('header', { class: 'op-head' }, [
        el('div', { class: 'op-mono', 'aria-hidden': 'true', text: o.name.split(/\s+/).filter(w => /^[A-Z]/.test(w)).slice(0, 2).map(w => w[0]).join('') }),
        el('div', { class: 'op-title' }, [
          el('h3', { text: o.name }),
          el('p', { class: 'op-rating' }, [stars(o.rating), ' ' + o.rating.toFixed(1) + ' · ' + o.reviews + ' reviews on SafariBookings'])
        ])
      ]),
      el('dl', { class: 'op-facts' }, [
        el('div', {}, [el('dt', { text: 'Since' }), el('dd', { text: String(o.founded) })]),
        el('div', {}, [el('dt', { text: 'Team' }), el('dd', { text: o.team })]),
        el('div', {}, [el('dt', { text: 'Trips' }), el('dd', { text: String(o.tours_total) })]),
        el('div', {}, [el('dt', { text: 'From' }), el('dd', { text: fmtUSD(cheapest) })])
      ]),
      el('p', { class: 'op-office' }, [el('span', { 'aria-hidden': 'true', text: '⌖ ' }), o.office]),
      el('details', { class: 'op-trips', open: hits.length ? true : null }, [
        el('summary', { text: hits.length ? hits.length + ' of these trips match' : 'No trip matches your choices — see all ' + o.trips.length }),
        tripList
      ]),
      el('div', { class: 'op-actions' }, [
        el('a', { class: 'btn btn-red', href: o.web, target: '_blank', rel: 'noopener', text: 'Website' }),
        el('a', { class: 'btn btn-line', href: o.profile, target: '_blank', rel: 'noopener', text: 'Reviews' }),
        el('button', { class: 'btn btn-line compare-btn', 'aria-pressed': String(inCompare), onclick: () => toggleCompare(o.id) }, [inCompare ? '✓ Comparing' : '+ Compare'])
      ])
    ]);
  }

  function renderOps() {
    const sorted = ops.slice().sort((a, b) => {
      const ha = a.trips.some(matches) ? 0 : 1, hb = b.trips.some(matches) ? 0 : 1;
      if (ha !== hb) return ha - hb;
      if (state.sort === 'price') return Math.min(...a.trips.filter(matches).map(t => t.from_usd), 1e9) - Math.min(...b.trips.filter(matches).map(t => t.from_usd), 1e9);
      if (state.sort === 'reviews') return b.reviews - a.reviews;
      return b.rating - a.rating || b.reviews - a.reviews;
    });
    const n = ops.filter(o => o.trips.some(matches)).length;
    const tripsN = ops.reduce((s, o) => s + o.trips.filter(matches).length, 0);
    document.getElementById('op-count').textContent = tripsN + (tripsN === 1 ? ' trip' : ' trips') + ' from ' + n + (n === 1 ? ' operator' : ' operators') + ' match';
    document.getElementById('op-list').replaceChildren(...sorted.map(opCard));
  }

  /* ------------------------------------------------------------ Compare drawer */
  function toggleCompare(id) {
    const i = state.compare.indexOf(id);
    if (i >= 0) state.compare.splice(i, 1);
    else { if (state.compare.length >= 3) state.compare.shift(); state.compare.push(id); }
    renderOps(); renderCompare();
  }
  function renderCompare() {
    const box = document.getElementById('compare');
    if (!state.compare.length) { box.hidden = true; box.replaceChildren(); return; }
    box.hidden = false;
    const list = state.compare.map(id => ops.find(o => o.id === id));
    const row = (label, fn) => el('tr', {}, [el('th', { scope: 'row', text: label })].concat(list.map(o => el('td', {}, [fn(o)]))));
    box.replaceChildren(
      el('div', { class: 'compare-head' }, [
        el('strong', { text: 'Comparing ' + list.length + (list.length < 2 ? ' — add another' : '') }),
        el('button', { class: 'btn btn-line', onclick: () => { state.compare = []; renderOps(); renderCompare(); } }, ['Clear'])
      ]),
      el('div', { class: 'compare-scroll' }, [el('table', { class: 'compare-table' }, [
        el('thead', {}, [el('tr', {}, [el('th', {})].concat(list.map(o => el('th', { scope: 'col', text: o.name }))))]),
        el('tbody', {}, [
          row('Rating', o => o.rating.toFixed(1) + ' (' + o.reviews + ')'),
          row('Since', o => String(o.founded)),
          row('Team', o => o.team),
          row('Cheapest trip', o => fmtUSD(Math.min(...o.trips.map(t => t.from_usd)))),
          row('Bale', o => o.trips.some(t => t.places.includes('bale-mountains')) ? '✓' : '—'),
          row('Awash', o => o.trips.some(t => t.places.includes('awash')) ? '✓' : '—'),
          row('Rift Valley lakes', o => o.trips.some(t => t.places.some(p => ['langano', 'abijata-shalla', 'batu'].includes(p))) ? '✓' : '—'),
          row('', o => el('a', { href: o.web, target: '_blank', rel: 'noopener', text: 'Website →' }))
        ])
      ])])
    );
  }

  /* ------------------------------------------------------------ Videos */
  const WATCHED = 'oromia.watched';
  const watched = () => O.store.get(WATCHED, []);
  const thumb = id => 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';

  function play(v, scroll) {
    state.playing = v.id;
    const w = watched(); if (!w.includes(v.id)) { w.push(v.id); O.store.set(WATCHED, w); }
    const stage = document.getElementById('stage');
    stage.replaceChildren(
      el('div', { class: 'stage-frame' }, [el('iframe', {
        src: 'https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0&modestbranding=1',
        title: v.title, allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen', allowfullscreen: true, loading: 'lazy'
      })]),
      stageCaption(v)
    );
    renderVids(); renderProgress();
    if (scroll) stage.scrollIntoView({ behavior: O.reduceMotion ? 'auto' : 'smooth', block: 'center' });
  }
  function stageCaption(v) {
    return el('div', { class: 'stage-cap' }, [
      el('div', {}, [
        el('p', { class: 'stage-place', text: placeName(v.place) + (v.official ? ' · Visit Oromia film' : '') }),
        el('h3', { text: v.title })
      ]),
      el('div', { class: 'row' }, [
        v.place && v.place !== 'finfinnee' && places[v.place] ? el('a', { class: 'btn btn-line', href: 'place?p=' + v.place, text: 'About this place' }) : null,
        v.place === 'finfinnee' ? el('a', { class: 'btn btn-line', href: 'city?c=finfinnee', text: 'Finfinnee guide' }) : null,
        el('a', { class: 'btn btn-line', href: 'https://www.youtube.com/watch?v=' + v.id, target: '_blank', rel: 'noopener', text: 'Watch on YouTube' })
      ].filter(Boolean))
    ]);
  }
  function poster(v) {
    // Shows the thumbnail until someone presses play, so nothing loads from YouTube on its own.
    const stage = document.getElementById('stage');
    stage.replaceChildren(
      el('button', { class: 'stage-poster', 'aria-label': 'Play: ' + v.title, onclick: () => play(v) }, [
        el('img', { src: thumb(v.id), alt: '', loading: 'lazy' }),
        el('span', { class: 'big-play', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>' })
      ]),
      stageCaption(v)
    );
  }

  function vidList() { return vids.filter(v => state.vplace === 'all' || v.place === state.vplace || (state.vplace === 'official' && v.official)); }

  function renderVids() {
    const w = watched();
    const list = vidList();
    document.getElementById('vid-count').textContent = list.length + (list.length === 1 ? ' film' : ' films');
    document.getElementById('reel').replaceChildren(...list.map((v, i) => el('button', {
      class: 'clip' + (state.playing === v.id ? ' now' : '') + (w.includes(v.id) ? ' seen' : ''), style: '--i:' + i,
      onclick: () => play(v, true), 'aria-label': 'Play: ' + v.title + ', ' + placeName(v.place)
    }, [
      el('span', { class: 'clip-thumb' }, [
        el('img', { src: thumb(v.id), alt: '', loading: 'lazy' }),
        v.official ? el('span', { class: 'badge-official', text: 'Visit Oromia' }) : null,
        w.includes(v.id) ? el('span', { class: 'badge-seen', text: '✓ Watched' }) : null,
        el('span', { class: 'clip-play', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>' })
      ]),
      el('span', { class: 'clip-place', text: short(v.place) }),
      el('span', { class: 'clip-title', text: v.title })
    ])));
  }

  function vidFilters() {
    const ids = [...new Set(vids.map(v => v.place).filter(Boolean))];
    const box = el('div', { class: 'pill-group', role: 'group', 'aria-label': 'Choose a place' });
    const draw = () => box.replaceChildren(...[['all', 'All places'], ['official', 'Visit Oromia films']].concat(ids.map(id => [id, short(id)])).map(([id, label]) =>
      el('button', { class: 'pill', 'aria-pressed': String(state.vplace === id), onclick: () => { state.vplace = id; draw(); renderVids(); highlightPin(); const first = vidList()[0]; if (first && state.playing === null) poster(first); } }, [label])));
    draw();
    vidFilters.redraw = draw;
    return box;
  }

  function renderProgress() {
    const seenPlaces = new Set(vids.filter(v => watched().includes(v.id)).map(v => v.place || 'oromia'));
    const all = new Set(vids.map(v => v.place || 'oromia'));
    const pct = Math.round(seenPlaces.size / all.size * 100);
    document.getElementById('explore').replaceChildren(
      el('div', { class: 'explore-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct), 'aria-label': 'Places you have explored' }, [el('span', { style: '--p:' + pct + '%' })]),
      el('p', { class: 'note', text: seenPlaces.size ? 'You have travelled to ' + seenPlaces.size + ' of ' + all.size + ' places on film. Saved on this device only.' : 'Watch a film from each place to fill the bar: ' + all.size + ' places to go.' })
    );
  }

  /* Map of where each film was made: tap a pin to see that place's films. */
  let vmap, pins = {};
  function coords(id) {
    if (id === 'finfinnee') return [9.03, 38.74];
    const p = places[id]; return p && p.lat != null ? [p.lat, p.lon] : null;
  }
  function buildVidMap() {
    const box = document.getElementById('vid-map');
    if (!window.L) { box.replaceChildren(el('p', { class: 'note', style: { padding: '16px' }, text: 'The map needs an internet connection; the places are listed above it.' })); return; }
    vmap = L.map(box, { scrollWheelZoom: false, zoomControl: true, attributionControl: true }).setView([8.2, 39], 6);
    vmap.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    vmap.on('layeradd', () => box.querySelectorAll('.leaflet-overlay-pane svg').forEach(s => s.setAttribute('aria-hidden', 'true')));
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 12, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(vmap);
    O.loadJSON('data/oromia-zones.geojson').then(g => {
      const ol = g.features.find(f => f.properties.outline);
      if (ol) { const lay = L.geoJSON(ol, { style: { color: '#0B5D3B', weight: 2, fill: true, fillColor: '#E9A23B', fillOpacity: .06 }, interactive: false }).addTo(vmap); vmap.fitBounds(lay.getBounds(), { padding: [10, 10] }); }
    }).catch(() => {});
    const byPlace = {};
    vids.forEach(v => { if (v.place) (byPlace[v.place] = byPlace[v.place] || []).push(v); });
    Object.entries(byPlace).forEach(([id, list]) => {
      const c = coords(id); if (!c) return;
      const icon = L.divIcon({ className: '', html: '<div class="vpin"><span>' + list.length + '</span></div>', iconSize: [34, 34], iconAnchor: [17, 17] });
      pins[id] = L.marker(c, { icon, title: short(id), alt: short(id), keyboard: true }).addTo(vmap)
        .bindTooltip(short(id) + ' · ' + list.length + (list.length === 1 ? ' film' : ' films'))
        .on('click', () => { state.vplace = id; vidFilters.redraw(); renderVids(); highlightPin(); poster(list[0]); });
    });
  }
  function highlightPin() {
    Object.entries(pins).forEach(([id, m]) => { const n = m.getElement(); if (n) n.firstChild.classList.toggle('on', state.vplace === id); });
  }
  function loadMap() {
    if (window.L) return buildVidMap();
    const s = document.createElement('script'); s.type = 'module'; s.src = 'assets/vendor/leaflet/load.js';
    window.addEventListener('leaflet-ready', buildVidMap, { once: true });
    s.onerror = buildVidMap; document.head.append(s);
  }

  /* ------------------------------------------------------------ Page */
  document.addEventListener('DOMContentLoaded', async () => {
    try {
      [opData, vidData] = await Promise.all([O.loadJSON('data/operators.json'), O.loadJSON('data/videos.json')]);
      const p = await O.loadJSON('data/places.json');
      p.places.forEach(x => { places[x.id] = x; });
    } catch (e) {
      document.getElementById('page').replaceChildren(el('p', { class: 'empty', text: 'This page could not load: ' + e.message }));
      return;
    }
    ops = opData.operators; vids = vidData.videos;
    const askPlace = new URLSearchParams(location.search).get('place');
    if (askPlace && ops.some(o => o.trips.some(t => t.places.includes(askPlace)))) state.place = askPlace;
    document.getElementById('page').replaceChildren(
      el('div', { class: 'wrap' }, [el('div', { class: 'page-head' }, [
        el('p', { class: 'kicker', text: 'Imala · Tours and vlogs' }),
        el('h1', { text: 'Go with people who know the way' }),
        el('p', { text: 'Tour operators running trips from Finfinnee into Bale, Awash, the Rift Valley lakes and coffee country, with their trips and prices side by side. Then watch Oromia on film, place by place.' }),
        el('nav', { class: 'jump', 'aria-label': 'On this page' }, [
          el('a', { class: 'btn btn-red', href: '#operators', text: 'Find a tour' }),
          el('a', { class: 'btn btn-line', href: '#vlogs', text: 'Watch the films' })
        ])
      ])]),
      el('section', { class: 'section deep', id: 'operators' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Qindeessitoota imalaa · Tour operators' }),
        el('h2', { class: 'section-title', text: 'Find the trip that fits' }),
        finderControls(),
        el('p', { class: 'op-count', id: 'op-count', 'aria-live': 'polite' }),
        el('aside', { class: 'compare', id: 'compare', hidden: true, 'aria-live': 'polite' }),
        el('div', { class: 'op-list', id: 'op-list' }),
        el('div', { class: 'op-notes' }, [
          el('p', { class: 'note' }, ['Trips, prices, ratings and offices from each operator’s ', el('a', { href: opData.source_url, target: '_blank', rel: 'noopener', text: 'SafariBookings profile' }), ', checked ' + fmtDate(opData.checked) + '. Prices are “from”, per person, in US dollars, and change often: confirm with the operator.']),
          el('p', { class: 'note' }, ['Being listed is not an endorsement. Ask any operator for its tourism licence, and check that the route avoids zones under travel advisories (see the ', el('a', { href: 'map', text: 'map' }), '). Run tours in Oromia? ', el('a', { href: 'contribute?type=operator', text: 'Ask to be listed' }), '.'])
        ])
      ])]),
      el('section', { class: 'section', id: 'vlogs' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Viidiyoo · Vlogs and films' }),
        el('h2', { class: 'section-title', text: 'Oromia on film' }),
        el('p', { class: 'lead', style: { maxWidth: '720px' }, text: 'Films from Visit Oromia and travellers’ vlogs, from the Sanetti Plateau to the shores of Langano. Pick a place on the map or below, then press play.' }),
        el('div', { class: 'cinema' }, [
          el('div', { class: 'stage', id: 'stage' }),
          el('div', { class: 'cinema-side' }, [
            el('div', { class: 'vid-map', id: 'vid-map', role: 'region', 'aria-label': 'Map of where the films were made' }),
            el('div', { class: 'explore', id: 'explore' })
          ])
        ]),
        el('div', { class: 'reel-tools' }, [vidFilters(), el('span', { class: 'count', id: 'vid-count', 'aria-live': 'polite' })]),
        el('div', { class: 'reel', id: 'reel' }),
        el('p', { class: 'note', style: { marginTop: '16px' } }, ['Films play from YouTube; nothing loads from YouTube until you press play. Made a film about Oromia? ', el('a', { href: 'contribute?type=video', text: 'Send us the link' }), '.'])
      ])])
    );
    renderOps();
    renderVids(); renderProgress();
    poster(vids[0]);
    loadMap();
    O.watchReveals();
    if (location.hash) { const t = document.querySelector(location.hash); if (t) t.scrollIntoView(); }
  });
})();
