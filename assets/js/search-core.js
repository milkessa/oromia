/* One search engine for the search box (palette.js) and the search page (search.js).
 *
 * Matching, best first, for every word of the query:
 *   exact   the word is the name, or a sourced alias from data/aliases.json
 *   prefix  a word of the name starts with it
 *   text    it appears in the name, then anywhere in the entry
 *   loose   same letters once doubled letters are made single (Latin) or Ge'ez letter variants are merged
 *           (ሐ/ኀ→ሀ, ሠ→ሰ, ዐ→አ, ፀ→ጸ). Only used when nothing above matched, never stored.
 *   typo    one or two letters off a word of the name, for words of five letters or more
 * A question like "hospitals in Jimma", "Hospitaalota Jimmaa" or "ጅማ ሆስፒታል" is read as a kind of address plus a town.
 * Results come back in groups (in that town, national lines, guides, everything else) and nothing is ever invented. */
(function () {
  const O = window.Oromia;

  /* ---------- Text ---------- */
  const base = s => (s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['’`ʼ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const GEEZ = [[0x1210, 0x1200], [0x1280, 0x1200], [0x1220, 0x1230], [0x12D0, 0x12A0], [0x1340, 0x1338]];
  const loose = s => Array.from(base(s), ch => {
    const c = ch.codePointAt(0);
    for (const [from, to] of GEEZ) if (c >= from && c < from + 8) return String.fromCodePoint(to + c - from);
    return ch;
  }).join('').replace(/([a-z])\1+/g, '$1');
  const words = s => base(s).split(' ').filter(Boolean);

  function near(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return false;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let low = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < low) low = cur[j];
      }
      if (low > max) return false;
      prev = cur;
    }
    return prev[b.length] <= max;
  }

  /* ---------- What a query can ask for ---------- */
  const STOP = new Set(['in', 'at', 'near', 'the', 'of', 'a', 'an', 'to', 'for', 'and', 'or', 'fi', 'keessa', 'kan', 'irra', 'bira', 'me', 'my', 'ውስጥ', 'በ', 'ያለ', 'ያሉ']);
  const CATS = {
    health: ['hospital', 'hospitals', 'clinic', 'clinics', 'health', 'doctor', 'hospitaala', 'hospitaalaa', 'hospitaalota', 'fayyaa', 'ሆስፒታል', 'ሆስፒታሎች', 'ክሊኒክ', 'ጤና'],
    hotel: ['hotel', 'hotels', 'lodge', 'lodges', 'hoteela', 'hoteelota', 'ሆቴል', 'ሆቴሎች'],
    bank: ['bank', 'banks', 'atm', 'baankii', 'baankota', 'ባንክ', 'ባንኮች'],
    edu: ['university', 'universities', 'college', 'yuunivarsiitii', 'yuunivarsiitiiwwan', 'ዩኒቨርሲቲ', 'ዩኒቨርሲቲዎች'],
    culture: ['museum', 'museums', 'godambaa', 'ሙዚየም', 'ሙዚየሞች'],
    travel: ['bus', 'buses', 'airport', 'train', 'station', 'transport', 'geejjiba', 'buufata', 'አውቶቡስ', 'አየር ማረፊያ', 'ባቡር'],
    gov: ['office', 'offices', 'embassy', 'immigration', 'passport', 'waajjira', 'waajjiraalee', 'ቢሮ', 'ቢሮዎች', 'ኢሚግሬሽን', 'ፓስፖርት'],
    emergency: ['emergency', 'police', 'ambulance', 'fire', 'sos', 'poolisii', 'ambulaansii', 'balaa', 'ፖሊስ', 'አምቡላንስ', 'ድንገተኛ']
  };
  const CAT_OF = new Map();
  Object.entries(CATS).forEach(([c, ws]) => ws.forEach(w => CAT_OF.set(base(w), c)));
  const HOLIDAY = new Set(['festival', 'festivals', 'holiday', 'holidays', 'ayyaana', 'ayyaanota', 'event', 'events', 'በዓል', 'በዓላት'].map(base));

  /* Guides: pages of the site, each with the needs it answers. */
  const GUIDES = [
    ['Emergency numbers', 'tools#emergency', 'police ambulance fire 991 907 939', ['emergency', 'health']],
    ['Directory', 'directory', 'hospital hotel office bank university', ['health', 'hotel', 'bank', 'edu', 'gov', 'travel', 'culture']],
    ['Cities', 'cities', 'Finfinnee Adama Jimma Bishooftuu'], ['Map of Oromia', 'map', 'zones places safety status'],
    ['Plan a trip', 'plan', 'day by day itinerary'], ['Getting around', 'travel', 'flights coaches train ride apps taxi minibus', ['travel']],
    ['Get ready checklist', 'ready', 'visa SIM money Yellow Card', ['gov']], ['Coming home: diaspora guide', 'coming-home', 'diaspora Yellow Card invest', ['gov']],
    ['Apps to download', 'apps', 'telebirr bank ride delivery', ['bank', 'travel']], ['Tours and vlogs', 'tours', 'tour operators videos films'],
    ['Festivals and holidays', 'events', 'calendar Timket Meskel Eid Irreecha'], ['Irreecha guide', 'irreecha', 'thanksgiving Hora Arsadi'],
    ['Culture and Gadaa', 'culture', 'Gadaa food dress proverb buna qalaa', ['culture']], ['Learn Qubee', 'qubee', 'alphabet reading letters'],
    ['Phrasebook, lessons and quiz', 'words', 'Afaan Oromoo words phrases lessons'], ['Music player', 'music', 'songs artists Oromo music'],
    ['Tools', 'tools', 'Ethiopian calendar time converter prayer times salah birr exchange', ['bank']], ['Prayer times', 'tools#prayer', 'salah namaz'],
    ['Birr currency converter', 'tools#money', 'exchange rate dollar', ['bank']], ['Contribute', 'contribute', 'suggest add fix translate record'],
    ['My Oromiyaa', 'my', 'saved places trip lessons progress'], ['How we check our information', 'trust', 'sources verified confirmed'],
    ['About and privacy', 'about', 'credits licences privacy']
  ];
  const KIND_WEIGHT = { city: 3, place: 2, guide: 1.5, holiday: 1, address: 1, zone: 0.5, app: 0.5, song: 0.3, phrase: 0.3 };

  let state = null, loading = null;

  async function load() {
    if (state) return state;
    if (loading) return loading;
    loading = (async () => {
      const get = u => O.loadJSON(u).catch(() => null);
      const files = ['cities', 'places', 'zones', 'directory', 'phrases', 'events', 'apps', 'songs', 'aliases'];
      const d = Object.fromEntries((await Promise.all(files.map(f => get('data/' + f + '.json')))).map((x, i) => [files[i], x]));
      if (!d.cities && !d.places && !d.directory) { loading = null; throw new Error('Search could not load. Check your connection and try again.'); }

      // Towns and their names (from cities.json, sourced aliases, and the directory's town names).
      const towns = [];
      const townFor = name => towns.find(t => t.keys.has(base(name)));
      const addTown = (key, label, names) => {
        let t = towns.find(x => x.key === key);
        if (!t) { t = { key, label, keys: new Set(), loose: new Set() }; towns.push(t); }
        names.filter(Boolean).forEach(n => { t.keys.add(base(n)); t.loose.add(loose(n)); });
        return t;
      };
      (d.cities ? d.cities.cities : []).forEach(c => addTown(c.id, c.name, [c.name, c.id].concat((c.alt || '').split(/[,/]/))));
      const alias = d.aliases || { towns: [], places: [] };
      alias.towns.forEach(a => { const c = d.cities && d.cities.cities.find(x => x.id === a.town); addTown(a.town, c ? c.name : a.names[0], a.names); });
      const townKey = name => {
        if (/all of ethiopia/i.test(name)) return 'all';
        const t = townFor(name) || addTown(base(name).replace(/ /g, '-'), name, [name]);
        return t.key;
      };

      const items = [];
      const add = (x, names) => { x.names = (names || []).map(base); x.nTitle = base(x.title); x.nAll = base([x.title, x.sub, x.extra].join(' ')); x.lAll = loose([x.title, x.sub, x.extra, (names || []).join(' ')].join(' ')); x.tokens = Array.from(new Set((x.nTitle + ' ' + x.names.join(' ')).split(' ').filter(Boolean))); items.push(x); };
      const placeAlias = id => (alias.places.find(a => a.place === id) || {}).names || [];
      (d.cities ? d.cities.cities : []).forEach(c => {
        const t = towns.find(x => x.key === c.id);
        add({ kind: 'city', title: c.name, sub: [c.alt, c.role].filter(Boolean).join(' · '), extra: c.summary, href: 'city?c=' + c.id, town: c.id }, t ? [...t.keys] : [c.alt]);
      });
      (d.places ? d.places.places : []).forEach(p => add({ kind: 'place', title: p.name, sub: p.type || '', extra: [p.summary, p.zone].join(' '), href: 'place?p=' + p.id }, placeAlias(p.id)));
      (d.zones ? d.zones.zones : []).forEach(z => add({ kind: 'zone', title: z.name + ' zone', sub: z.advisory ? 'Under travel advisory' : (z.capital ? 'Capital: ' + z.capital : 'Zone of Oromia'), href: 'map#' + z.id }));
      if (d.directory) d.directory.entries.forEach(e => {
        const c = d.directory.categories[e.cat] || {};
        const tk = townKey(e.city), t = towns.find(x => x.key === tk);
        add({ kind: 'address', title: e.name, sub: [e.city, e.address, e.phone].filter(Boolean).join(' · '), extra: [c.en, c.om, c.am].join(' '), cat: e.cat, town: tk, href: 'directory?q=' + encodeURIComponent(e.name) }, t ? [...t.keys] : []);
      });
      (d.phrases ? d.phrases.groups.flatMap(g => g.items) : []).forEach(p => add({ kind: 'phrase', title: p.om, sub: p.en + (p.am ? ' · ' + p.am : ''), href: 'words' }));
      (d.events ? (d.events.fixed || []).concat(d.events.dated || []) : []).forEach(e => add({ kind: 'holiday', title: e.name, sub: [e.om, e.about].filter(Boolean).join(' · '), href: 'events' }));
      (d.apps ? d.apps.apps : []).forEach(a => add({ kind: 'app', title: a.name, sub: a.by || '', extra: a.what, href: 'apps#app-' + a.id }));
      (d.songs ? d.songs.songs : []).forEach(s => add({ kind: 'song', title: s.title, sub: s.artist, href: 'music?play=' + s.id + '#player' }));
      GUIDES.forEach(([t, h, k, cats]) => add({ kind: 'guide', title: t, sub: 'oromiyaa.et', extra: k, href: h, cats: cats || [] }));

      state = { items, towns, partial: files.filter(f => !d[f]) };
      loading = null;
      return state;
    })();
    return loading;
  }

  /* Score one query word against an entry. */
  function wordScore(w, lw, x) {
    if (x.nTitle === w || x.names.includes(w)) return 6;
    if (x.nTitle.split(' ').some(t => t.startsWith(w)) || x.names.some(n => n.split(' ').some(t => t.startsWith(w)))) return 5;
    if (x.nTitle.includes(w)) return 4;
    if (x.nAll.includes(w) || x.names.some(n => n.includes(w))) return 3;
    if (lw.length >= 3 && x.lAll.includes(lw)) return 1.5;
    if (w.length >= 5 && x.tokens.some(t => t.length >= 4 && near(w, t, w.length >= 8 ? 2 : 1))) return 1;
    return 0;
  }

  /* Find a town named in the query: whole names first (so "Debre Zeyit" is one place), then a near spelling. */
  function findTown(qw, towns) {
    const q = ' ' + qw.join(' ') + ' ';
    let best = null;
    towns.forEach(t => t.keys.forEach(k => { if (k && q.includes(' ' + k + ' ') && (!best || k.length > best.k.length)) best = { t, k, how: 'exact' }; }));
    if (best) return { town: best.t, used: best.k.split(' ') };
    const lq = ' ' + qw.map(loose).join(' ') + ' ';
    towns.forEach(t => t.loose.forEach(k => { if (k && lq.includes(' ' + k + ' ') && (!best || k.length > best.k.length)) best = { t, k }; }));
    if (best) return { town: best.t, used: qw.filter(w => best.k.split(' ').includes(loose(w))) };
    for (const w of qw) {
      if (w.length < 5) continue;
      const t = towns.find(x => [...x.keys].some(k => !k.includes(' ') && near(w, k, 1)));
      if (t) return { town: t, used: [w], guessed: true };
    }
    return null;
  }

  function query(q, limit) {
    const s = state;
    const out = { q, groups: [], total: 0, town: null, cat: null, note: '' };
    const qw = words(q);
    if (!s || !qw.length) return out;
    const cat = qw.map(w => CAT_OF.get(w)).find(Boolean) || (CAT_OF.get(qw.join(' ')) || null);
    const wantHoliday = qw.some(w => HOLIDAY.has(w));
    const found = findTown(qw, s.towns);
    let rest = qw.filter(w => !STOP.has(w) && !CAT_OF.has(w) && !HOLIDAY.has(w));
    if (found && cat) rest = rest.filter(w => !found.used.includes(w));
    out.cat = cat; out.town = found ? found.town : null;
    const score = x => {
      let total = 0, fuzzy = false;
      for (const w of rest) { const v = wordScore(w, loose(w), x); if (!v) return 0; if (v <= 1) fuzzy = true; total += v; }
      return total + (fuzzy ? 0 : KIND_WEIGHT[x.kind] || 0);
    };

    if (cat) {
      // A kind of address, perhaps in a town. Only what is listed; nothing is made up.
      const ofCat = s.items.filter(x => x.kind === 'address' && x.cat === cat);
      // The category word itself ("police", "ፖሊስ") lifts entries named after it to the top.
      const catWords = qw.filter(w => CAT_OF.has(w)).map(w => w.replace(/s$/, ''));
      const bonus = x => catWords.some(w => x.nTitle.includes(w) || x.nAll.split(' ').includes(w)) ? 3 : 0;
      const pick = list => list.map(x => ({ x, v: (rest.length ? score(x) : 1) })).filter(h => h.v > 0).map(h => ({ x: h.x, v: h.v + bonus(h.x) })).sort((a, b) => b.v - a.v).map(h => h.x);
      const local = found ? pick(ofCat.filter(x => x.town === found.town.key)) : pick(ofCat.filter(x => x.town !== 'all'));
      const national = pick(ofCat.filter(x => x.town === 'all'));
      const guides = s.items.filter(x => x.kind === 'guide' && x.cats.includes(cat));
      const what = O.tf({ health: 'hospitals', hotel: 'hotels', bank: 'banks', edu: 'universities', culture: 'museums', travel: 'transport links', gov: 'offices', emergency: 'emergency services' }[cat]);
      if (found) {
        out.groups.push({ id: 'local', label: O.tf('In {town}', { town: found.town.label }), items: local });
        if (!local.length) out.note = O.tf('No {what} in {town} are listed yet.', { what, town: found.town.label });
      } else if (local.length) out.groups.push({ id: 'local', label: O.tf('Listed {what}', { what }), items: local });
      if (national.length) out.groups.push({ id: 'national', label: O.tf('National lines, work everywhere'), items: national });
      if (guides.length) out.groups.push({ id: 'guides', label: O.tf('Guides'), items: guides });
    } else {
      if (wantHoliday && !rest.length) {
        // "festivals", "ayyaanota", "በዓላት": every holiday we list, and the calendar.
        out.groups.push({ id: 'results', label: '', items: s.items.filter(x => x.kind === 'holiday') });
        out.groups.push({ id: 'guides', label: O.tf('Guides'), items: s.items.filter(x => x.kind === 'guide' && /^(events|irreecha)$/.test(x.href)) });
        out.total = out.groups.reduce((n, g) => n + g.items.length, 0);
        return out;
      }
      const use = rest.length ? rest : qw;
      const pool = s.items;
      const hits = pool.map(x => {
        let total = 0, fuzzy = false;
        for (const w of use) { const v = wordScore(w, loose(w), x); if (!v) return null; if (v <= 1) fuzzy = true; total += v; }
        return { x, v: total + (fuzzy ? 0 : KIND_WEIGHT[x.kind] || 0) + (wantHoliday && x.kind === 'holiday' ? 3 : 0), fuzzy };
      }).filter(Boolean).sort((a, b) => b.v - a.v);
      // Exact and alias matches hide typo-only matches, so "Bishooftuu" is not padded with lookalikes.
      const strong = hits.filter(h => !h.fuzzy);
      const shown = (strong.length ? strong : hits).slice(0, limit || 40);
      const guides = shown.filter(h => h.x.kind === 'guide').map(h => h.x);
      const main = shown.filter(h => h.x.kind !== 'guide').map(h => h.x);
      if (main.length) out.groups.push({ id: 'results', label: '', items: main });
      if (guides.length) out.groups.push({ id: 'guides', label: O.tf('Guides'), items: guides });
      if (!strong.length && hits.length) out.note = O.tf('No exact match. These are close spellings.');
    }
    out.total = out.groups.reduce((n, g) => n + g.items.length, 0);
    return out;
  }

  const KIND_LABEL = { city: 'City', place: 'Place', zone: 'Zone', address: 'Address', phrase: 'Phrase', holiday: 'Holiday', app: 'App', song: 'Song', guide: 'Guide' };
  const kindLabel = k => O.tf(KIND_LABEL[k] || '');
  window.OromiaSearch = { load, query, KIND_LABEL, kindLabel, base, loose };
})();
