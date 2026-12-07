/* One search across cities, places, zones, addresses, phrases and holidays. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON } = O;
  let index = [];

  const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  function highlight(text, words) {
    const frag = document.createDocumentFragment();
    if (!words.length) { frag.append(text); return frag; }
    const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
    text.split(re).forEach((part, i) => frag.append(i % 2 ? el('mark', { text: part }) : part));
    return frag;
  }

  function search(q) {
    const words = norm(q).split(/\s+/).filter(Boolean);
    const out = document.getElementById('s-results'), count = document.getElementById('s-count');
    if (!words.length) { out.replaceChildren(); count.textContent = index.length + ' things to search: cities, places, zones, addresses, phrases and holidays.'; return; }
    const hits = index.map(item => {
      const hay = norm(item.title + ' ' + item.sub + ' ' + (item.extra || ''));
      if (!words.every(w => hay.includes(w))) return null;
      const score = words.reduce((s, w) => s + (norm(item.title).includes(w) ? 3 : 1), 0) + item.weight;
      return { item, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 40);
    count.textContent = hits.length ? hits.length + (hits.length === 1 ? ' result' : ' results') : 'Nothing found. Try another spelling, or the English name.';
    const raw = q.trim().split(/\s+/).filter(Boolean);
    out.replaceChildren(...hits.map(({ item }, i) => el('a', { class: 'result', href: item.href, style: { animationDelay: Math.min(i, 10) * 30 + 'ms' } }, [
      el('span', { class: 'kind', text: item.kind }),
      el('span', {}, [el('strong', {}, [highlight(item.title, raw)]), el('span', {}, [highlight(item.sub, raw)])])
    ])));
    history.replaceState(null, '', '?q=' + encodeURIComponent(q));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const input = document.getElementById('sq');
    try {
      const [ci, pl, zn, dr, ph, ev] = await Promise.all(['cities', 'places', 'zones', 'directory', 'phrases', 'events'].map(f => loadJSON('data/' + f + '.json')));
      ci.cities.forEach(c => index.push({ kind: 'City', title: c.name, sub: c.alt + ' · ' + c.role, extra: c.summary, href: 'city.html?c=' + c.id, weight: c.featured ? 3 : 2 }));
      pl.places.forEach(p => index.push({ kind: 'Place', title: p.name, sub: p.type || '', extra: p.summary, href: 'place.html?p=' + p.id, weight: 2 }));
      zn.zones.forEach(z => index.push({ kind: 'Zone', title: z.name, sub: z.advisory ? 'Under travel advisory' : 'Zone of Oromia', href: 'map.html#' + z.id, weight: 1 }));
      dr.entries.forEach(e => index.push({ kind: 'Address', title: e.name, sub: e.city + (e.address ? ' · ' + e.address : ''), extra: dr.categories[e.cat].en, href: 'directory.html?q=' + encodeURIComponent(e.name), weight: 1 }));
      ph.groups.forEach(g => g.items.forEach(p => index.push({ kind: 'Phrase', title: p.om, sub: p.en + (p.am ? ' · ' + p.am : ''), href: 'words.html', weight: 0 })));
      ev.fixed.concat(ev.dated).forEach(e => index.push({ kind: 'Holiday', title: e.name, sub: (e.om || '') + (e.about ? ' · ' + e.about : ''), href: 'events.html', weight: 1 }));
      [['Ethiopian calendar converter', 'tools.html#convert'], ['Ethiopian time', 'tools.html#today'], ['Birr currency converter', 'tools.html#money'], ['Emergency numbers', 'tools.html#emergency'], ['Trip planner', 'plan.html'],
       ['Prayer times (salah, namaz)', 'tools.html#prayer'], ['Irreecha guide: dates, etiquette, getting there', 'irreecha.html'], ['Learn Qubee: the Oromo alphabet', 'qubee.html'], ['Coming home: diaspora guide, Yellow Card, home zone, investing', 'coming-home.html'], ['Oromo music: artists and where to listen', 'music.html'], ['Apps to download: telebirr, M-PESA, banks, RIDE, Feres, Yango, delivery, buses, Ethiopian Airlines', 'apps.html'], ['Tour operators, trips and prices; travel vlogs and films', 'tours.html'], ['Suggest a change or add a place', 'contribute.html'], ['About, privacy and credits', 'about.html'], ['Real map of Oromia with zones', 'map.html'],
       ['Gadaa life stages: find your grade', 'culture.html'], ['Oromo food: buna qalaa, anchote, marqaa', 'culture.html'], ['Oromo dress: wandabo, gurda, kallacha', 'culture.html'],
       ['Oromo Cultural Center', 'culture.html'], ['Mammaaksa: Oromo proverb', 'culture.html'], ['Getting around: flights, coaches, train, ride apps', 'travel.html'],
       ['Ride apps: RIDE 8294, Feres 6090, Yango 8610', 'travel.html'], ['Light rail and minibuses in Finfinnee', 'travel.html'],
       ['Checklist: visa, Yellow Card, SIM, money', 'ready.html'], ['E-visa', 'ready.html'], ['Ethiopian Origin ID (Yellow Card) for diaspora', 'ready.html']]
        .forEach(([t, h]) => index.push({ kind: 'Guide', title: t, sub: 'oromiyaa.et', href: h, weight: 1 }));
    } catch (e) {
      document.getElementById('s-count').textContent = 'Search could not load. ' + e.message;
    }
    const q = new URLSearchParams(location.search).get('q') || '';
    input.value = q;
    input.addEventListener('input', () => search(input.value));
    search(q);
    input.focus();
  });
})();
