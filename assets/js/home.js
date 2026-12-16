/* Home page: sky and greeting by time of day, the odaa tree menu, the season ring,
 * illustrated landscapes, numbers that count up, the Gadaa wheel and flip cards. */
(function () {
  const { el, onLang } = window.Oromia;
  const placeLink = slug => 'place?p=' + slug;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs, kids) => {
    const n = document.createElementNS(SVGNS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    (kids || []).forEach(k => n.append(k));
    return n;
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Greeting and sky ---------- */
  const GREET = {
    ganama: { label: { om: 'Ganama', en: 'Morning', am: 'ጠዋት' }, hello: 'Akkam bultan?', sun: [44, 372], color: '#F2A65A', glow: .2,
      gloss: { en: 'Good morning: literally, how did you spend the night?', om: 'Ganama gaarii.', am: 'እንደምን አደራችሁ?' } },
    guyyaa: { label: { om: 'Guyyaa', en: 'Afternoon', am: 'ከሰዓት' }, hello: 'Akkam ooltan?', sun: [520, 40], color: '#F4D58D', glow: .2,
      gloss: { en: 'Good afternoon: how has your day been?', om: 'Guyyaa gaarii.', am: 'እንደምን ዋላችሁ?' } },
    galgala: { label: { om: 'Galgala', en: 'Evening', am: 'ማታ' }, hello: 'Galgala gaarii.', sun: [60, 60], color: '#F5EFE4', glow: .07,
      gloss: { en: 'Good evening.', om: 'Galgala gaarii.', am: 'እንደምን አመሻችሁ?' } }
  };
  const SUB = {
    om: 'Oromiyaa guutuu bakka tokkotti: eessa deemtu, akkamitti geessu, hiikni isaa maal akka ta’e, eenyuuf bilbiltu.',
    en: 'All of Oromia in one place: where to go, how to get there, what it means, and who to call.',
    am: 'መላው ኦሮሚያ በአንድ ቦታ፦ የት እንደሚሄዱ፣ እንዴት እንደሚደርሱ፣ ትርጉሙ እና ማንን እንደሚደውሉ።'
  };
  const PLACEHOLDER = { om: 'Barbaadi: Baalee, Irreecha, hospitaala…', en: 'Search Bale, Irreecha, a hospital…', am: 'ፈልግ፦ ባሌ፣ ኢሬቻ፣ ሆስፒታል…' };
  const hour = new Date().getHours();
  let time = hour < 12 ? 'ganama' : hour < 18 ? 'guyyaa' : 'galgala';

  function renderGreeting() {
    const lang = window.Oromia.lang;
    const g = GREET[time];
    document.getElementById('times').replaceChildren(...Object.entries(GREET).map(([id, x]) =>
      el('button', { class: 'pill gold', 'aria-pressed': String(id === time), onclick: () => { time = id; renderGreeting(); } }, [x.label[lang] || x.label.en])));
    document.getElementById('greeting').textContent = g.hello;
    document.getElementById('gloss').textContent = g.gloss[lang] || g.gloss.en;
    document.getElementById('hero-sub').textContent = SUB[lang];
    const hs = document.querySelector('#hero-search span'); if (hs) hs.textContent = PLACEHOLDER[lang];
    document.getElementById('hero').dataset.time = time;
    ['sun', 'sun-glow'].forEach(id => {
      document.getElementById(id).style.transform = `translate(${g.sun[0]}px, ${g.sun[1]}px)`;
    });
    document.getElementById('sun').setAttribute('fill', g.color);
    ['glow-stop', 'glow-stop-2'].forEach(id => document.getElementById(id).setAttribute('stop-color', g.color));
    document.getElementById('glow-stop').setAttribute('stop-opacity', g.glow * 2.75);
  }

  function makeLeaves() {
    // No drifting leaves for reduced motion, data saver, or phones with very little memory.
    const c = navigator.connection;
    if (reduceMotion || (c && c.saveData) || (navigator.deviceMemory && navigator.deviceMemory <= 2)) return;
    const box = document.getElementById('leaves');
    const spots = [[18, 30], [36, 14], [56, 16], [74, 26], [28, 38], [62, 36], [46, 30], [84, 34]];
    box.replaceChildren(...spots.map(([x, y], i) => el('span', {
      class: 'leaf',
      style: { left: x + '%', top: y + '%', animationDelay: (i * 1.3) + 's', animationDuration: (8 + (i % 3) * 2) + 's', background: ['#4E9C72', '#1C8F5F', '#E9A23B', '#E9A23B'][i % 4] }
    })));
  }

  /* ---------- Odaa menu ---------- */
  const BRANCHES = [
    { id: 'map', am: 'ካርታ', om: 'Kaartaa', en: 'Map', line: 'Every zone, town and place, with its safety status.', href: 'map', x: 19, y: 21 },
    { id: 'visit', am: 'ጉብኝት', om: 'Daawwannaa', en: 'Visit', line: 'Places to go across the region, starting with Wanchi–Dandi.', href: placeLink('wanchi-dandi'), x: 60, y: 8 },
    { id: 'culture', am: 'ባህል', om: 'Aadaa', en: 'Culture', line: 'Gadaa life stages, Irreecha, food, dress and the Oromo Cultural Center.', href: 'culture', x: 20, y: 33 },
    { id: 'learn', am: 'ቁቤ ይማሩ', om: 'Qubee', en: 'Learn Qubee', line: 'Tap the letters, hear how they work, and play word games.', href: 'qubee', x: 68, y: 20 },
    { id: 'plan', am: 'ጉዞ ያቅዱ', om: 'Karoora', en: 'Plan a trip', line: 'Pick your days and interests; get a day-by-day plan.', href: 'plan', x: 32, y: 6 },
    { id: 'live', am: 'አድራሻ', om: 'Teessoo', en: 'Directory', line: 'Offices, hospitals, hotels, banks and transport, city by city.', href: 'directory', x: 44, y: 26 },
    { id: 'events', am: 'በዓላት', om: 'Ayyaana', en: 'Events', line: 'Irreecha, New Year, Meskel and every holiday, with a countdown.', href: 'events', x: 70, y: 35 },
    { id: 'cities', am: 'ከተሞች', om: 'Magaalota', en: 'Cities', line: 'Finfinnee, Bishooftuu, Adaamaa, Jimmaa, Roobee, Naqamtee and more, with live weather.', href: 'cities', x: 16, y: 42 }
  ];
  let branch = 'map';

  const label = b => ({ om: b.om, en: b.en, am: b.am })[window.Oromia.lang] || b.en;

  function renderBranches() {
    document.getElementById('branches').replaceChildren(...BRANCHES.map(b => el('button', {
      class: 'branch', 'aria-pressed': String(b.id === branch),
      style: { left: b.x + '%', top: b.y + '%' },
      onclick: () => { branch = b.id; renderBranches(); }
    }, [label(b)])));
    const b = BRANCHES.find(x => x.id === branch);
    document.getElementById('branch-title').textContent = label(b);
    document.getElementById('branch-line').textContent = b.line;
    document.getElementById('branch-go').href = b.href;
  }

  /* ---------- Season ring ---------- */
  const SEASONS = [
    { id: 'birra', name: 'Birra', months: 'Sep – Nov', color: '#1B3326', what: 'The rains end and the hills turn green and gold. Irreecha opens the season at Hora Arsadi. The best time for crater lakes.', go: [['Irreecha at Hora Arsadi', 'bishoftu-lakes'], ['Wanchi–Dandi', 'wanchi-dandi'], ['Dendi crater lake', 'dendi']] },
    { id: 'bona', name: 'Bona', months: 'Dec – Feb', color: '#24402F', what: 'The dry season: clear skies, cold nights in the highlands and easier roads. The best time to trek and to see wildlife.', go: [['Bale Mountains', 'bale-mountains'], ['Babile Elephant Sanctuary', 'babile'], ['Awash National Park', 'awash']] },
    { id: 'arfaasaa', name: 'Arfaasaa', months: 'Mar – May', color: '#1B3326', what: 'The short rains. Planting begins, the Rift Valley lakes fill with birds and the lowlands come alive.', go: [['Abijata-Shalla', 'abijata-shalla'], ['Lake Batu', 'batu'], ['Arsi Mountains', 'arsi-mountains']] },
    { id: 'ganna', name: 'Ganna', months: 'Jun – Aug', color: '#24402F', what: 'The long rains. Coffee forests are at their greenest and some roads are hard going. A good time for towns, culture and museums.', go: [['Abba Jifar palace', 'abba-jifar'], ['Nekemte museum', 'nekemte-museum'], ['Sof Umar cave', 'sof-umar']] }
  ];
  const month = new Date().getMonth(); // 0 = Jan
  let season = [8, 9, 10].includes(month) ? 'birra' : [11, 0, 1].includes(month) ? 'bona' : [2, 3, 4].includes(month) ? 'arfaasaa' : 'ganna';

  function arcPath(cx, cy, r1, r2, a0, a1) {
    const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const [x0, y0] = p(r2, a0), [x1, y1] = p(r2, a1), [x2, y2] = p(r1, a1), [x3, y3] = p(r1, a0);
    return `M${x0} ${y0}A${r2} ${r2} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r1} ${r1} 0 0 0 ${x3} ${y3}Z`;
  }

  function renderRing() {
    const ring = document.getElementById('season-ring');
    const cx = 170, cy = 170, gap = 0.04;
    const nowIdx = [8, 9, 10].includes(month) ? 0 : [11, 0, 1].includes(month) ? 1 : [2, 3, 4].includes(month) ? 2 : 3;
    const kids = SEASONS.map((s, i) => {
      const a0 = -Math.PI / 2 + i * Math.PI / 2 + gap, a1 = a0 + Math.PI / 2 - 2 * gap, mid = (a0 + a1) / 2;
      const on = s.id === season;
      const push = on ? 10 : 0;
      const g = svg('g', {
        class: 'arc', role: 'button', tabindex: '0', 'aria-pressed': String(on), 'aria-label': s.name + ', ' + s.months,
        style: `transform: translate(${push * Math.cos(mid)}px, ${push * Math.sin(mid)}px)`
      }, [
        svg('path', { d: arcPath(cx, cy, 92, 160, a0, a1), fill: on ? '#E9A23B' : s.color, opacity: 1 }),
        Object.assign(svg('text', { x: cx + 126 * Math.cos(mid), y: cy + 126 * Math.sin(mid) + 4, 'text-anchor': 'middle', fill: on ? '#14261D' : '#fff', 'font-family': 'Fraunces, Georgia, serif', 'font-weight': 800, 'font-size': 20 }), { textContent: s.name }),
        Object.assign(svg('text', { x: cx + 126 * Math.cos(mid), y: cy + 126 * Math.sin(mid) + 22, 'text-anchor': 'middle', fill: on ? '#14261D' : '#fff', opacity: .85, 'font-family': 'Source Sans 3, sans-serif', 'font-size': 11 }), { textContent: s.months })
      ]);
      const choose = () => { season = s.id; renderRing(); renderSeasonPanel(); };
      g.addEventListener('click', choose);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } });
      return g;
    });
    const s = SEASONS.find(x => x.id === season);
    const center = [
      svg('circle', { cx, cy, r: 80, fill: '#FFFFFF', stroke: '#D5DAD3' }),
      Object.assign(svg('text', { x: cx, y: cy - 6, 'text-anchor': 'middle', fill: '#120F0C', 'font-family': 'Fraunces, Georgia, serif', 'font-weight': 800, 'font-size': 26 }), { textContent: s.name }),
      Object.assign(svg('text', { x: cx, y: cy + 18, 'text-anchor': 'middle', fill: '#6B6A60', 'font-family': 'Source Sans 3, sans-serif', 'font-size': 12 }), { textContent: SEASONS.indexOf(s) === nowIdx ? 'Now' : s.months })
    ];
    // A small marker for the current season on the outside of the ring
    const nowMid = -Math.PI / 2 + nowIdx * Math.PI / 2 + Math.PI / 4;
    const marker = svg('circle', { cx: cx + 172 * Math.cos(nowMid), cy: cy + 172 * Math.sin(nowMid), r: 5, fill: '#E9A23B' });
    ring.replaceChildren(...kids, ...center, marker);
  }

  function renderSeasonPanel() {
    const s = SEASONS.find(x => x.id === season);
    const panel = document.getElementById('season-panel');
    panel.style.background = '#14261D';
    panel.replaceChildren(
      el('h3', { text: s.name + ' · ' + s.months }),
      el('p', { text: s.what }),
      el('div', { class: 'chips' }, s.go.map(([name, slug]) => el('a', { class: 'chip-link', href: placeLink(slug), text: name })))
    );
  }

  /* ---------- Landscapes, each with a small illustrated scene ---------- */
  const W = 'rgba(255,255,255,';
  const SCENES = {
    mount: () => svg('svg', { class: 'land-scene', viewBox: '0 0 640 300', 'aria-hidden': 'true' }, [
      svg('path', { d: 'M0 300L120 150L190 210L300 80L420 200L500 130L640 260V300Z', fill: W + '.25)' }),
      svg('path', { d: 'M0 300L80 230L180 260L280 190L380 250L470 200L640 290V300Z', fill: W + '.35)' }),
      svg('path', { d: 'M300 80L330 112L312 108L300 122L288 106L270 110Z', fill: W + '.7)' }),
      ...[440, 470, 500].map((x, i) => svg('path', { d: `M${x} 300V${240 - i * 8}`, stroke: W + '.6)', 'stroke-width': 6, 'stroke-linecap': 'round' })),
      ...[440, 470, 500].map((x, i) => svg('ellipse', { cx: x, cy: 236 - i * 8, rx: 9, ry: 20, fill: W + '.55)' }))
    ]),
    crater: () => svg('svg', { class: 'land-scene', viewBox: '0 0 640 300', 'aria-hidden': 'true' }, [
      svg('path', { d: 'M40 300C80 150 180 110 320 110S560 150 600 300Z', fill: W + '.22)' }),
      svg('ellipse', { cx: 320, cy: 250, rx: 210, ry: 42, fill: W + '.42)' }),
      svg('ellipse', { cx: 360, cy: 244, rx: 46, ry: 12, fill: W + '.6)' }),
      svg('path', { d: 'M350 236L362 214L374 236Z', fill: W + '.75)' })
    ]),
    rift: () => svg('svg', { class: 'land-scene', viewBox: '0 0 640 300', 'aria-hidden': 'true' }, [
      svg('path', { d: 'M0 170L640 140V300H0Z', fill: W + '.18)' }),
      svg('path', { d: 'M0 230C160 210 300 250 640 220V300H0Z', fill: W + '.35)' }),
      ...[[380, 196], [410, 190], [440, 200], [470, 192], [500, 198]].map(([x, y]) => svg('g', {}, [
        svg('path', { d: `M${x} ${y + 30}V${y + 6}`, stroke: W + '.8)', 'stroke-width': 2 }),
        svg('ellipse', { cx: x + 4, cy: y, rx: 9, ry: 6, fill: '#F4A3A8', opacity: .9 }),
        svg('path', { d: `M${x + 10} ${y - 2}Q${x + 14} ${y - 18} ${x + 8} ${y - 22}`, stroke: '#F4A3A8', 'stroke-width': 2.5, fill: 'none' })
      ]))
    ]),
    coffee: () => svg('svg', { class: 'land-scene', viewBox: '0 0 640 300', 'aria-hidden': 'true' }, [
      svg('path', { d: 'M120 290C250 220 380 160 600 120', stroke: W + '.5)', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }),
      ...[[220, 236, -30], [300, 196, 20], [380, 170, -25], [460, 146, 25], [540, 130, -20]].map(([x, y, r]) =>
        svg('ellipse', { cx: x, cy: y - 30, rx: 22, ry: 46, fill: W + '.32)', transform: `rotate(${r} ${x} ${y - 30})` })),
      ...[[260, 220], [272, 228], [340, 186], [352, 192], [420, 160], [500, 140], [512, 148]].map(([x, y]) => svg('circle', { cx: x, cy: y, r: 9, fill: '#0B5D3B' }))
    ]),
    low: () => svg('svg', { class: 'land-scene', viewBox: '0 0 640 300', 'aria-hidden': 'true' }, [
      svg('path', { d: 'M0 250C200 240 400 255 640 245V300H0Z', fill: W + '.3)' }),
      svg('path', { d: 'M420 250C424 210 430 180 440 160M440 160C420 150 400 146 380 148M440 160C460 150 486 146 506 150', stroke: W + '.55)', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }),
      svg('ellipse', { cx: 444, cy: 138, rx: 110, ry: 22, fill: W + '.45)' }),
      svg('circle', { cx: 140, cy: 90, r: 34, fill: W + '.35)' })
    ])
  };
  const LANDS = [
    { id: 'mount', name: 'Mountains', big: '4,000 m', color: '#0F7A4F', line: 'The Sanetti Plateau and the Arsi Mountains: Afro-alpine moorland, giant lobelias and the Ethiopian wolf.', places: [['Bale Mountains National Park', 'bale-mountains'], ['Arsi Mountains National Park', 'arsi-mountains'], ['Sof Umar cave', 'sof-umar']] },
    { id: 'crater', name: 'Crater lakes', big: 'Wanchi', color: '#234E70', line: 'Volcanic craters filled with water, ringed by forest and farms, a short drive from Finfinnee.', places: [['Wanchi–Dandi', 'wanchi-dandi'], ['Dendi crater lake', 'dendi'], ['Bishooftuu lakes', 'bishoftu-lakes']] },
    { id: 'rift', name: 'Rift Valley', big: 'Lakes', color: '#A4521C', line: 'A chain of lakes along the Great Rift: flamingos, hot springs and lakeside resorts.', places: [['Abijata-Shalla', 'abijata-shalla'], ['Lake Langano', 'langano'], ['Lake Batu', 'batu']] },
    { id: 'coffee', name: 'Coffee forests', big: 'Buna', color: '#6B3A1E', line: 'The southwest, where coffee grows under the forest canopy, and the old kingdom of Jimma.', places: [['Abba Jifar palace', 'abba-jifar'], ['Nekemte museum', 'nekemte-museum']] },
    { id: 'low', name: 'Lowlands', big: 'Borana', color: '#8A5A12', line: 'Savanna, acacia and pastoral life in the south and east, from the singing wells to Babile.', places: [['Borana singing wells', 'borana-wells'], ['Babile Elephant Sanctuary', 'babile'], ['Awash National Park', 'awash']] }
  ];
  let land = 'mount';

  function renderLands() {
    document.getElementById('land-tabs').replaceChildren(...LANDS.map(l => el('button', {
      class: 'pill', role: 'tab', 'aria-selected': String(l.id === land),
      onclick: () => { land = l.id; renderLands(); }
    }, [l.name])));
    const l = LANDS.find(x => x.id === land);
    const panel = document.getElementById('land-panel');
    panel.style.background = l.color;
    panel.replaceChildren(
      SCENES[l.id](),
      el('div', { style: { flex: '1 1 420px', display: 'flex', flexDirection: 'column', gap: '14px' } }, [
        el('p', { class: 'land-big', text: l.big }),
        el('p', { class: 'land-line', text: l.line, style: { margin: 0, fontSize: '19px', lineHeight: 1.55, maxWidth: '520px' } })
      ]),
      el('ul', { class: 'land-list' }, l.places.map(([name, slug]) =>
        el('li', {}, [el('a', { href: placeLink(slug) }, [el('span', { text: name }), el('span', { 'aria-hidden': 'true', text: '→' })])])))
    );
  }

  /* ---------- Numbers that count up when they come into view ---------- */
  function countUp(node) {
    const to = Number(node.dataset.to), suffix = node.dataset.suffix || '';
    if (reduceMotion) { node.textContent = to.toLocaleString('en-US') + suffix; return; }
    const start = performance.now(), dur = 1600;
    const step = now => {
      const t = Math.min(1, (now - start) / dur), eased = 1 - Math.pow(1 - t, 3);
      node.textContent = Math.round(to * eased).toLocaleString('en-US') + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Gadaa wheel ---------- */
  let step = 0, timer = null;

  function buildWheel() {
    const box = document.getElementById('wheel');
    const ring = svg('g', { class: 'ring' });
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 90) * Math.PI / 180, x = 160 + 108 * Math.cos(a), y = 160 + 108 * Math.sin(a);
      const t = svg('text', { x, y: y + 8, 'text-anchor': 'middle', 'font-family': 'Fraunces, Georgia, serif', 'font-weight': 800, 'font-size': 22 });
      t.textContent = String(i + 1);
      ring.append(svg('g', { class: 'cls', 'data-i': i }, [svg('circle', { cx: x, cy: y, r: 28, stroke: '#CBD1CA', 'stroke-width': 2 }), t]));
    }
    const c1 = svg('text', { x: 160, y: 156, 'text-anchor': 'middle', 'font-family': 'Fraunces, Georgia, serif', 'font-size': 30, 'font-weight': 800, fill: '#14261D' });
    c1.textContent = '40';
    const c2 = svg('text', { x: 160, y: 180, 'text-anchor': 'middle', 'font-family': 'Source Sans 3, sans-serif', 'font-size': 13, fill: '#5C655E' });
    c2.textContent = 'year cycle';
    const pointer = svg('path', { d: 'M160 6L170 24H150Z', fill: '#E9A23B' });
    box.replaceChildren(svg('circle', { cx: 160, cy: 160, r: 150, fill: 'none', stroke: '#CBD1CA', 'stroke-width': 2 }), ring, c1, c2, pointer);
  }

  function renderWheel() {
    const lead = step % 5;
    document.querySelector('#wheel .ring').style.transform = `rotate(${-step * 72}deg)`;
    document.querySelectorAll('#wheel .cls').forEach(g => {
      const on = Number(g.dataset.i) === lead;
      const c = g.querySelector('circle'), t = g.querySelector('text');
      c.setAttribute('r', on ? 38 : 26);
      c.setAttribute('fill', on ? '#14261D' : '#FFFFFF');
      t.setAttribute('fill', on ? '#E9A23B' : '#5C655E');
      t.setAttribute('font-size', on ? 30 : 20);
      // keep numbers upright while the ring turns
      const x = t.getAttribute('x'), y = Number(t.getAttribute('y')) - 8;
      t.setAttribute('transform', `rotate(${step * 72} ${x} ${y})`);
    });
    const first = (step % 5) * 8 + 1;
    document.getElementById('gadaa-status').textContent = 'Years ' + first + '–' + (first + 7) + ' of 40 · class ' + (lead + 1) + ' of 5 leads';
    document.getElementById('years-fill').style.width = ((lead + 1) * 20) + '%';
  }

  function toggleAutoplay() {
    const btn = document.getElementById('autoplay');
    if (timer) { clearInterval(timer); timer = null; btn.textContent = 'Play the cycle'; btn.setAttribute('aria-pressed', 'false'); return; }
    btn.textContent = 'Pause'; btn.setAttribute('aria-pressed', 'true');
    timer = setInterval(() => { step++; renderWheel(); }, 1800);
  }

  /* ---------- Flip cards ---------- */
  const WORDS = [
    ['Akkam?', { en: 'How are you? (hello)', am: 'እንደምን ነህ/ነሽ? (ሰላምታ)', om: 'Akkam jirta?' }, 'Say it to anyone, any time.'],
    ['Nagaa.', { en: 'Peace. I’m fine.', am: 'ሰላም። ደህና ነኝ።', om: 'Nagaa dha.' }, 'The answer to Akkam.'],
    ['Galatoomi.', { en: 'Thank you.', am: 'አመሰግናለሁ።', om: 'Galatoomi.' }, 'You will use it every hour.'],
    ['Baga nagaan dhuftan.', { en: 'Welcome.', am: 'እንኳን ደህና መጣችሁ።', om: 'Baga nagaan dhuftan.' }, 'What you will hear on arrival.'],
    ['Buna dhugaa.', { en: 'Have some coffee.', am: 'ቡና ጠጡ።', om: 'Buna dhugaa.' }, 'An invitation: say yes.']
  ];
  const open = new Set();

  function renderWords() {
    const lang = window.Oromia.lang;
    document.getElementById('word-cards').replaceChildren(...WORDS.map(([om, back, hint], i) => {
      const isOpen = open.has(i);
      return el('button', {
        class: 'word', 'aria-pressed': String(isOpen), 'aria-label': om + (isOpen ? ': ' + (back[lang] || back.en) : ', tap to reveal the meaning'),
        onclick: e => { const b = e.currentTarget; isOpen ? open.delete(i) : open.add(i); b.setAttribute('aria-pressed', String(!isOpen)); setTimeout(renderWords, 700); }
      }, [el('span', { class: 'inner' }, [
        el('span', { class: 'face front' }, [el('strong', { text: om }), el('small', { text: 'Tap to reveal' })]),
        el('span', { class: 'face back' }, [el('strong', { text: back[lang] || back.en }), el('small', { text: hint })])
      ])]);
    }));
  }

  /* ---------- Cities: Finfinnee featured, then a scrolling strip with live weather ---------- */
  async function renderCities() {
    const O = window.Oromia;
    try {
      const { cities } = await O.loadJSON('data/cities.json');
      const cap = cities.find(c => c.featured);
      const capWx = el('span', { class: 'wx loading', style: { color: '#fff' }, text: 'Weather…' });
      const capCard = el('a', { class: 'capital', href: 'city?c=' + cap.id }, [
        el('div', { style: { flex: '1 1 420px' } }, [el('span', { class: 'label', text: cap.role }), el('h2', { text: cap.name }), el('p', { class: 'alt', text: cap.alt })]),
        el('div', { style: { flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: '14px' } }, [
          el('p', { class: 'sum', text: cap.summary.split('. ').slice(0, 2).join('. ') + '.' }),
          el('div', { class: 'row' }, [capWx, el('span', { class: 'btn btn-paper', text: 'Explore Finfinnee →' })])
        ])
      ]);
      capCard.insertAdjacentHTML('afterbegin', window.OromiaArt.skyline);
      document.getElementById('home-capital').replaceChildren(capCard);
      const strip = cities.filter(c => !c.featured).map(c => {
        const wx = el('span', { class: 'wx loading', text: '…' });
        const card = el('a', { class: 'card city-card', href: 'city?c=' + c.id }, [
          el('span', { class: 'swatch', style: { background: c.color } }),
          el('span', { class: 'km', text: c.km ? c.km + ' km' : 'Around Finfinnee' }),
          el('h3', { text: c.name }),
          el('span', { class: 'meta', text: c.role }),
          el('div', { style: { marginTop: 'auto' } }, [wx])
        ]);
        return [card, wx, c];
      });
      document.getElementById('home-cities').replaceChildren(...strip.map(x => x[0]));
      // Weather only once the strip is about to be seen, in one request for all cities.
      const all = [[null, capWx, cap], ...strip];
      O.whenNear(document.getElementById('home-cities'), () => O.weatherMany(all.map(x => x[2])).then(list => list.forEach((w, i) => {
        const node = all[i][1], d = O.describeWeather(w.current.weather_code);
        node.classList.remove('loading');
        node.innerHTML = d.svg(20) + ' ' + Math.round(w.current.temperature_2m) + '°';
      })).catch(() => all.forEach(x => { x[1].textContent = ''; x[1].classList.remove('loading'); })));
    } catch (e) { /* the section simply stays empty */ }
  }

  /* ---------- Next holiday and today's Ethiopian date ---------- */
  async function renderExtras() {
    const O = window.Oromia;
    const now = new Date();
    const [ey, em, ed] = O.ethiopian.today();
    const today = document.getElementById('today-card');
    if (today) today.querySelector('h3').textContent = ed + ' ' + O.ethiopian.monthName(em) + ' ' + ey;
    try {
      const data = await O.loadJSON('data/events.json');
      const start = new Date(now); start.setHours(0, 0, 0, 0);
      const nyDay = y => ((y + 1) % 4 === 0 ? 12 : 11);
      const list = [];
      [now.getFullYear(), now.getFullYear() + 1].forEach(y => data.fixed.forEach(e => {
        let d;
        if (e.id === 'timket') { const [gy, gm, gd] = O.ethiopian.toGregorian(y - 8, 5, 11); d = new Date(gy, gm - 1, gd); }
        else d = new Date(y, e.month - 1, e.id === 'newyear' ? nyDay(y) : e.id === 'meskel' ? nyDay(y) + 16 : e.day);
        if (d >= start) list.push({ ...e, date: d });
      }));
      data.dated.filter(e => e.date).forEach(e => { const d = new Date(e.date + 'T00:00:00'); if (d >= start) list.push({ ...e, date: d }); });
      list.sort((a, b) => a.date - b.date);
      const next = list[0], card = document.getElementById('next-holiday');
      if (next && card) {
        const days = Math.ceil((next.date - start) / 864e5);
        card.querySelector('h3').textContent = next.name;
        card.querySelector('p').textContent = (days === 0 ? 'Today' : 'In ' + days + (days === 1 ? ' day' : ' days')) + ' · ' + next.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
      }
    } catch (e) { /* leave the card as is */ }
  }

  /* ---------- Scroll reveal ---------- */
  function watchReveals() {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      e.target.querySelectorAll('.count-up').forEach(countUp);
      io.unobserve(e.target);
    }), { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach(n => io.observe(n));
  }

  document.addEventListener('DOMContentLoaded', () => {
    ['sun', 'sun-glow'].forEach(id => { const c = document.getElementById(id); c.setAttribute('cx', 0); c.setAttribute('cy', 0); });
    renderGreeting(); makeLeaves(); renderBranches();
    const has = id => !!document.getElementById(id);
    if (has('season-ring')) { renderRing(); renderSeasonPanel(); }
    if (has('land-tabs')) renderLands();
    if (has('wheel')) { buildWheel(); renderWheel(); document.getElementById('pass').addEventListener('click', () => { step++; renderWheel(); }); document.getElementById('autoplay').addEventListener('click', toggleAutoplay); }
    if (has('word-cards')) renderWords();
    if (has('home-cities')) renderCities();
    renderExtras();
    if ('IntersectionObserver' in window) watchReveals();
    else document.querySelectorAll('.reveal').forEach(n => { n.classList.add('in'); n.querySelectorAll('.count-up').forEach(countUp); });
  });
  onLang(() => { if (document.getElementById('greeting')) { renderGreeting(); if (document.getElementById('word-cards')) renderWords(); renderBranches(); } });
})();
