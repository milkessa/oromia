/* One search engine for the search box (palette.js) and the search page (search.js).
 *
 * Ranking is strict. Every query word is matched against an entry at one of these tiers:
 *   6 exact    the word is the name, or a sourced alias from data/aliases.json
 *   5 prefix   a word of the name starts with it
 *   4 title    it appears inside the name
 *   3 text     it appears elsewhere in the entry
 *   2 loose    same letters once doubled letters are single (Latin) or Ge'ez letter variants merged (ሐ/ኀ→ሀ, ሠ→ሰ, ዐ→አ, ፀ→ጸ)
 *   1 typo     one or two letters off a word of the name (words of five letters or more)
 * Entries are ordered by their weakest word's tier, then by the total, and only then by kind (city before place
 * before address…). So a kind can never lift a weaker match above a stronger one.
 *
 * Questions: "hospitals in Jimma", "Hospitaalota Jimmaa", "ጅማ ሆስፒታል", "በጅማ ያሉ ሆስፒታሎች", "police station Adama",
 * "hospitals and banks in Jimma". Amharic prefixes (በ የ ከ ለ ወደ) and endings (-ኦች/-ዎች plural, -ኡ/-ው "the") are
 * understood. A town name that could mean two places is shown both ways and said so.
 * Emergency services come from data/emergency.json; customer-support lines are a separate kind.
 * If a data file fails to load, the result says so instead of pretending nothing exists. Nothing is ever invented. */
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
  const isGeez = w => /[ሀ-፿]/.test(w);

  /* Amharic word forms: the dictionary form of "በጅማ" (in Jimma) is ጅማ, of "ሆስፒታሎች" (hospitals) is ሆስፒታል,
     of "ሆስፒታሉ" (the hospital) is ሆስፒታል. Ge'ez syllables come in rows of 8 vowels; the 6th is the bare consonant. */
  const order = ch => (ch.codePointAt(0) - 0x1200) % 8;
  const toSixth = ch => String.fromCodePoint(ch.codePointAt(0) - order(ch) + 5);
  function amForms(w) {
    if (!isGeez(w)) return [];
    const out = new Set();
    const ends = x => {
      const chars = Array.from(x);
      if (chars.length >= 3 && chars[chars.length - 1] === 'ች') {
        const stem = chars.slice(0, -1);
        if (stem[stem.length - 1] === 'ዎ') out.add(stem.slice(0, -1).join(''));        // ዩኒቨርሲቲዎች → ዩኒቨርሲቲ
        else if (order(stem[stem.length - 1]) === 6) out.add(stem.slice(0, -1).join('') + toSixth(stem[stem.length - 1])); // ሆቴሎች → ሆቴል
      }
      const last = chars[chars.length - 1];
      if (chars.length >= 3 && (last === 'ው' || last === 'ዉ')) out.add(chars.slice(0, -1).join(''));
      if (chars.length >= 3 && order(last) === 1) out.add(chars.slice(0, -1).join('') + toSixth(last));     // ሆስፒታሉ → ሆስፒታል
    };
    ends(w);
    for (const p of ['በ', 'የ', 'ከ', 'ለ', 'ወደ', 'እንደ']) if (w.startsWith(p) && Array.from(w).length > Array.from(p).length + 1) { const rest = w.slice(p.length); out.add(rest); ends(rest); }
    out.delete(w);
    return [...out];
  }
  const forms = w => [w].concat(amForms(w));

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
  const STOP = new Set(['in', 'at', 'near', 'the', 'of', 'a', 'an', 'to', 'for', 'and', 'or', 'with', 'fi', 'keessa', 'kan', 'irra', 'bira', 'me', 'my', 'ykn', 'ውስጥ', 'ያለ', 'ያሉ', 'እና', 'ወይም', 'አጠገብ']);
  // Kinds of address. Multi-word names ("police station", "አየር ማረፊያ") are matched before single words.
  const CATS = {
    health: ['hospital', 'hospitals', 'clinic', 'clinics', 'health centre', 'health center', 'doctor', 'hospitaala', 'hospitaalaa', 'hospitaalota', 'buufata fayyaa', 'fayyaa', 'ሆስፒታል', 'ክሊኒክ', 'ጤና ጣቢያ'],
    hotel: ['hotel', 'hotels', 'lodge', 'lodges', 'guest house', 'hoteela', 'hoteelota', 'ሆቴል', 'ሎጅ'],
    bank: ['bank', 'banks', 'atm', 'baankii', 'baankota', 'ባንክ'],
    edu: ['university', 'universities', 'college', 'yuunivarsiitii', 'yuunivarsiitiiwwan', 'ዩኒቨርሲቲ'],
    culture: ['museum', 'museums', 'godambaa', 'ሙዚየም'],
    travel: ['bus station', 'bus', 'buses', 'airport', 'train station', 'railway station', 'train', 'station', 'transport', 'geejjiba', 'buufata xiyyaaraa', 'buufata', 'አውቶቡስ ተራ', 'አውቶቡስ', 'አየር ማረፊያ', 'ባቡር ጣቢያ', 'ባቡር'],
    gov: ['office', 'offices', 'embassy', 'immigration', 'passport', 'waajjira', 'waajjiraalee', 'ቢሮ', 'ኢሚግሬሽን', 'ፓስፖርት'],
    support: ['customer service', 'customer support', 'helpline', 'help line', 'sim card', 'sim', 'telecom', 'mobile money', 'tajaajila maamilaa', 'የደንበኞች አገልግሎት', 'ሲም'],
    emergency: ['emergency number', 'emergency', 'police station', 'police', 'ambulance', 'fire brigade', 'fire station', 'fire', 'sos', 'poolisii', 'ambulaansii', 'balaa tasaa', 'ibidda', 'ፖሊስ ጣቢያ', 'ፖሊስ', 'አምቡላንስ', 'እሳት አደጋ', 'እሳት', 'ድንገተኛ']
  };
  // Which emergency service a word asks for; 'any' means all of them.
  const SUBTYPE = { police: 'police', 'police station': 'police', poolisii: 'police', ፖሊስ: 'police', 'ፖሊስ ጣቢያ': 'police', ambulance: 'ambulance', ambulaansii: 'ambulance', አምቡላንስ: 'ambulance',
    fire: 'fire', 'fire brigade': 'fire', 'fire station': 'fire', ibidda: 'fire', 'እሳት': 'fire', 'እሳት አደጋ': 'fire' };
  const CAT_PHRASES = [];
  Object.entries(CATS).forEach(([c, ws]) => ws.forEach(w => CAT_PHRASES.push([base(w), c])));
  CAT_PHRASES.sort((a, b) => b[0].split(' ').length - a[0].split(' ').length || b[0].length - a[0].length);
  const HOLIDAY = new Set(['festival', 'festivals', 'holiday', 'holidays', 'ayyaana', 'ayyaanota', 'event', 'events', 'በዓል', 'በዓላት'].map(base));
  const WHAT = { health: 'hospitals', hotel: 'hotels', bank: 'banks', edu: 'universities', culture: 'museums', travel: 'transport links', gov: 'offices', support: 'customer support lines', emergency: 'emergency services' };
  const SUB_WHAT = { police: 'police lines', ambulance: 'ambulance lines', fire: 'fire lines' };

  /* Guides: pages of the site, each with the needs it answers. */
  const GUIDES = [
    ['Emergency numbers', 'tools#emergency', 'police ambulance fire', ['emergency', 'health']],
    ['Directory', 'directory', 'hospital hotel office bank university', ['health', 'hotel', 'bank', 'edu', 'gov', 'travel', 'culture', 'support']],
    ['Cities', 'cities', 'Finfinnee Adama Jimma Bishooftuu'], ['Map of Oromia', 'map', 'zones places safety status'],
    ['Plan a trip', 'plan', 'day by day itinerary'], ['Getting around', 'travel', 'flights coaches train ride apps taxi minibus', ['travel']],
    ['Get ready checklist', 'ready', 'visa SIM money Yellow Card', ['gov', 'support']], ['Coming home: diaspora guide', 'coming-home', 'diaspora Yellow Card invest', ['gov']],
    ['Apps to download', 'apps', 'telebirr bank ride delivery', ['bank', 'travel', 'support']], ['Tours and vlogs', 'tours', 'tour operators videos films'],
    ['Festivals and holidays', 'events', 'calendar Timket Meskel Eid Irreecha'], ['Irreecha guide', 'irreecha', 'thanksgiving Hora Arsadi'],
    ['Culture and Gadaa', 'culture', 'Gadaa food dress proverb buna qalaa', ['culture']], ['Learn Qubee', 'qubee', 'alphabet reading letters'],
    ['Phrasebook, lessons and quiz', 'words', 'Afaan Oromoo words phrases lessons'], ['Music player', 'music', 'songs artists Oromo music'],
    ['Tools', 'tools', 'Ethiopian calendar time converter prayer times salah birr exchange', ['bank']], ['Prayer times', 'tools#prayer', 'salah namaz'],
    ['Birr currency converter', 'tools#money', 'exchange rate dollar', ['bank']], ['Contribute', 'contribute', 'suggest add fix translate record'],
    ['My Oromiyaa', 'my', 'saved places trip lessons progress'], ['How we check our information', 'trust', 'sources verified confirmed'],
    ['About and privacy', 'about', 'credits licences privacy']
  ];
  const KIND_WEIGHT = { city: 9, place: 8, guide: 7, holiday: 6, address: 5, zone: 4, app: 3, song: 2, phrase: 1 };
  const FILE_LABEL = { cities: 'towns', places: 'places', zones: 'zones', directory: 'addresses', emergency: 'emergency numbers', phrases: 'phrases', events: 'holidays', apps: 'apps', songs: 'songs', aliases: 'other spellings' };

  let state = null, loading = null;

  async function load() {
    if (state) return state;
    if (loading) return loading;
    loading = (async () => {
      const get = u => O.loadJSON(u).catch(() => null);
      const files = ['cities', 'places', 'zones', 'directory', 'emergency', 'phrases', 'events', 'apps', 'songs', 'aliases'];
      const d = Object.fromEntries((await Promise.all(files.map(f => get('data/' + f + '.json')))).map((x, i) => [files[i], x]));
      const missing = files.filter(f => !d[f]);
      if (missing.length === files.length) { loading = null; throw new Error(O.tf('Search could not load. Check your connection and try again.')); }

      // Towns and their names (cities.json, sourced aliases, the directory's town names).
      const towns = [];
      const addTown = (key, label, names) => {
        let t = towns.find(x => x.key === key);
        if (!t) { t = { key, label, keys: new Set(), loose: new Set() }; towns.push(t); }
        names.filter(Boolean).forEach(n => { t.keys.add(base(n)); t.loose.add(loose(n)); });
        return t;
      };
      (d.cities ? d.cities.cities : []).forEach(c => { addTown(c.id, c.name, [c.name, c.id].concat((c.alt || '').split(/[,/]/))).city = true; });
      const alias = d.aliases || { towns: [], places: [] };
      alias.towns.forEach(a => { const c = d.cities && d.cities.cities.find(x => x.id === a.town); addTown(a.town, c ? c.name : a.names[0], a.names); });
      const townKey = name => {
        if (!name || /all of ethiopia|national/i.test(name)) return 'all';
        const n = base(name.replace(/\(.*\)/, ''));
        const t = towns.find(x => x.keys.has(n)) || addTown(n.replace(/ /g, '-'), name, [name]);
        return t.key;
      };
      const zoneNames = new Set((d.zones ? d.zones.zones : []).map(z => base(z.name)));

      const items = [];
      const add = (x, names) => {
        x.names = (names || []).map(base);
        x.nTitle = base(x.title);
        x.nAll = base([x.title, x.sub, x.extra].join(' '));
        x.lAll = loose([x.title, x.sub, x.extra, (names || []).join(' ')].join(' '));
        x.tokens = Array.from(new Set((x.nTitle + ' ' + x.names.join(' ')).split(' ').filter(Boolean)));
        items.push(x);
      };
      const placeAlias = id => (alias.places.find(a => a.place === id) || {}).names || [];
      (d.cities ? d.cities.cities : []).forEach(c => {
        const t = towns.find(x => x.key === c.id);
        add({ kind: 'city', title: c.name, sub: [c.alt, c.role].filter(Boolean).join(' · '), extra: c.summary, href: 'city?c=' + c.id, town: c.id }, t ? [...t.keys] : [c.alt]);
      });
      (d.places ? d.places.places : []).forEach(p => add({ kind: 'place', title: p.name, sub: p.type || '', extra: [p.summary, p.zone].join(' '), href: 'place?p=' + p.id }, placeAlias(p.id)));
      (d.zones ? d.zones.zones : []).forEach(z => add({ kind: 'zone', title: z.name + ' zone', sub: z.advisory ? 'Under travel advisory' : (z.capital ? 'Capital: ' + z.capital : 'Zone of Oromia'), href: 'map#' + z.id }, [z.name]));
      (d.emergency ? d.emergency.services : []).forEach(x => {
        const tk = x.coverage === 'national' ? 'all' : (!x.coverage || /not confirmed/i.test(x.coverage)) ? 'unknown' : townKey(x.coverage);
        add({ kind: 'address', cat: 'emergency', subtype: x.subtype, title: O.emName(x), sub: [x.phone, x.coverage === 'national' ? 'All of Ethiopia' : tk === 'unknown' ? 'Where it works is not confirmed' : x.coverage].join(' · '), extra: [x.name.en, x.name.om, x.name.am, x.phone].join(' '), town: tk, href: 'directory?cat=emergency' });
      });
      if (d.directory) d.directory.entries.forEach(e => {
        if (e.cat === 'emergency') return; // emergency services come only from emergency.json
        const c = d.directory.categories[e.cat] || {};
        const tk = townKey(e.city), t = towns.find(x => x.key === tk);
        add({ kind: 'address', title: e.name, sub: [e.city, e.address, e.phone].filter(Boolean).join(' · '), extra: [c.en, c.om, c.am].join(' '), cat: e.cat, town: tk, href: 'directory?q=' + encodeURIComponent(e.name) }, t ? [...t.keys] : []);
      });
      (d.phrases ? d.phrases.groups.flatMap(g => g.items) : []).forEach(p => add({ kind: 'phrase', title: p.om, sub: p.en + (p.am ? ' · ' + p.am : ''), href: 'words' }));
      (d.events ? (d.events.fixed || []).concat(d.events.dated || []) : []).forEach(e => add({ kind: 'holiday', title: e.name, sub: [e.om, e.about].filter(Boolean).join(' · '), href: 'events' }));
      (d.apps ? d.apps.apps : []).forEach(a => add({ kind: 'app', title: a.name, sub: a.by || '', extra: a.what, href: 'apps#app-' + a.id }));
      (d.songs ? d.songs.songs : []).forEach(s => add({ kind: 'song', title: s.title, sub: s.artist, href: 'music?play=' + s.id + '#player' }));
      GUIDES.forEach(([t, h, k, cats]) => add({ kind: 'guide', title: t, sub: 'oromiyaa.et', extra: k, href: h, cats: cats || [] }));

      state = { items, towns, zoneNames, missing };
      loading = null;
      return state;
    })();
    return loading;
  }

  /* ---------- Matching ---------- */
  function tierOf(w, x) {
    let best = 0;
    for (const f of forms(w)) {
      let t = 0;
      if (x.nTitle === f || x.names.includes(f)) t = 6;
      else if (x.nTitle.split(' ').some(p => p.startsWith(f)) || x.names.some(n => n.split(' ').some(p => p.startsWith(f)))) t = 5;
      else if (x.nTitle.includes(f)) t = 4;
      else if (x.nAll.includes(f) || x.names.some(n => n.includes(f))) t = 3;
      else if (loose(f).length >= 3 && x.lAll.includes(loose(f))) t = 2;
      else if (f.length >= 5 && x.tokens.some(p => p.length >= 4 && near(f, p, f.length >= 8 ? 2 : 1))) t = 1;
      if (t > best) best = t;
      if (best === 6) break;
    }
    return best;
  }
  // [weakest tier, total, kind] compared in that order: the kind only breaks ties.
  function rank(x, ws) {
    let min = 7, sum = 0;
    for (const w of ws) { const t = tierOf(w, x); if (!t) return null; if (t < min) min = t; sum += t; }
    return [min, sum, KIND_WEIGHT[x.kind] || 0];
  }
  const byRank = (a, b) => b.r[0] - a.r[0] || b.r[1] - a.r[1] || b.r[2] - a.r[2] || a.x.title.localeCompare(b.x.title);

  /* Kinds of address named in the query (several allowed), and the words they used. */
  function readCats(qw) {
    const cats = [], used = new Set(), subs = new Set();
    const text = ' ' + qw.join(' ') + ' ';
    for (const [phrase, c] of CAT_PHRASES) {
      if (!phrase.includes(' ')) continue;
      if (text.includes(' ' + phrase + ' ')) {
        if (!cats.includes(c)) cats.push(c);
        phrase.split(' ').forEach(p => used.add(p));
        if (SUBTYPE[phrase]) subs.add(SUBTYPE[phrase]);
      }
    }
    qw.forEach(w => {
      if (used.has(w)) return;
      for (const f of forms(w)) {
        const hit = CAT_PHRASES.find(([p]) => p === f);
        if (hit) { if (!cats.includes(hit[1])) cats.push(hit[1]); used.add(w); if (SUBTYPE[f]) subs.add(SUBTYPE[f]); break; }
      }
    });
    // A near spelling of a kind ("hospitl") counts too, and the result says which word it read.
    const guessed = [];
    if (!cats.length) qw.forEach(w => {
      if (w.length < 5 || STOP.has(w)) return;
      const hit = CAT_PHRASES.find(([p]) => !p.includes(' ') && p.length >= 5 && near(w, p, w.length >= 8 ? 2 : 1));
      if (hit) { cats.push(hit[1]); used.add(w); guessed.push([w, hit[0]]); if (SUBTYPE[hit[0]]) subs.add(SUBTYPE[hit[0]]); }
    });
    return { cats, used, subs: [...subs], guessed };
  }

  /* Towns named in the query. Returns the best match and any other town the same words could mean. */
  function readTowns(qw, s) {
    const text = ' ' + qw.join(' ') + ' ';
    const found = [];
    const formsText = ' ' + qw.map(w => forms(w).join(' ')).join(' ') + ' ';
    s.towns.forEach(t => t.keys.forEach(k => { if (k && (text.includes(' ' + k + ' ') || formsText.includes(' ' + k + ' '))) found.push({ t, k }); }));
    if (!found.length) {
      const lq = ' ' + qw.map(w => forms(w).map(loose).join(' ')).join(' ') + ' ';
      s.towns.forEach(t => t.loose.forEach(k => { if (k && lq.includes(' ' + k + ' ')) found.push({ t, k }); }));
    }
    if (!found.length) {
      for (const w of qw) {
        if (w.length < 5) continue;
        s.towns.forEach(t => { if ([...t.keys].some(k => !k.includes(' ') && near(w, k, 1))) found.push({ t, k: w, guessed: true }); });
        if (found.length) break;
      }
    }
    if (!found.length) return null;
    found.sort((a, b) => b.k.length - a.k.length);
    const best = found[0];
    const used = qw.filter(w => best.k.split(' ').includes(w) || forms(w).some(f => best.k.split(' ').includes(f) || loose(f) === best.k));
    // Other towns the same word could mean: another town with that name, or a town whose longer name starts with it
    // ("Bale" is a zone, and the town of Robe is also called Bale Robe).
    const also = [];
    s.towns.forEach(t => {
      if (t === best.t) return;
      if ([...t.keys].some(k => k === best.k || (k.includes(' ') && k.split(' ')[0] === best.k))) also.push(t);
    });
    const zone = s.zoneNames.has(best.k);
    return { town: best.t, used, also, zone, guessed: !!best.guessed };
  }

  function query(q, limit) {
    const s = state;
    const out = { q, groups: [], total: 0, town: null, cats: [], cat: null, note: '', incomplete: [] };
    const qw = words(q);
    if (!s || !qw.length) return out;
    const { cats, used: catWords, subs, guessed } = readCats(qw);
    const wantHoliday = qw.some(w => HOLIDAY.has(w));
    const where = readTowns(qw, s);
    let rest = qw.filter(w => !STOP.has(w) && !catWords.has(w) && !HOLIDAY.has(w));
    if (where && cats.length) rest = rest.filter(w => !where.used.includes(w));
    out.cats = cats; out.cat = cats[0] || null; out.town = where ? where.town : null;
    const need = cats.length ? (cats.includes('emergency') ? ['directory', 'emergency'] : ['directory']) : ['cities', 'places', 'directory', 'emergency'];
    out.incomplete = s.missing.filter(f => need.includes(f)).map(f => O.tf(FILE_LABEL[f]));
    const notes = [];

    if (guessed.length) notes.push(O.tf('Showing results for “{word}”.', { word: guessed.map(g => g[1]).join(', ') }));
    if (!cats.length && !wantHoliday && !rest.length && !where) {
      out.note = O.tf('Type a town, a place, or a kind of address, like “hospitals in Jimma”.');
      return out;
    }
    if (cats.length) {
      const towns = where ? [where.town].concat(where.also) : [];
      if (where && where.also.length) notes.push(O.tf('“{word}” could mean more than one place: {places}.', { word: where.used.join(' ') || where.town.label, places: towns.map(t => t.label).join(', ') }));
      if (where && where.zone && !where.town.city) notes.push(O.tf('{name} is also a zone: see it on the map.', { name: where.town.label }));
      const pick = list => list.map(x => ({ x, r: rest.length ? rank(x, rest) : [7, 0, 0] })).filter(h => h.r).sort(byRank).map(h => h.x);
      cats.forEach(cat => {
        let ofCat = s.items.filter(x => x.kind === 'address' && x.cat === cat);
        if (cat === 'emergency' && subs.length) ofCat = ofCat.filter(x => subs.includes(x.subtype));
        const what = O.tf(cat === 'emergency' && subs.length === 1 ? SUB_WHAT[subs[0]] : WHAT[cat]);
        const national = pick(ofCat.filter(x => x.town === 'all'));
        const unknown = pick(ofCat.filter(x => x.town === 'unknown'));
        if (towns.length) {
          towns.forEach(t => {
            const local = pick(ofCat.filter(x => x.town === t.key));
            out.groups.push({ id: 'local-' + cat + '-' + t.key, label: O.tf('{what} in {town}', { what, town: t.label }), items: local, cat });
            if (!local.length && !out.incomplete.length) notes.push(O.tf('No {what} in {town} are listed yet.', { what, town: t.label }));
          });
        } else {
          const local = pick(ofCat.filter(x => x.town !== 'all' && x.town !== 'unknown'));
          if (local.length) out.groups.push({ id: 'local-' + cat, label: O.tf('Listed {what}', { what }), items: local, cat });
        }
        if (national.length) out.groups.push({ id: 'national-' + cat, label: O.tf('National lines, work everywhere'), items: national, cat });
        if (unknown.length) out.groups.push({ id: 'unknown-' + cat, label: O.tf('Where it works is not confirmed'), items: unknown, cat });
        // An emergency service with no line here or nationally: show where one is listed, and the police line.
        if (cat === 'emergency' && towns.length && !national.length && !out.groups.some(g => g.cat === 'emergency' && g.id.startsWith('local') && g.items.length)) {
          const elsewhere = pick(ofCat.filter(x => x.town !== 'unknown' && !towns.some(t => t.key === x.town)));
          const police = s.items.filter(x => x.cat === 'emergency' && x.subtype === 'police' && x.town === 'all' && x.title);
          if (elsewhere.length) out.groups.push({ id: 'elsewhere', label: O.tf('Listed for other places'), items: elsewhere, cat });
          if (police.length && !subs.includes('police')) out.groups.push({ id: 'police', label: O.tf('Police, everywhere'), items: police.slice(0, 1), cat });
        }
      });
      const guides = s.items.filter(x => x.kind === 'guide' && x.cats.some(c => cats.includes(c)));
      if (guides.length) out.groups.push({ id: 'guides', label: O.tf('Guides'), items: guides });
    } else if (wantHoliday && !rest.length) {
      // "festivals", "ayyaanota", "በዓላት": every holiday we list, and the calendar.
      out.groups.push({ id: 'results', label: '', items: s.items.filter(x => x.kind === 'holiday') });
      out.groups.push({ id: 'guides', label: O.tf('Guides'), items: s.items.filter(x => x.kind === 'guide' && /^(events|irreecha)$/.test(x.href)) });
    } else {
      const use = rest.length ? rest : qw;
      const hits = s.items.map(x => ({ x, r: rank(x, use) })).filter(h => h.r).sort(byRank);
      // Typo-only matches appear only when nothing better exists, and are labelled.
      const strong = hits.filter(h => h.r[0] >= 2);
      const shown = (strong.length ? strong : hits).slice(0, limit || 40);
      const main = shown.filter(h => h.x.kind !== 'guide').map(h => h.x);
      const guides = shown.filter(h => h.x.kind === 'guide').map(h => h.x);
      if (main.length) out.groups.push({ id: 'results', label: '', items: main });
      if (guides.length) out.groups.push({ id: 'guides', label: O.tf('Guides'), items: guides });
      if (!strong.length && hits.length) notes.push(O.tf('No exact match. These are close spellings.'));
      if (where && where.also.length && !cats.length) notes.push(O.tf('“{word}” could mean more than one place: {places}.', { word: where.used.join(' ') || where.town.label, places: [where.town].concat(where.also).map(t => t.label).join(', ') }));
    }
    if (out.incomplete.length) notes.unshift(O.tf('Some data could not load ({what}), so results may be missing. Check your connection.', { what: out.incomplete.join(', ') }));
    out.note = notes.join(' ');
    out.total = out.groups.reduce((n, g) => n + g.items.length, 0);
    return out;
  }

  const KIND_LABEL = { city: 'City', place: 'Place', zone: 'Zone', address: 'Address', phrase: 'Phrase', holiday: 'Holiday', app: 'App', song: 'Song', guide: 'Guide' };
  const kindLabel = k => O.tf(KIND_LABEL[k] || '');
  window.OromiaSearch = { load, query, KIND_LABEL, kindLabel, base, loose, amForms, _state: () => state };
})();
