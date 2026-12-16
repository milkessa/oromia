/* Directory page: search, filter by city and category, call and find each address. */
(function () {
  const { el, loadJSON, pick, onLang } = window.Oromia;
  let MAIN_CITIES = ['Finfinnee', 'Adama', 'Bishooftuu', 'Jimma'];
  let CITY_LABEL = {};
  const params = new URLSearchParams(location.search);
  let data, q = params.get('q') || '', city = params.get('city') || 'all', cat = params.get('cat') || 'all';

  const cityOk = e => city === 'all' || e.city === city || (city === 'other' && !MAIN_CITIES.includes(e.city));
  const qOk = e => {
    if (!q.trim()) return true;
    const hay = [e.name, e.city, e.address, pick(data.categories[e.cat])].join(' ').toLowerCase();
    return q.trim().toLowerCase().split(/\s+/).every(w => hay.includes(w));
  };
  const fmt = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  function renderCities() {
    const opts = [['all', 'All']].concat(MAIN_CITIES.map(c => [c, CITY_LABEL[c] || c]), [['other', 'Elsewhere']]);
    document.getElementById('cities').replaceChildren(...opts.map(([id, label]) => el('button', {
      class: 'pill', 'aria-pressed': String(city === id), onclick: () => { city = id; render(); }
    }, [label])));
  }

  function renderCats(base) {
    const btn = (id, label, n, color) => el('button', {
      class: 'cat', 'aria-pressed': String(cat === id), onclick: () => { cat = id; render(); }
    }, [el('span', {}, [el('span', { class: 'dot', style: { background: color } }), label]), el('small', { text: String(n) })]);
    document.getElementById('cats').replaceChildren(
      btn('all', 'Everything', base.length, '#14261D'),
      ...Object.entries(data.categories).map(([id, c]) => btn(id, pick(c), base.filter(e => e.cat === id).length, c.color))
    );
  }

  /* Each field has its own status (data: checks.phone, checks.address), the same four as on "How we check":
     Verified (an editor confirmed it, and says how), Source available, Sources disagree, Awaiting verification. */
  const tf = window.Oromia.tf;
  const BADGE = { verified: ['ok', 'Verified'], source: ['src', 'Source available'], conflict: ['conflict', 'Sources disagree'], awaiting: ['tbc', 'Awaiting verification'] };
  function fieldStatus(label, c) {
    if (!c) return null;
    const [cls, word] = BADGE[c.status] || BADGE.awaiting;
    const srcs = c.sources || (c.source ? [{ url: c.source }] : []);
    return el('li', {}, [
      el('span', { class: 'st-field', text: tf(label) }), ' ', el('span', { class: 'tbadge ' + cls, text: tf(word) }),
      c.status === 'verified' && c.how ? ' ' + c.how + (c.date ? ' (' + fmt(c.date) + ')' : '') : null,
      ...srcs.map((x, i) => el('span', {}, [' · ', el('a', { href: x.url, target: '_blank', rel: 'noopener', text: x.says ? (x.by || tf('source')) + ': ' + x.says : tf(srcs.length > 1 ? 'source {n}' : 'source', { n: i + 1 }) })]))
    ]);
  }
  function statusList(e) {
    const ch = e.checks || {};
    const items = [fieldStatus('Phone', e.phone ? ch.phone : null), fieldStatus('Address', e.address ? ch.address : null), fieldStatus('Where it works', ch.coverage)].filter(Boolean);
    if (!items.length) return null;
    return el('div', { class: 'status-box' }, [el('ul', { class: 'status-list' }, items), el('a', { class: 'st-how', href: 'trust', text: tf('how we check') })]);
  }

  function entryCard(e) {
    const c = data.categories[e.cat];
    const mapsUrl = 'https://www.openstreetmap.org/search?query=' + encodeURIComponent([e.name, e.address, e.city, 'Ethiopia'].filter(Boolean).join(', '));
    return el('article', { class: 'entry' }, [
      el('span', { class: 'tag', style: { background: c.color }, text: pick(c) }),
      el('div', { class: 'body' }, [
        el('h2', { text: e.name }),
        el('p', { class: 'where' }, e.cat === 'emergency' ? [tf('Where it works') + ': ' + (e.coverage === 'national' ? tf('All of Ethiopia') : e.coverage)] : [e.city + ' · ', e.address || el('span', { class: 'todo', text: 'Address to confirm' })]),
        e.cat !== 'emergency' && (!e.address || !e.phone) ? window.Oromia.tellUs({ type: 'address', item: e.name + ' (' + e.city + ')', missing: [!e.phone && 'phone number', !e.address && 'address'].filter(Boolean).join(', ') }, 'Know the ' + [!e.phone && 'number', !e.address && 'address'].filter(Boolean).join(' or ') + '? Tell us') : null,
        e.web ? el('p', { class: 'where' }, [el('a', { href: e.web, text: e.web.replace(/^https?:\/\//, '').replace(/\/$/, '') })]) : null,
        e.note ? el('p', { class: 'entry-note', text: e.note }) : null,
        statusList(e)
      ]),
      el('div', { class: 'actions' }, [
        e.phone
          ? el('a', { class: 'btn btn-red', href: 'tel:' + e.phone.replace(/\s/g, ''), text: 'Call ' + e.phone })
          : el('span', { class: 'to-confirm', text: 'Number to confirm' }),
        e.cat === 'emergency' ? null : el('a', { class: 'btn btn-line', href: mapsUrl, target: '_blank', rel: 'noopener', text: 'Directions' })
      ])
    ]);
  }

  function render() {
    const base = data.entries.filter(e => cityOk(e) && qOk(e));
    const list = base.filter(e => cat === 'all' || e.cat === cat);
    renderCities();
    renderCats(base);
    document.getElementById('count').textContent =
      list.length + (list.length === 1 ? ' place' : ' places') + (city === 'all' ? '' : city === 'other' ? ' in other towns' : ' in ' + (CITY_LABEL[city] || city));
    document.getElementById('entries').replaceChildren(...(list.length
      ? list.map(entryCard)
      : [el('p', { class: 'empty', text: 'Nothing matches yet. Try another city or category, or suggest a place.' })]));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const input = document.getElementById('dq');
    input.value = q;
    input.addEventListener('input', () => { q = input.value; render(); });
    try {
      const [d, ci, em] = await Promise.all([loadJSON('data/directory.json'), loadJSON('data/cities.json').catch(() => null), window.Oromia.emergency().catch(() => [])]);
      data = d;
      // Emergency services come from the shared list (data/emergency.json), shown first.
      data.entries = em.map(x => ({ cat: 'emergency', subtype: x.subtype, name: window.Oromia.emName(x), city: x.coverage === 'national' ? 'All of Ethiopia' : x.coverage, coverage: x.coverage, address: '', phone: x.phone, web: '', note: x.note, checks: x.checks })).concat(data.entries);
      if (ci) {
        MAIN_CITIES = ci.cities.map(c => c.dir);
        ci.cities.forEach(c => { CITY_LABEL[c.dir] = c.name; });
      }
      if (city !== 'all' && city !== 'other' && !MAIN_CITIES.includes(city)) city = 'all';
      if (cat !== 'all' && !data.categories[cat]) cat = 'all';
      render();
    } catch (e) {
      document.getElementById('count').textContent = 'The directory could not load. ' + e.message;
    }
  });
  onLang(() => { if (data) render(); });
})();
