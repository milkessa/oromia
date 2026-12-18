/* Home page: greeting by time of day, the odaa tree, search, emergency numbers (shared list),
 * a strip of cities, the next holiday, a phrase and the proverb of the day, and a My Oromiyaa summary.
 * The menu on the tree, moods, the quick trip planner and the Gadaa wheel are home-play.js; seasons are seasons.js. */
(function () {
  const O = window.Oromia;
  const { el, onLang, store } = O;
  const $ = id => document.getElementById(id);

  /* ---------- Greeting by time of day ---------- */
  const GREET = {
    ganama: { hello: 'Akkam bultan?', gloss: { en: 'Good morning: literally, how did you spend the night?', om: 'Ganama gaarii.', am: 'እንደምን አደራችሁ?' } },
    guyyaa: { hello: 'Akkam ooltan?', gloss: { en: 'Good afternoon: how has your day been?', om: 'Guyyaa gaarii.', am: 'እንደምን ዋላችሁ?' } },
    galgala: { hello: 'Galgala gaarii.', gloss: { en: 'Good evening.', om: 'Galgala gaarii.', am: 'እንደምን አመሻችሁ?' } }
  };
  const SUB = {
    om: 'Oromiyaa guutuu bakka tokkotti: eessa deemtu, akkamitti geessu, hiikni isaa maal akka ta’e, eenyuuf bilbiltu.',
    en: 'All of Oromia in one place: where to go, how to get there, what it means, and who to call.',
    am: 'መላው ኦሮሚያ በአንድ ቦታ፦ የት እንደሚሄዱ፣ እንዴት እንደሚደርሱ፣ ትርጉሙ እና ማንን እንደሚደውሉ።'
  };
  const hour = new Date().getHours();
  const time = hour < 12 ? 'ganama' : hour < 18 ? 'guyyaa' : 'galgala';
  function greet() {
    const g = GREET[time], lang = O.lang;
    $('greeting').textContent = g.hello;
    $('gloss').textContent = g.gloss[lang] || g.gloss.en;
    if (SUB[lang]) $('hero-sub').textContent = SUB[lang];
    $('hero').dataset.time = time;
  }

  /* ---------- The odaa tree: its own file, so the page itself stays small and the art is cached ---------- */
  function tree() {
    const slot = $('tree-slot'); if (!slot) return;
    fetch('assets/img/odaa-tree.svg').then(r => r.ok ? r.text() : Promise.reject()).then(svg => {
      slot.innerHTML = svg; // our own file
      const s = slot.querySelector('svg'); if (s) { s.setAttribute('aria-hidden', 'true'); s.removeAttribute('role'); s.removeAttribute('aria-label'); }
      // The canopy's gentle sway redraws a filtered shape every frame: pause it whenever the tree is off screen.
      const odaa = slot.closest('.odaa');
      if (odaa && 'IntersectionObserver' in window) new IntersectionObserver(es => odaa.classList.toggle('paused', !es[0].isIntersecting)).observe(odaa);
    }).catch(() => slot.classList.add('no-tree'));
  }

  /* ---------- Cities strip ---------- */
  async function cities() {
    const host = $('home-cities'); if (!host) return;
    try {
      const { cities } = await O.loadJSON('data/cities.json');
      host.replaceChildren(...cities.map(c => el('li', {}, [el('a', { class: 'city-chip', href: 'city?c=' + c.id }, [
        el('span', { class: 'swatch', style: { background: c.color }, 'aria-hidden': 'true' }),
        el('strong', { text: c.name }), el('span', { text: c.km ? c.km + ' km' : (c.alt || '') })
      ])])));
    } catch (e) { host.replaceChildren(el('li', { class: 'note', text: e.message })); }
  }

  /* ---------- Next holiday (dates by the calendar in Ethiopia) ---------- */
  async function nextHoliday() {
    const data = await O.loadJSON('data/events.json');
    const et = O.ethiopian.now(), now = new Date(et.y, et.m - 1, et.d), start = new Date(now);
    const nyDay = y => ((y + 1) % 4 === 0 ? 12 : 11);
    const list = [];
    [now.getFullYear(), now.getFullYear() + 1].forEach(y => data.fixed.forEach(e => {
      let d;
      if (e.id === 'timket') { const [gy, gm, gd] = O.ethiopian.toGregorian(y - 8, 5, 11); d = new Date(gy, gm - 1, gd); }
      else d = new Date(y, e.month - 1, e.id === 'newyear' ? nyDay(y) : e.id === 'meskel' ? nyDay(y) + 16 : e.day);
      if (d >= start) list.push({ name: e.name, date: d });
    }));
    data.dated.filter(e => e.date).forEach(e => { const d = new Date(e.date + 'T00:00:00'); if (d >= start) list.push({ name: e.name, date: d }); });
    list.sort((a, b) => a.date - b.date);
    return list[0] ? { name: list[0].name, days: Math.ceil((list[0].date - start) / 864e5) } : null;
  }
  O.nextHoliday = nextHoliday;
  function holiday() {
    nextHoliday().then(n => {
      const p = $('next-holiday'); if (!n || !p) return;
      p.replaceChildren(el('a', { href: 'events' }, [n.days === 0 ? O.tf('{name} is today', { name: O.tf(n.name) }) : O.tf(n.days === 1 ? 'Next holiday: {name}, tomorrow' : 'Next holiday: {name}, in {n} days', { name: O.tf(n.name), n: n.days })]));
      p.hidden = false;
    }).catch(() => {});
  }

  /* ---------- A phrase for today, and where the visitor is in the lessons ---------- */
  async function learn() {
    let groups = [];
    try { groups = (await O.loadJSON('data/phrases.json')).groups; } catch (e) { return; }
    const every = groups.flatMap(g => g.items);
    // Show a real phrase (two words or more) rather than a single number word
    const all = every.filter(p => p.om && p.en && p.om.trim().includes(' '));
    if (!all.length) return;
    const day = Math.floor(Date.now() / 864e5);
    const p = all[day % all.length];
    const other = O.lang === 'am' && p.am ? p.am : p.en;
    $('phrase-today').replaceChildren(
      el('p', { class: 'pt-label', text: O.tf('Phrase for today') }),
      el('p', { class: 'pt-om', lang: 'om' }, [p.om, ' ', O.audioButton(p.audio, p.om)]),
      el('p', { class: 'pt-en', text: other }),
      p.checked ? null : el('p', { class: 'pt-draft', text: O.tf('Waiting for a native speaker’s check.') })
    );
    const known = store.get('oromia.lessons', {});
    const done = groups.reduce((n, g) => n + (known[g.id] || []).length, 0);
    const next = groups.find(g => (known[g.id] || []).length < g.items.length);
    const go = $('learn-go');
    if (go && done) go.textContent = next ? O.tf('Continue: {lesson}', { lesson: next.name }) : O.tf('Practise again');
    return { done, total: every.length };
  }

  /* ---------- My Oromiyaa summary ---------- */
  function mine(progress) {
    const saved = O.getSaved().length;
    const bits = [];
    if (saved) bits.push(O.tf(saved === 1 ? '{n} saved place' : '{n} saved places', { n: saved }));
    if (progress && progress.done) bits.push(O.tf('{n} of {t} phrases learned', { n: progress.done, t: progress.total }));
    const trip = store.get('oromia.tripDate', '');
    if (trip) { const d = Math.ceil((new Date(trip + 'T00:00:00') - new Date()) / 864e5); if (d > 0) bits.push(O.tf(d === 1 ? '{n} day to your trip' : '{n} days to your trip', { n: d })); }
    if (bits.length) $('my-line').textContent = bits.join(' · ');
  }

  document.addEventListener('DOMContentLoaded', () => {
    greet();
    const s = $('hero-search'); if (s) s.addEventListener('click', () => O.openSearch());
    tree();
    O.whenNear($('home-cities'), () => { cities(); holiday(); });
    O.whenNear($('learn-go'), () => learn().then(mine));
    mine();
  });
  onLang(() => { greet(); if ($('phrase-today').children.length) learn().then(mine); if ($('next-holiday').children.length) holiday(); });
})();
