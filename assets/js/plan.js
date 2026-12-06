/* Trip planner: builds a day-by-day plan from data/circuits.json, plus the saved list. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON } = O;
  const INTERESTS = [['lakes', 'Lakes'], ['mountains', 'Mountains'], ['wildlife', 'Wildlife'], ['culture', 'Culture'], ['coffee', 'Coffee'],
    ['hiking', 'Hiking'], ['city', 'City life'], ['forest', 'Forests'], ['hot springs', 'Hot springs'], ['birds', 'Birds']];
  let circuits = [], places = {}, cities = {}, zones = {};
  const state = { days: 5, interests: new Set(['lakes', 'culture']), safe: true };

  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('d')) state.days = Math.max(1, Math.min(14, Number(h.get('d')) || 5));
    if (h.get('i')) state.interests = new Set(h.get('i').split(',').filter(Boolean));
    if (h.get('s')) state.safe = h.get('s') !== '0';
  }
  function writeHash() {
    const h = new URLSearchParams({ d: state.days, i: [...state.interests].join(','), s: state.safe ? '1' : '0' });
    history.replaceState(null, '', '#' + h.toString());
  }

  const flagged = c => c.zones.some(z => zones[z] && zones[z].advisory);

  function build() {
    const pool = circuits
      .filter(c => !(state.safe && flagged(c)))
      .map(c => ({ c, score: c.tags.filter(t => state.interests.has(t)).length }))
      .sort((a, b) => b.score - a.score || a.c.days.length - b.c.days.length);
    const plan = [];
    let left = state.days;
    // Always open with a day in Finfinnee if the trip is long enough.
    const cityCircuit = circuits.find(c => c.id === 'city');
    if (state.days >= 3) { plan.push({ ...cityCircuit.days[0], circuit: cityCircuit }); left--; }
    for (const { c, score } of pool) {
      if (left <= 0) break;
      if (c.id === 'city') continue;
      if (score === 0 && plan.length > 1) continue;
      if (c.days.length > left) continue;
      c.days.forEach(d => plan.push({ ...d, circuit: c }));
      left -= c.days.length;
    }
    // Fill what is left with Finfinnee days, then free days.
    const extra = cityCircuit.days.slice(state.days >= 3 ? 1 : 0);
    while (left > 0) {
      const d = extra.shift();
      plan.push(d ? { ...d, circuit: cityCircuit } : { title: 'Free day in Finfinnee', stops: [], city: 'finfinnee', circuit: { name: 'Your choice', zones: [] } });
      left--;
    }
    return plan;
  }

  function render() {
    document.getElementById('days-out').textContent = state.days;
    document.getElementById('days').value = state.days;
    document.getElementById('safe').checked = state.safe;
    document.getElementById('interests').replaceChildren(...INTERESTS.map(([id, label]) => el('button', {
      type: 'button', class: 'pill', 'aria-pressed': String(state.interests.has(id)),
      onclick: () => { state.interests.has(id) ? state.interests.delete(id) : state.interests.add(id); update(); }
    }, [label])));

    const plan = build();
    const hidden = state.safe ? circuits.filter(flagged).length : 0;
    document.getElementById('plan-title').textContent = state.days + (state.days === 1 ? ' day' : ' days') + ' in Oromia';
    document.getElementById('plan-note').textContent = hidden ? hidden + ' routes left out for safety' : '';
    const colors = ['#E9C46A', '#3E8A4B', '#6FA8DC', '#D7372A', '#C98BDB', '#F28C38'];
    const circuitColor = {};
    document.getElementById('days-list').replaceChildren(...plan.map((d, i) => {
      if (!(d.circuit.name in circuitColor)) circuitColor[d.circuit.name] = colors[Object.keys(circuitColor).length % colors.length];
      const stops = (d.stops || []).map(s => places[s]
        ? el('a', { href: 'place.html?p=' + s, text: places[s].name })
        : el('span', { text: s }));
      const city = cities[d.city];
      return el('article', { class: 'day', style: { animationDelay: (i * 50) + 'ms' } }, [
        el('div', { class: 'num' }, [el('span', { text: 'Day' }), el('b', { text: String(i + 1) })]),
        el('div', { class: 'body', style: '--c:' + circuitColor[d.circuit.name] }, [
          el('p', { class: 'note', style: { margin: '0 0 4px' }, text: d.circuit.name }),
          el('h3', { text: d.title }),
          stops.length ? el('p', {}, stops.flatMap((s, k) => k ? [' · ', s] : [s])) : null,
          city ? el('p', { class: 'note', style: { marginTop: '6px' } }, ['Base: ', el('a', { href: 'city.html?c=' + city.id, text: city.name })]) : null,
          !state.safe && flagged(d.circuit) ? el('span', { class: 'flag-warn', text: '▲ This route crosses a zone under advisory. Check before you go.' }) : null
        ])
      ]);
    }));
  }

  function renderSaved() {
    const list = O.getSaved();
    const box = document.getElementById('saved-list');
    if (!list.length) {
      box.replaceChildren(el('p', { class: 'note', text: 'Tap Save on any city or place and it will appear here, even offline.' }));
      return;
    }
    box.replaceChildren(...list.map(s => el('div', { class: 'saved-item' }, [
      el('a', { href: (s.type === 'city' ? 'city.html?c=' : 'place.html?p=') + s.id, text: s.name || s.id }),
      el('span', { class: 'note', text: s.type === 'city' ? 'City' : 'Place' }),
      el('button', { 'aria-label': 'Remove ' + (s.name || s.id), onclick: () => { O.toggleSaved(s.type, s.id, s.name); renderSaved(); } }, ['Remove'])
    ])));
  }

  function update() { writeHash(); render(); }

  document.addEventListener('DOMContentLoaded', async () => {
    readHash();
    try {
      const [ci, pl, cy, zn] = await Promise.all(['circuits', 'places', 'cities', 'zones'].map(f => loadJSON('data/' + f + '.json')));
      circuits = ci.circuits;
      pl.places.forEach(p => { places[p.id] = p; });
      cy.cities.forEach(c => { cities[c.id] = c; });
      zn.zones.forEach(z => { zones[z.id] = z; });
      render();
    } catch (e) {
      document.getElementById('days-list').replaceChildren(el('p', { class: 'empty', text: 'The planner could not load. ' + e.message }));
    }
    renderSaved();
    document.getElementById('days').addEventListener('input', e => { state.days = Number(e.target.value); update(); });
    document.getElementById('safe').addEventListener('change', e => { state.safe = e.target.checked; update(); });
    document.getElementById('print').addEventListener('click', () => window.print());
    document.getElementById('share').addEventListener('click', async () => {
      const note = document.getElementById('share-note');
      const data = { title: 'My Oromia trip', text: state.days + ' days in Oromia', url: location.href };
      try {
        if (navigator.share) { await navigator.share(data); return; }
        await navigator.clipboard.writeText(location.href);
        note.textContent = 'Link copied. Anyone who opens it sees this plan.';
      } catch (e) { note.textContent = 'Copy this page’s address to share the plan.'; }
    });
  });
})();
