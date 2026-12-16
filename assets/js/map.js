/* Map page: a real OpenStreetMap map (Leaflet) with cities, places and zone pins and the zone outlines,
 * plus the schematic grid of zones coloured by travel advisory, with a details panel. */
(function () {
  const { el, loadJSON } = window.Oromia;
  let cities = [];
  let data, places = {}, selected = 'south-west-shewa', filter = 'all';

  function formatDate(iso) {
    const d = new Date(iso + 'T00:00:00');
    return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function renderFilters() {
    const opts = [['all', 'All zones'], ['adv', 'Under advisory'], ['clear', 'Not listed']];
    document.getElementById('filters').replaceChildren(...opts.map(([id, label]) => el('button', {
      class: 'pill', 'aria-pressed': String(filter === id), onclick: () => { filter = id; renderFilters(); renderGrid(); }
    }, [label])));
  }

  let tiles = [];

  function buildGrid() {
    tiles = data.zones.map((z, i) => el('button', {
      class: 'zone' + (z.advisory ? ' adv' : ''),
      'data-id': z.id,
      style: { gridColumn: z.col, gridRow: z.row, animationDelay: (i * 35) + 'ms' },
      onclick: () => { selected = z.id; history.replaceState(null, '', '#' + z.id); renderGrid(); renderPanel(); }
    }, [el('span', { class: 'name', text: z.name }), z.advisory ? el('span', { class: 'flag', text: '▲ Advisory' }) : null]));
    document.getElementById('zone-grid').replaceChildren(...tiles);
  }

  function renderGrid() {
    tiles.forEach((t, i) => {
      const z = data.zones[i];
      const dim = (filter === 'adv' && !z.advisory) || (filter === 'clear' && z.advisory);
      t.classList.toggle('dim', dim);
      t.setAttribute('aria-pressed', String(z.id === selected));
    });
  }

  function renderPanel() {
    const z = data.zones.find(x => x.id === selected);
    const adv = data.advisory;
    const list = z.places.length
      ? z.places.map(id => el('li', {}, [el('a', { href: 'place?p=' + id, text: places[id] ? places[id].name : id })]))
      : [el('li', { text: 'Places for this zone are being added.' })];
    document.getElementById('zone-panel').replaceChildren(
      el('p', { class: 'kicker', text: 'Godina · Zone', style: { color: 'var(--c-brand)', margin: 0 } }),
      el('h2', { text: z.name }),
      el('p', {
        class: 'status ' + (z.advisory ? 'adv' : 'ok'),
        text: z.advisory
          ? '▲ On the do-not-travel list (' + formatDate(adv.issued) + ')'
          : 'Not on the do-not-travel list (' + formatDate(adv.issued) + '). Ask locally before you go.'
      }),
      el('div', {}, [el('p', { text: 'Places to visit', style: { margin: '0 0 8px', fontSize: '14px', color: 'var(--c-muted)' } }), el('ul', {}, list)]),
      el('p', { style: { margin: 0, fontSize: '14px', color: 'var(--c-text-soft)', lineHeight: 1.6 } }, [
        'Capital: ', z.capital || el('span', { class: 'todo', style: { color: 'var(--c-accent-text)' }, text: 'to be added' })
      ]),
      el('a', { href: 'directory', class: 'btn btn-red', style: { alignSelf: 'flex-start' }, text: 'Offices and numbers' }),
      el('p', { style: { margin: 0, fontSize: '12.5px', color: 'var(--c-muted)' } }, ['Status source: ', el('a', { href: adv.url, text: adv.source })])
    );
  }


  /* ---------- Real map ---------- */
  let map, groups = {};

  async function drawBoundaries() {
    try {
      const geo = await loadJSON('data/oromia-zones.geojson');
      const zones = geo.features.filter(f => !f.properties.outline);
      const outline = geo.features.find(f => f.properties.outline);
      L.geoJSON({ type: 'FeatureCollection', features: zones }, {
        style: { color: '#0F7A4F', weight: 1.2, fillColor: '#1C8F5F', fillOpacity: 0.08 },
        onEachFeature: (f, layer) => layer.bindTooltip(f.properties.name, { sticky: true })
      }).addTo(groups.outline);
      const ol = L.geoJSON(outline, { style: { color: '#084A2F', weight: 3, fill: false }, interactive: false }).addTo(groups.outline);
      map.fitBounds(ol.getBounds(), { padding: [12, 12] });
    } catch (e) {
      document.getElementById('map-note').prepend('Zone outlines could not load right now, so the map shows pins only. ');
    }
  }

  function icon(cls, label) { return L.divIcon({ className: '', html: '<div class="pin-wrap"><div class="pin pin-' + cls.split(' ').join(' pin-') + '" aria-hidden="true"></div></div>', iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -12] }); }
  function popup(title, lines) {
    const box = el('div', {}, [el('strong', { text: title })].concat(lines));
    return box;
  }

  function buildMap() {
    const box = document.getElementById('leaflet');
    if (!window.L && !buildMap.tried) {
      // The CDN copy didn't load: fall back to the copy kept on this site.
      buildMap.tried = true;
      const s = document.createElement('script'); s.type = 'module'; s.src = 'assets/vendor/leaflet/load.js';
      const fail = setTimeout(() => buildMap(), 15000);
      window.addEventListener('leaflet-ready', () => { clearTimeout(fail); buildMap(); }, { once: true });
      s.onerror = () => { clearTimeout(fail); buildMap(); };
      document.head.append(s);
      return;
    }
    if (map) return;
    if (!window.L) { box.replaceChildren(el('p', { class: 'count', text: 'The interactive map needs an internet connection. The zone list below works offline.' })); return; }
    box.replaceChildren();
    map = L.map(box, { scrollWheelZoom: false, zoomSnap: 0.5 }).setView([8.3, 38.6], 6);
    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>'); // plain text credit, without the decorative flag image
    // The drawn zone outlines are decoration for screen readers: the same zones are listed in text below the map.
    map.on('layeradd', () => box.querySelectorAll('.leaflet-overlay-pane svg').forEach(s => s.setAttribute('aria-hidden', 'true')));
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · Zones: <a href="https://www.geoboundaries.org">geoBoundaries</a>' }).addTo(map);
    groups = { outline: L.layerGroup().addTo(map), cities: L.layerGroup().addTo(map), places: L.layerGroup().addTo(map), zones: L.layerGroup() };

    cities.forEach(c => {
      if (c.lat == null) return;
      L.marker([c.lat, c.lon], { icon: icon(c.featured ? 'capital' : 'city'), title: c.name, alt: c.name, zIndexOffset: c.featured ? 1000 : 500 })
        .bindPopup(popup(c.name, [el('div', { text: c.role || '' }), el('a', { href: 'city?c=' + c.id, text: 'Open city guide →' })])).addTo(groups.cities);
    });
    Object.values(places).forEach(p => {
      if (p.lat == null) return;
      L.marker([p.lat, p.lon], { icon: icon('place'), title: p.name, alt: p.name })
        .bindPopup(popup(p.name, [el('div', { text: p.type || '' }), el('a', { href: 'place?p=' + p.id, text: 'See the place →' })])).addTo(groups.places);
    });
    data.zones.forEach(z => {
      if (z.lat == null) return;
      L.marker([z.lat, z.lon], { icon: icon('zone' + (z.advisory ? ' adv' : '')), title: z.name, alt: z.name })
        .bindPopup(popup(z.name, [
          el('div', { text: z.capital ? 'Capital: ' + z.capital : 'Capital: to be added' }),
          el('div', { class: z.advisory ? 'pop-adv' : '', text: z.advisory ? '▲ On the do-not-travel list' : 'Not on the do-not-travel list' })
        ]))
        .on('click', () => { selected = z.id; renderGrid(); renderPanel(); })
        .addTo(groups.zones);
    });
    renderLayers();
    drawBoundaries();
  }

  const LAYERS = [['cities', 'Cities', 'city'], ['places', 'Places to visit', 'place'], ['zones', 'Zone capitals and safety', 'zone'], ['outline', 'Zone outlines', '']];
  function renderLayers() {
    document.getElementById('layers').replaceChildren(...LAYERS.map(([id, label, cls]) => {
      const on = map.hasLayer(groups[id]);
      return el('button', { class: 'pill', 'aria-pressed': String(on), onclick: () => { on ? map.removeLayer(groups[id]) : map.addLayer(groups[id]); renderLayers(); } },
        [cls ? el('span', { class: 'pin pin-' + cls.split(' ').join(' pin-'), style: { display: 'inline-block', width: '14px', height: '14px', borderWidth: '2px', marginRight: '8px', verticalAlign: '-2px' } }) : null, label]);
    }));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const [z, p, c] = await Promise.all([loadJSON('data/zones.json'), loadJSON('data/places.json'), loadJSON('data/cities.json')]);
      cities = c.cities || [];
      data = z;
      p.places.forEach(pl => { places[pl.id] = pl; });
      const fromHash = location.hash.slice(1);
      if (data.zones.some(x => x.id === fromHash)) selected = fromHash;
      document.getElementById('map-intro').textContent =
        'Explore Oromia on a real map: cities, places and every zone. Tap a pin for details. Safety status comes from the ' + data.advisory.source +
        ' issued ' + formatDate(data.advisory.issued) + ' and is re-checked weekly.';
      renderFilters(); buildGrid(); renderGrid(); renderPanel();
      try { buildMap(); } catch (err) { document.getElementById('leaflet').replaceChildren(el('p', { class: 'count', text: 'The interactive map could not load.' })); }
    } catch (e) {
      document.getElementById('zone-grid').replaceChildren(el('p', { class: 'empty', text: 'The map could not load. ' + e.message }));
    }
  });
})();
