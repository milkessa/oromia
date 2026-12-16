/* One search across cities, places, zones, addresses, phrases and holidays.
   Understands Oromo and English spellings (Jimmaa / Jimma, Bishooftuu / Debre Zeyit),
   small typos, and questions like "hospitals in Jimma". Recent searches stay on this device. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON, store } = O;
  let index = [];
  const towns = [];   // { key, names: [normalised names] } from cities.json and the directory

  /* Lower case, no accents, no apostrophes, doubled letters made single:
     "Bishooftuu" and "Bishoftu" both become "bishoftu". */
  const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/['’`]/g, '').replace(/([a-z])\1+/g, '$1');

  const STOP = new Set(['in', 'at', 'near', 'the', 'of', 'a', 'an', 'to', 'for', 'and', 'fi', 'keessa', 'kan', 'irra', 'bira', 'me', 'my']);

  // Words that ask for a kind of address. Each maps to a directory category.
  const CATS = {
    health: ['hospital', 'hospitals', 'clinic', 'clinics', 'health', 'doctor', 'hospitaala', 'hospitaalota', 'fayyaa'],
    hotel: ['hotel', 'hotels', 'lodge', 'lodges', 'stay', 'hoteela', 'hoteelota'],
    bank: ['bank', 'banks', 'atm', 'money', 'baankii', 'baankota'],
    edu: ['university', 'universities', 'college', 'school', 'yuunivarsiitii', 'yuunivarsiitiiwwan'],
    culture: ['museum', 'museums', 'gallery', 'godambaa'],
    travel: ['bus', 'buses', 'airport', 'train', 'station', 'transport', 'flight', 'flights', 'geejjiba', 'buufata'],
    gov: ['office', 'offices', 'embassy', 'immigration', 'passport', 'waajjira', 'waajjiraalee'],
    emergency: ['emergency', 'police', 'ambulance', 'fire', 'help', 'sos', 'poolisii', 'balaa']
  };
  const CAT_OF = {};
  Object.entries(CATS).forEach(([c, ws]) => ws.forEach(w => { CAT_OF[norm(w)] = c; }));
  const HOLIDAY_WORDS = new Set(['festival', 'festivals', 'holiday', 'holidays', 'ayaana', 'ayyaana', 'event', 'events'].map(norm));

  // Edit distance, stopped early once it passes the limit.
  function close(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return false;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return false;
      prev = cur;
    }
    return prev[b.length] <= max;
  }

  // How well one query word matches an item: 3 in the title, 2 elsewhere, 1 for a near spelling, 0 none.
  function wordScore(w, item) {
    if (item.nTitle.includes(w)) return 3;
    if (item.nHay.includes(w)) return 2;
    if (w.length < 4) return 0;
    const max = w.length >= 7 ? 2 : 1;
    return item.tokens.some(t => t.length >= 3 && close(w, t, max)) ? 1 : 0;
  }

  function findTown(words) {
    for (const t of towns) {
      for (const n of t.names) {
        const parts = n.split(' ');
        if (parts.every(p => words.includes(p))) return { town: t, used: parts };
      }
    }
    // a near spelling of a one-word town name
    for (const w of words) {
      if (w.length < 4) continue;
      const t = towns.find(x => x.names.some(n => !n.includes(' ') && close(w, n, 1)));
      if (t) return { town: t, used: [w] };
    }
    return null;
  }

  function highlight(text, words) {
    const frag = document.createDocumentFragment();
    if (!words.length) { frag.append(text); return frag; }
    const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
    text.split(re).forEach((part, i) => frag.append(i % 2 ? el('mark', { text: part }) : part));
    return frag;
  }

  function row(item, raw, i) {
    return el('a', { class: 'result', href: item.href, style: { animationDelay: Math.min(i, 10) * 30 + 'ms' }, onclick: () => remember(lastQuery) }, [
      el('span', { class: 'kind', text: item.kind }),
      el('span', {}, [el('strong', {}, [highlight(item.title, raw)]), el('span', {}, [highlight(item.sub, raw)])])
    ]);
  }

  /* ---------- Recent searches (this device only) ---------- */
  let lastQuery = '';
  const recent = () => store.get('oromia.recent', []);
  function remember(q) {
    q = (q || '').trim();
    if (q.length < 2) return;
    store.set('oromia.recent', [q].concat(recent().filter(x => x.toLowerCase() !== q.toLowerCase())).slice(0, 8));
  }
  function showRecent(out, count, input) {
    const list = recent();
    count.textContent = index.length + ' things to search: cities, places, zones, addresses, phrases and holidays.';
    const tries = ['hospitals in Jimma', 'Debre Zeyit', 'Irreecha', 'thank you', 'bank in Adama'];
    out.replaceChildren(
      list.length ? el('div', { class: 'recent' }, [
        el('p', { class: 'recent-head' }, [el('strong', { text: 'Recent searches' }), ' ',
          el('button', { type: 'button', class: 'linkish', text: 'Clear', onclick: () => { store.set('oromia.recent', []); showRecent(out, count, input); } })]),
        el('div', { class: 'recent-chips' }, list.map(q => el('button', { type: 'button', class: 'pill', text: q, onclick: () => { input.value = q; search(q); } })))
      ]) : '',
      el('div', { class: 'recent' }, [
        el('p', { class: 'recent-head' }, [el('strong', { text: 'Try' })]),
        el('div', { class: 'recent-chips' }, tries.map(q => el('button', { type: 'button', class: 'pill', text: q, onclick: () => { input.value = q; search(q); } })))
      ])
    );
  }

  function search(q) {
    lastQuery = q;
    const out = document.getElementById('s-results'), count = document.getElementById('s-count');
    const input = document.getElementById('sq');
    let words = norm(q).split(/[\s,]+/).filter(Boolean);
    if (!words.length) { showRecent(out, count, input); history.replaceState(null, '', location.pathname); return; }

    // Read the question: a kind of address, a town, holidays.
    const cat = words.map(w => CAT_OF[w]).find(Boolean);
    const wantHoliday = words.some(w => HOLIDAY_WORDS.has(w));
    const found = cat ? findTown(words) : null;
    let rest = words.filter(w => !STOP.has(w) && !CAT_OF[w] && !HOLIDAY_WORDS.has(w));
    if (found) rest = rest.filter(w => !found.used.includes(w));

    let hits;
    if (cat) {
      // "hospitals in Jimma": addresses of that kind, in that town if one was named, plus national emergency lines.
      hits = index.filter(it => it.kind === 'Address' && it.cat === cat && (!found || found.town.key === it.townKey || it.townKey === 'all'))
        .map(item => ({ item, score: rest.reduce((s, w) => s + wordScore(w, item), 0) + (item.townKey === 'all' ? -1 : 0) + (cat === 'emergency' && item.cat === 'emergency' ? 2 : 0) }))
        .filter(h => !rest.length || h.score > 0 || found);
      // Guides that answer the same need (emergency numbers, travel), after the addresses.
      index.filter(it => it.kind === 'Guide' && it.cats && it.cats.includes(cat)).forEach(item => hits.push({ item, score: -5 }));
    } else {
      const pool = wantHoliday && !rest.length ? index.filter(it => it.kind === 'Holiday') : index;
      const use = rest.length ? rest : words;
      hits = pool.map(item => {
        const scores = use.map(w => wordScore(w, item));
        if (scores.some(s => s === 0)) return null;
        const fuzzy = scores.some(s => s === 1);
        return { item, fuzzy, score: scores.reduce((a, b) => a + b, 0) + (fuzzy ? 0 : item.weight) + (wantHoliday && item.kind === 'Holiday' ? 3 : 0) };
      }).filter(Boolean);
    }
    hits.sort((a, b) => b.score - a.score);
    hits = hits.slice(0, 40);

    const fuzzyOnly = !cat && hits.length && hits.every(h => h.fuzzy);
    let msg;
    const addrs = hits.filter(h => h.item.kind === 'Address').length;
    if (cat && found && !addrs) msg = 'Nothing of that kind listed for ' + found.town.label + ' yet. These guides may help, or add one through Contribute.';
    else if (!hits.length) msg = cat && found ? 'Nothing of that kind listed for ' + found.town.label + ' yet. Know one? Add it through Contribute.' : 'Nothing found. Try another spelling, or the English name.';
    else if (cat && found) msg = hits.length + (hits.length === 1 ? ' result' : ' results') + ' in ' + found.town.label + (hits.some(h => h.item.townKey === 'all') ? ', with the national lines' : '');
    else msg = hits.length + (hits.length === 1 ? ' result' : ' results') + (fuzzyOnly ? ' with a similar spelling' : '');
    count.textContent = msg;

    const raw = q.trim().split(/\s+/).filter(w => w.length > 1 && !STOP.has(w.toLowerCase()));
    out.replaceChildren(...hits.map((h, i) => row(h.item, raw, i)));
    if (cat && !addrs) out.append(el('a', { class: 'btn btn-line', href: 'contribute?type=address&page=search#suggest', text: 'Suggest an address' }));
    history.replaceState(null, '', '?q=' + encodeURIComponent(q));
  }

  const prep = item => {
    item.nTitle = norm(item.title);
    item.nHay = norm(item.title + ' ' + item.sub + ' ' + (item.extra || ''));
    item.tokens = item.nHay.split(/[^a-z0-9]+/).filter(Boolean);
    return item;
  };

  function addTown(key, label, names) {
    const t = towns.find(x => x.key === key);
    const ns = names.filter(Boolean).map(n => norm(n).trim()).filter(Boolean);
    if (t) ns.forEach(n => { if (!t.names.includes(n)) t.names.push(n); });
    else towns.push({ key, label, names: [...new Set(ns)] });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const input = document.getElementById('sq');
    try {
      const [ci, pl, zn, dr, ph, ev] = await Promise.all(['cities', 'places', 'zones', 'directory', 'phrases', 'events'].map(f => loadJSON('data/' + f + '.json')));
      ci.cities.forEach(c => {
        addTown(c.id, c.name, [c.name, c.id].concat((c.alt || '').split(/[,/]/)));
        index.push({ kind: 'City', title: c.name, sub: c.alt + ' · ' + c.role, extra: c.summary, href: 'city?c=' + c.id, weight: c.featured ? 3 : 2 });
      });
      // Directory towns not in cities.json; "Bale" means Robe; a few common older spellings.
      const EXTRA = { adama: ['Nazareth', 'Nazret'], bishoftu: ['Debre Zeit', 'Debre Zeyit', 'Bishoftu'], shashamane: ['Shashemene', 'Shashamene'], nekemte: ['Naqamte', 'Nekemt'], robe: ['Bale'], jimma: ['Jima'] };
      Object.entries(EXTRA).forEach(([k, ns]) => { const c = towns.find(x => x.key === k); if (c) addTown(k, c.label, ns); });
      const townOf = name => {
        if (/all of ethiopia/i.test(name)) return 'all';
        const n = norm(name);
        const t = towns.find(x => x.names.includes(n));
        if (t) return t.key;
        addTown(n.replace(/\s+/g, '-'), name, [name]);
        return n.replace(/\s+/g, '-');
      };
      pl.places.forEach(p => index.push({ kind: 'Place', title: p.name, sub: p.type || '', extra: (p.summary || '') + ' ' + (p.zone || ''), href: 'place?p=' + p.id, weight: 2 }));
      zn.zones.forEach(z => index.push({ kind: 'Zone', title: z.name, sub: z.advisory ? 'Under travel advisory' : 'Zone of Oromia', href: 'map#' + z.id, weight: 1 }));
      dr.entries.forEach(e => {
        const c = dr.categories[e.cat] || {};
        index.push({ kind: 'Address', title: e.name, sub: e.city + (e.address ? ' · ' + e.address : '') + (e.phone ? ' · ' + e.phone : ''), extra: [c.en, c.om].join(' '), cat: e.cat, townKey: townOf(e.city), href: 'directory?q=' + encodeURIComponent(e.name), weight: 1 });
      });
      ph.groups.forEach(g => g.items.forEach(p => index.push({ kind: 'Phrase', title: p.om, sub: p.en + (p.am ? ' · ' + p.am : ''), href: 'words', weight: 0 })));
      ev.fixed.concat(ev.dated).forEach(e => index.push({ kind: 'Holiday', title: e.name, sub: (e.om || '') + (e.about ? ' · ' + e.about : ''), href: 'events', weight: 1 }));
      [['Ethiopian calendar converter', 'tools#convert'], ['Ethiopian time', 'tools#today'], ['Birr currency converter', 'tools#money', ['bank']], ['Emergency numbers', 'tools#emergency', ['emergency', 'health']], ['Trip planner', 'plan'],
       ['Prayer times (salah, namaz)', 'tools#prayer'], ['Irreecha guide: dates, etiquette, getting there', 'irreecha'], ['Learn Qubee: the Oromo alphabet', 'qubee'], ['Coming home: diaspora guide, Yellow Card, home zone, investing', 'coming-home', ['gov']], ['Oromo music: artists and where to listen', 'music'], ['Apps to download: telebirr, M-PESA, banks, RIDE, Feres, Yango, delivery, buses, Ethiopian Airlines', 'apps', ['bank', 'travel']], ['Tour operators, trips and prices; travel vlogs and films', 'tours'], ['Suggest a change or add a place', 'contribute'], ['About, privacy and credits', 'about'], ['Real map of Oromia with zones', 'map'],
       ['Gadaa life stages: find your grade', 'culture'], ['Oromo food: buna qalaa, anchote, marqaa', 'culture'], ['Oromo dress: wandabo, gurda, kallacha', 'culture'],
       ['Oromo Cultural Center', 'culture', ['culture']], ['Mammaaksa: Oromo proverb', 'culture'], ['Getting around: flights, coaches, train, ride apps', 'travel', ['travel']],
       ['Ride apps: RIDE 8294, Feres 6090, Yango 8610', 'travel', ['travel']], ['Light rail and minibuses in Finfinnee', 'travel', ['travel']],
       ['Checklist: visa, Yellow Card, SIM, money', 'ready', ['gov']], ['E-visa', 'ready', ['gov']], ['Ethiopian Origin ID (Yellow Card) for diaspora', 'ready', ['gov']],
       ['My Oromiyaa: your saved places and progress', 'my'], ['How we check our information', 'trust'], ['Lessons: learn Afaan Oromoo step by step', 'words#lessons']]
        .forEach(([t, h, cats]) => index.push({ kind: 'Guide', title: t, sub: 'oromiyaa.et', href: h, cats, weight: 1 }));
      index.forEach(prep);
    } catch (e) {
      document.getElementById('s-count').textContent = 'Search could not load. ' + e.message;
    }
    const q = new URLSearchParams(location.search).get('q') || '';
    input.value = q;
    input.addEventListener('input', () => search(input.value));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') remember(input.value); });
    input.addEventListener('change', () => remember(input.value));
    search(q);
    input.focus();
  });
})();
