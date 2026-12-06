/* Home page: greeting by time of day, the odaa tree menu, seasons, landscapes, Gadaa wheel and word cards. */
(function () {
  const { el, onLang } = window.Oromia;
  const placeLink = slug => 'place.html?p=' + slug;

  /* Greeting by time of day */
  const GREET = {
    ganama: { label: 'Ganama', hello: 'Akkam bultan?', gloss: { en: 'Good morning: literally, how did you spend the night?', om: 'Ganama gaarii.', am: 'እንደምን አደራችሁ?' } },
    guyyaa: { label: 'Guyyaa', hello: 'Akkam ooltan?', gloss: { en: 'Good afternoon: how has your day been?', om: 'Guyyaa gaarii.', am: 'እንደምን ዋላችሁ?' } },
    galgala: { label: 'Galgala', hello: 'Galgala gaarii.', gloss: { en: 'Good evening.', om: 'Galgala gaarii.', am: 'እንደምን አመሻችሁ?' } }
  };
  const SUB = {
    om: 'Oromiyaa guutuu bakka tokkotti: iddoowwan, yeroo, aadaa fi afaan. Damee muka odaa filadhu.',
    en: 'All of Oromia under one tree: places, seasons, culture and language. Pick a branch of the odaa to begin.',
    am: 'ኦሮሚያ በአንድ ዛፍ ሥር፦ ቦታዎች፣ ወቅቶች፣ ባህል እና ቋንቋ። ለመጀመር የኦዳ ቅርንጫፍ ይምረጡ።'
  };
  const PLACEHOLDER = { om: 'Barbaadi…', en: 'Search Bale, Irreecha, hospital…', am: 'ፈልግ…' };

  const hour = new Date().getHours();
  let time = hour < 12 ? 'ganama' : hour < 18 ? 'guyyaa' : 'galgala';

  function renderGreeting() {
    const lang = window.Oromia.lang;
    const times = document.getElementById('times');
    times.replaceChildren(...Object.entries(GREET).map(([id, g]) =>
      el('button', { class: 'pill gold', 'aria-pressed': String(id === time), onclick: () => { time = id; renderGreeting(); } }, [g.label])));
    document.getElementById('greeting').textContent = GREET[time].hello;
    document.getElementById('gloss').textContent = GREET[time].gloss[lang] || GREET[time].gloss.en;
    document.getElementById('hero-sub').textContent = SUB[lang];
    document.getElementById('q').placeholder = PLACEHOLDER[lang];
  }

  /* The odaa tree menu: each branch is a section of the site */
  const BRANCHES = [
    { id: 'map', om: 'Kaartaa', en: 'Map', line: 'Every zone, town and place, with its safety status.', href: 'map.html', x: 8, y: 30 },
    { id: 'visit', om: 'Daawwannaa', en: 'Visit', line: 'Places to go across the region, starting with Wanchi–Dandi.', href: placeLink('wanchi-dandi'), x: 62, y: 12 },
    { id: 'culture', om: 'Aadaa', en: 'Culture', line: 'Gadaa, Irreecha, food, music and dress.', href: '#gadaa', x: 2, y: 47 },
    { id: 'learn', om: 'Barumsa', en: 'Learn', line: 'Afaan Oromoo words to start with.', href: '#words', x: 68, y: 40 },
    { id: 'home', om: 'Galii', en: 'Coming home', line: 'For the diaspora: documents, family, investing. Coming soon.', href: 'directory.html?cat=gov', x: 30, y: 2 },
    { id: 'live', om: 'Jireenya', en: 'Living here', line: 'Offices, hospitals, banks and transport in the directory.', href: 'directory.html', x: 38, y: 58 },
    { id: 'seasons', om: 'Yeroo', en: 'When to come', line: 'The four Oromo seasons and what each is best for.', href: '#seasons', x: 72, y: 62 },
    { id: 'land', om: 'Lafa', en: 'Landscapes', line: 'Mountains, crater lakes, Rift Valley, coffee forests, lowlands.', href: '#landscapes', x: 4, y: 66 }
  ];
  let branch = 'map';

  function renderBranches() {
    const box = document.getElementById('branches');
    box.replaceChildren(...BRANCHES.map(b => el('button', {
      class: 'branch', 'aria-pressed': String(b.id === branch),
      style: { left: b.x + '%', top: b.y + '%' },
      onclick: () => { branch = b.id; renderBranches(); }
    }, [b.om])));
    const b = BRANCHES.find(x => x.id === branch);
    document.getElementById('branch-title').textContent = b.om + ' · ' + b.en;
    document.getElementById('branch-line').textContent = b.line;
    document.getElementById('branch-go').href = b.href;
  }

  /* Four Oromo seasons */
  const SEASONS = [
    { id: 'birra', name: 'Birra', months: 'Sep – Nov', color: '#2F6B3A', what: 'The rains end and the hills turn green and gold. Irreecha opens the season at Hora Arsadi. The best time for crater lakes.', go: [['Irreecha at Hora Arsadi', 'bishoftu-lakes'], ['Wanchi–Dandi', 'wanchi-dandi'], ['Dendi crater lake', 'dendi']] },
    { id: 'bona', name: 'Bona', months: 'Dec – Feb', color: '#B3261E', what: 'The dry season: clear skies, cold nights in the highlands and easier roads. The best time to trek and to see wildlife.', go: [['Bale Mountains', 'bale-mountains'], ['Babile Elephant Sanctuary', 'babile'], ['Awash National Park', 'awash']] },
    { id: 'arfaasaa', name: 'Arfaasaa', months: 'Mar – May', color: '#8A5A2B', what: 'The short rains. Planting begins, the Rift Valley lakes fill with birds and the lowlands come alive.', go: [['Abijata-Shalla', 'abijata-shalla'], ['Lake Batu', 'batu'], ['Arsi Mountains', 'arsi-mountains']] },
    { id: 'ganna', name: 'Ganna', months: 'Jun – Aug', color: '#2D4A6B', what: 'The long rains. Coffee forests are at their greenest and some roads are hard going. A good time for towns, culture and museums.', go: [['Abba Jifar palace', 'abba-jifar'], ['Nekemte museum', 'nekemte-museum'], ['Sof Umar cave', 'sof-umar']] }
  ];
  let season = 'birra';

  function renderSeasons() {
    document.getElementById('season-buttons').replaceChildren(...SEASONS.map(s => {
      const on = s.id === season;
      return el('button', {
        class: 'season-btn', 'aria-pressed': String(on),
        style: on ? { background: s.color, color: '#fff', borderColor: s.color } : {},
        onclick: () => { season = s.id; renderSeasons(); }
      }, [el('strong', { text: s.name }), el('span', { text: s.months })]);
    }));
    const s = SEASONS.find(x => x.id === season);
    const panel = document.getElementById('season-panel');
    panel.style.background = s.color;
    panel.replaceChildren(
      el('h3', { text: s.name + ' · ' + s.months }),
      el('p', { text: s.what }),
      el('div', { class: 'chips' }, s.go.map(([name, slug]) => el('a', { class: 'chip-link', href: placeLink(slug), text: name })))
    );
  }

  /* Landscapes */
  const LANDS = [
    { id: 'mount', name: 'Mountains', big: '4,000 m', color: '#2F6B3A', line: 'The Sanetti Plateau and the Arsi Mountains: Afro-alpine moorland, giant lobelias and the Ethiopian wolf.', places: [['Bale Mountains National Park', 'bale-mountains'], ['Arsi Mountains National Park', 'arsi-mountains'], ['Sof Umar cave', 'sof-umar']] },
    { id: 'crater', name: 'Crater lakes', big: 'Wanchi', color: '#2D4A6B', line: 'Volcanic craters filled with water, ringed by forest and farms, a short drive from Finfinnee.', places: [['Wanchi–Dandi', 'wanchi-dandi'], ['Dendi crater lake', 'dendi'], ['Bishooftuu lakes', 'bishoftu-lakes']] },
    { id: 'rift', name: 'Rift Valley', big: 'Lakes', color: '#8A5A2B', line: 'A chain of lakes along the Great Rift: flamingos, hot springs and lakeside resorts.', places: [['Abijata-Shalla', 'abijata-shalla'], ['Lake Langano', 'langano'], ['Lake Batu', 'batu']] },
    { id: 'coffee', name: 'Coffee forests', big: 'Buna', color: '#5A3A22', line: 'The southwest, where coffee grows under the forest canopy, and the old kingdom of Jimma.', places: [['Abba Jifar palace', 'abba-jifar'], ['Nekemte museum', 'nekemte-museum']] },
    { id: 'low', name: 'Lowlands', big: 'Borana', color: '#B3261E', line: 'Savanna, acacia and pastoral life in the south and east, from the singing wells to Babile.', places: [['Borana singing wells', 'borana-wells'], ['Babile Elephant Sanctuary', 'babile'], ['Awash National Park', 'awash']] }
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
      el('div', { style: { flex: '1 1 420px', display: 'flex', flexDirection: 'column', gap: '14px' } }, [
        el('p', { class: 'land-big', text: l.big }),
        el('p', { text: l.line, style: { margin: 0, fontSize: '19px', lineHeight: 1.55, maxWidth: '520px' } })
      ]),
      el('ul', { class: 'land-list' }, l.places.map(([name, slug]) =>
        el('li', {}, [el('a', { href: placeLink(slug) }, [el('span', { text: name }), el('span', { 'aria-hidden': 'true', text: '→' })])])))
    );
  }

  /* Gadaa wheel: five classes, eight years each */
  let step = 0;
  const SVG = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => { const n = document.createElementNS(SVG, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };

  function renderWheel() {
    const svg = document.getElementById('wheel');
    const lead = step % 5;
    const nodes = [svgEl('circle', { cx: 160, cy: 160, r: 150, fill: 'none', stroke: '#3A322A', 'stroke-width': 2 })];
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 90 - lead * 72) * Math.PI / 180;
      const on = i === lead;
      const x = 160 + 108 * Math.cos(a), y = 160 + 108 * Math.sin(a);
      nodes.push(svgEl('circle', { class: 'cls', cx: x, cy: y, r: on ? 38 : 26, fill: on ? '#D7372A' : '#2A241E', stroke: '#F5EFE4', 'stroke-width': 2 }));
      const t = svgEl('text', { x, y: y + (on ? 11 : 7), 'text-anchor': 'middle', 'font-family': 'Bricolage Grotesque, sans-serif', 'font-size': on ? 30 : 20, 'font-weight': 800, fill: on ? '#fff' : '#BDB3A3' });
      t.textContent = String(i + 1);
      nodes.push(t);
    }
    const c1 = svgEl('text', { x: 160, y: 154, 'text-anchor': 'middle', 'font-family': 'Bricolage Grotesque, sans-serif', 'font-size': 30, 'font-weight': 800, fill: '#F5EFE4' });
    c1.textContent = '40';
    const c2 = svgEl('text', { x: 160, y: 178, 'text-anchor': 'middle', 'font-family': 'Inter, sans-serif', 'font-size': 13, fill: '#BDB3A3' });
    c2.textContent = 'year cycle';
    svg.replaceChildren(...nodes, c1, c2);
    document.getElementById('gadaa-status').textContent = 'Year ' + (step * 8 % 40 + 1) + ' of the cycle · class ' + (lead + 1) + ' of 5 leads';
  }

  /* Word cards */
  const WORDS = [
    ['Akkam?', { en: 'How are you? (hello)', am: 'እንደምን ነህ/ነሽ? (ሰላምታ)', om: 'Akkam jirta?' }],
    ['Nagaa.', { en: 'Peace. I’m fine.', am: 'ሰላም። ደህና ነኝ።', om: 'Nagaa dha.' }],
    ['Galatoomi.', { en: 'Thank you.', am: 'አመሰግናለሁ።', om: 'Galatoomi.' }],
    ['Baga nagaan dhuftan.', { en: 'Welcome.', am: 'እንኳን ደህና መጣችሁ።', om: 'Baga nagaan dhuftan.' }],
    ['Buna dhugaa.', { en: 'Have some coffee. (an invitation)', am: 'ቡና ጠጡ። (ግብዣ)', om: 'Buna dhugaa.' }]
  ];
  const open = new Set();

  function renderWords() {
    const lang = window.Oromia.lang;
    document.getElementById('word-cards').replaceChildren(...WORDS.map(([om, back], i) => {
      const isOpen = open.has(i);
      return el('button', {
        class: 'word', 'aria-pressed': String(isOpen),
        onclick: () => { isOpen ? open.delete(i) : open.add(i); renderWords(); }
      }, [el('strong', { text: om }), el('span', { text: isOpen ? (back[lang] || back.en) : 'Tap to reveal' })]);
    }));
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderGreeting(); renderBranches(); renderSeasons(); renderLands(); renderWheel(); renderWords();
    document.getElementById('pass').addEventListener('click', () => { step++; renderWheel(); });
  });
  onLang(() => { renderGreeting(); renderWords(); });
})();
