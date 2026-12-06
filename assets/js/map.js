/* Map page: schematic grid of Oromia's zones, coloured by travel advisory, with a details panel. */
(function () {
  const { el, loadJSON } = window.Oromia;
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
      ? z.places.map(id => el('li', {}, [el('a', { href: 'place.html?p=' + id, text: places[id] ? places[id].name : id })]))
      : [el('li', { text: 'Places for this zone are being added.' })];
    document.getElementById('zone-panel').replaceChildren(
      el('p', { class: 'kicker', text: 'Godina · Zone', style: { color: '#B91F16', margin: 0 } }),
      el('h2', { text: z.name }),
      el('p', {
        class: 'status ' + (z.advisory ? 'adv' : 'ok'),
        text: z.advisory
          ? '▲ On the do-not-travel list (' + formatDate(adv.issued) + ')'
          : 'Not on the do-not-travel list (' + formatDate(adv.issued) + '). Ask locally before you go.'
      }),
      el('div', {}, [el('p', { text: 'Places to visit', style: { margin: '0 0 8px', fontSize: '14px', color: '#6B6A60' } }), el('ul', {}, list)]),
      el('p', { style: { margin: 0, fontSize: '14px', color: '#4A4036', lineHeight: 1.6 } }, [
        'Capital: ', z.capital || el('span', { class: 'todo', style: { color: '#8A5A2B' }, text: 'to be added' })
      ]),
      el('a', { href: 'directory.html', class: 'btn btn-red', style: { alignSelf: 'flex-start' }, text: 'Offices and numbers' }),
      el('p', { style: { margin: 0, fontSize: '12.5px', color: '#6B6A60' } }, ['Status source: ', el('a', { href: adv.url, text: adv.source })])
    );
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const [z, p] = await Promise.all([loadJSON('data/zones.json'), loadJSON('data/places.json')]);
      data = z;
      p.places.forEach(pl => { places[pl.id] = pl; });
      const fromHash = location.hash.slice(1);
      if (data.zones.some(x => x.id === fromHash)) selected = fromHash;
      document.getElementById('map-intro').textContent =
        'Tap a zone to see its places and its safety status. Status comes from the ' + data.advisory.source +
        ' issued ' + formatDate(data.advisory.issued) + ' and is re-checked weekly.';
      renderFilters(); buildGrid(); renderGrid(); renderPanel();
    } catch (e) {
      document.getElementById('zone-grid').replaceChildren(el('p', { class: 'empty', text: 'The map could not load. ' + e.message }));
    }
  });
})();
