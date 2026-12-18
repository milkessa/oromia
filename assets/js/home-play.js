/* Home page, the interactive parts: the menu on the odaa tree, the mood picker ("Surprise me"),
 * the quick trip planner and the Gadaa wheel. Each part loads its data only when it comes near the screen.
 * The season wheel is seasons.js; Did-you-know is delight.js. Full versions live on their own pages. */
(function () {
  const O = window.Oromia;
  const { el } = O;
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs, kids) => { const n = document.createElementNS(NS, tag); Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v)); (kids || []).forEach(c => n.append(c)); return n; };
  const T = s => O.tf(s);

  /* ---------- The menu on the tree ---------- */
  const BRANCHES = [
    { id: 'map', en: 'Map', line: 'Every zone, town and place, with its travel status.', href: 'map', go: 'Open the map', x: 14, y: 14 },
    { id: 'cities', en: 'Cities', line: 'Finfinnee, Bishooftuu, Adaamaa, Jimmaa and more, with what to see in each.', href: 'cities', go: 'Open cities', x: 58, y: 6 },
    { id: 'plan', en: 'Plan a trip', line: 'Pick your days and interests; get a day-by-day plan.', href: 'plan', go: 'Open the planner', x: 33, y: 24 },
    { id: 'culture', en: 'Culture', line: 'Gadaa life stages, Irreecha, food, dress and music.', href: 'culture', go: 'Open culture', x: 70, y: 20 },
    { id: 'learn', en: 'Learn Afaan Oromoo', line: 'Short lessons, phrases, Qubee letters and a quiz.', href: 'words#lessons', go: 'Open the lessons', x: 8, y: 32 },
    { id: 'live', en: 'Directory', line: 'Hospitals, offices, banks and transport, city by city.', href: 'directory', go: 'Open the directory', x: 52, y: 36 },
    { id: 'events', en: 'Holidays', line: 'Irreecha, New Year, Meskel and every holiday, with a countdown.', href: 'events', go: 'Open holidays', x: 74, y: 44 }
  ];
  let branch = 'map';
  function drawBranches() {
    const box = $('branches'); if (!box) return;
    box.replaceChildren(...BRANCHES.map(b => el('button', {
      class: 'branch', type: 'button', 'aria-pressed': String(b.id === branch), style: '--x:' + b.x + '%;--y:' + b.y + '%',
      onclick: () => { branch = b.id; drawBranches(); }
    }, [T(b.en)])));
    const b = BRANCHES.find(x => x.id === branch);
    $('branch-title').textContent = T(b.en);
    $('branch-line').textContent = T(b.line);
    const go = $('branch-go'); go.href = b.href; go.setAttribute('aria-label', T(b.go));
  }

  /* ---------- Moods ---------- */
  const MOODS = [
    { id: 'wild', en: 'Wildlife', color: '#0F6B45', items: ['bale-mountains', 'awash', 'babile', 'abijata-shalla'] },
    { id: 'lakes', en: 'Lakes and craters', color: '#234E70', items: ['wanchi-dandi', 'langano', 'bishoftu-lakes', 'batu', 'dendi'] },
    { id: 'peaks', en: 'Mountains and hikes', color: '#5B3A6B', items: ['bale-mountains', 'arsi-mountains', 'zuqualaa', 'menagesha'] },
    { id: 'past', en: 'History and faith', color: '#6B3A1E', items: ['abba-jifar', 'dirree-sheek-huseen', 'nekemte-museum', 'borana-wells'] },
    { id: 'warm', en: 'Hot springs and caves', color: '#8F4518', items: ['sodere', 'ambo', 'sof-umar'] },
    { id: 'city', en: 'City life', color: '#164530', items: ['city:finfinnee', 'city:adama', 'city:bishoftu', 'city:jimma'] }
  ];
  let places = {}, cities = {}, mood = O.store.get('oromia.mood', 'lakes'), pick = 0;
  if (!MOODS.some(m => m.id === mood)) mood = 'lakes';
  function item(key) {
    if (key.startsWith('city:')) { const c = cities[key.slice(5)]; return c && { name: c.name, type: c.role || 'City', summary: c.summary || '', href: 'city?c=' + c.id, wiki: c.wiki }; }
    const p = places[key]; return p && { name: p.name, type: p.type || '', summary: p.summary || '', href: 'place?p=' + p.id, wiki: p.wiki, photo: p.photo };
  }
  function drawMoods(flash) {
    $('mood-tabs').replaceChildren(...MOODS.map(m => el('button', {
      class: 'mood-tab', type: 'button', style: '--c:' + m.color, 'aria-pressed': String(m.id === mood),
      onclick: () => { mood = m.id; pick = 0; O.store.set('oromia.mood', mood); drawMoods(); }
    }, [el('span', { class: 'mood-dot', 'aria-hidden': 'true' }), T(m.en)])));
    const m = MOODS.find(x => x.id === mood);
    const items = m.items.map(item).filter(Boolean);
    if (!items.length) return;
    const it = items[pick % items.length];
    const card = el('article', { class: 'mood-hero' + (flash ? ' flash' : ''), style: '--c:' + m.color }, [
      el('div', { class: 'mood-body' }, [
        // Place names and summaries are written in English in the data, so they are marked as English (right-to-left pages keep them readable).
        el('p', { class: 'mood-type', lang: 'en', text: it.type }),
        el('h3', { lang: 'en', text: it.name }),
        it.summary ? el('p', { class: 'mood-sum', lang: 'en', text: it.summary }) : el('p', { class: 'mood-sum', text: T('Photos, how to get there and the best season are on its page.') }),
        el('div', { class: 'mood-actions' }, [
          el('a', { class: 'btn btn-paper', href: it.href, text: T('Explore') }),
          items.length > 1 ? el('button', { class: 'btn btn-glass', type: 'button', onclick: () => { pick++; drawMoods(true); }, text: T('Next idea') + ' (' + ((pick % items.length) + 1) + '/' + items.length + ')' }) : null
        ].filter(Boolean))
      ])
    ]);
    if (it.wiki || it.photo) O.heroPhoto(card, it, 'rgba(16,20,17,.82)');
    $('mood-stage').replaceChildren(card);
  }
  function surprise() {
    const all = MOODS.flatMap(m => m.items.map((k, i) => [m.id, i, k])).filter(([, , k]) => item(k));
    const btn = $('surprise'); btn.disabled = true;
    const steps = O.reduceMotion ? 1 : 10; let n = 0;
    const roll = () => {
      const [mid, i] = all[Math.floor(Math.random() * all.length)];
      mood = mid; pick = i; drawMoods(n === steps - 1);
      if (++n < steps) setTimeout(roll, 60 + n * 20); else { btn.disabled = false; O.store.set('oromia.mood', mood); }
    };
    roll();
  }
  async function moods() {
    try {
      const [p, c] = await Promise.all([O.loadJSON('data/places.json'), O.loadJSON('data/cities.json')]);
      p.places.forEach(x => { places[x.id] = x; }); c.cities.forEach(x => { cities[x.id] = x; });
    } catch (e) { $('mood-stage').replaceChildren(el('p', { class: 'empty', text: T('Places could not load. Check your connection.') })); return; }
    drawMoods();
    $('surprise').addEventListener('click', surprise);
  }

  /* ---------- Quick trip planner (the full one is the Plan page) ---------- */
  const LENGTHS = [[1, 'One day'], [3, 'A weekend'], [7, 'A week'], [14, 'Two weeks']];
  const TAGS = new Set(['lakes', 'culture', 'mountains', 'wildlife', 'coffee', 'hiking', 'city']);
  function plan(days, circuits, adv) {
    const flagged = c => c.zones.some(z => adv[z]);
    const pool = circuits.filter(c => !flagged(c)).map(c => ({ c, score: c.tags.filter(t => TAGS.has(t)).length })).sort((a, b) => b.score - a.score || a.c.days.length - b.c.days.length);
    const city = circuits.find(c => c.id === 'city');
    const out = []; let left = days;
    if (days >= 3) { out.push({ ...city.days[0], circuit: city }); left--; }
    for (const { c } of pool) { if (left <= 0) break; if (c.id === 'city' || c.days.length > left) continue; c.days.forEach(d => out.push({ ...d, circuit: c })); left -= c.days.length; }
    const extra = city.days.slice(days >= 3 ? 1 : 0);
    while (left > 0) { const d = extra.shift(); out.push(d ? { ...d, circuit: city } : { title: 'Free day in Finfinnee', circuit: { id: 'free' } }); left--; }
    return out;
  }
  async function trip() {
    let circuits, adv = {}, names = {};
    try {
      const [c, z, ci] = await Promise.all([O.loadJSON('data/circuits.json'), O.loadJSON('data/zones.json'), O.loadJSON('data/cities.json')]);
      circuits = c.circuits; z.zones.forEach(x => { adv[x.id] = x.advisory; }); ci.cities.forEach(x => { names[x.id] = x.name; });
    } catch (e) { $('trip-plan').replaceChildren(el('a', { class: 'btn btn-red', href: 'plan', text: T('Open the planner') })); return; }
    let days = O.store.get('oromia.tripLen', 3);
    const paint = () => {
      O.store.set('oromia.tripLen', days);
      $('trip-tabs').replaceChildren(...LENGTHS.map(([d, label]) => el('button', { class: 'trip-tab', type: 'button', 'aria-pressed': String(d === days), onclick: () => { days = d; paint(); } }, [T(label)])));
      const p = plan(days, circuits, adv);
      const away = p.filter(d => d.circuit && d.circuit.id && !['city', 'free'].includes(d.circuit.id)).length;
      const legs = [];
      p.forEach(d => { const c = d.city || 'finfinnee', last = legs[legs.length - 1]; if (last && last.city === c) last.days++; else legs.push({ city: c, days: 1 }); });
      const high = [...new Set(p.filter(d => d.circuit && !['city', 'free'].includes(d.circuit.id) && !/^Drive|^Fly|^Return|^Back/i.test(d.title)).map(d => d.title))].slice(0, 3);
      const href = 'plan#' + new URLSearchParams({ d: days, i: [...TAGS].join(','), s: '1' }).toString();
      $('trip-plan').replaceChildren(el('div', { class: 'tp-card' }, [
        el('p', { class: 'tp-big' }, [el('strong', { text: String(days) }), ' ' + T(days === 1 ? 'day' : 'days')]),
        el('p', { class: 'tp-sub', text: O.tf('{a} in Finfinnee · {b} out in Oromia · avoids zones under travel advisories', { a: days - away, b: away }) }),
        el('ol', { class: 'tp-route', 'aria-label': T('Where you stay') }, legs.map(l => el('li', {}, [
          el('strong', { text: names[l.city] || l.city }), el('small', { text: O.tf(l.days === 1 ? '{n} day' : '{n} days', { n: l.days }) })
        ]))),
        high.length ? el('p', { class: 'tp-high' }, [T('Highlights') + ': ', el('span', { lang: 'en', text: high.join(' · ') })]) : null,
        el('a', { class: 'btn btn-red', href, text: T('See the day-by-day plan') })
      ].filter(Boolean)));
    };
    paint();
  }

  /* ---------- Gadaa wheel ---------- */
  let step = 0, timer = null;
  function buildWheel() {
    const box = $('wheel'), ring = svg('g', { class: 'ring' });
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 90) * Math.PI / 180, x = 160 + 108 * Math.cos(a), y = 160 + 108 * Math.sin(a);
      const t = svg('text', { x, y: y + 8, 'text-anchor': 'middle' }); t.textContent = String(i + 1);
      ring.append(svg('g', { class: 'cls', 'data-i': i }, [svg('circle', { cx: x, cy: y, r: 28 }), t]));
    }
    const c1 = svg('text', { x: 160, y: 158, 'text-anchor': 'middle', class: 'w-big' }); c1.textContent = '40';
    const c2 = svg('text', { x: 160, y: 182, 'text-anchor': 'middle', class: 'w-small' }); c2.textContent = T('year cycle');
    box.replaceChildren(svg('circle', { cx: 160, cy: 160, r: 150, class: 'w-track' }), ring, c1, c2, svg('path', { d: 'M160 6L170 24H150Z', class: 'w-pointer' }));
  }
  function drawWheel() {
    const lead = step % 5;
    $('wheel').querySelector('.ring').style.transform = `rotate(${-step * 72}deg)`;
    $('wheel').querySelectorAll('.cls').forEach(g => {
      const on = Number(g.dataset.i) === lead, t = g.querySelector('text');
      g.classList.toggle('on', on);
      g.querySelector('circle').setAttribute('r', on ? 36 : 26);
      t.setAttribute('transform', `rotate(${step * 72} ${t.getAttribute('x')} ${Number(t.getAttribute('y')) - 8})`);
    });
    const first = lead * 8 + 1;
    $('gadaa-status').textContent = O.tf('Years {a}–{b} of 40 · class {c} of 5 leads', { a: first, b: first + 7, c: lead + 1 });
    $('years-fill').style.width = ((lead + 1) * 20) + '%';
  }
  function autoplay() {
    const b = $('autoplay');
    if (timer) { clearInterval(timer); timer = null; b.textContent = T('Play the cycle'); b.setAttribute('aria-pressed', 'false'); return; }
    b.textContent = T('Pause'); b.setAttribute('aria-pressed', 'true');
    timer = setInterval(() => { step++; drawWheel(); }, 1800);
  }
  function gadaa() {
    buildWheel(); drawWheel();
    $('pass').addEventListener('click', () => { step++; drawWheel(); });
    $('autoplay').addEventListener('click', autoplay);
  }

  document.addEventListener('DOMContentLoaded', () => {
    drawBranches();
    O.whenNear($('moods'), moods, 250);
    O.whenNear($('trip'), trip, 250);
    O.whenNear($('gadaa'), gadaa, 250);
  });
  // Redraw text that the script writes when the visitor changes language.
  O.onLang(() => setTimeout(() => {
    drawBranches();
    if ($('mood-tabs').children.length) drawMoods();
    if ($('trip-tabs').children.length) trip();
    if ($('wheel').children.length) { buildWheel(); drawWheel(); }
  }, 60));
})();
