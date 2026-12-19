/* oromiyaa.et: shared behaviour for every page.
 * - Draws the header (full menu, phone menu, language switch) and footer into
 *   <div id="site-header"> and <div id="site-footer">, so the menu is edited in one place.
 * - Language switch (Afaan Oromoo, English, Amharic, plus Arabic, Chinese and French), remembered in the browser.
 *   Arabic switches the page to right-to-left.
 * - Helpers: JSON loading, element building, saved places, live weather, Ethiopian calendar and time.
 */
(function () {
  // The page loads this file as common.js?v=N; scripts loaded later get the same N, so a phone never mixes old and new files.
  const V = (() => { try { return new URL(document.currentScript.src).searchParams.get('v') || ''; } catch (e) { return ''; } })();
  const asset = p => V ? p + '?v=' + V : p;
  // Show clean addresses: /about instead of /about.html (GitHub Pages serves both). Old links still work.
  try {
    const p = location.pathname;
    if (/\.html$/.test(p) && !/\/404\.html$/.test(p) && history.replaceState) {
      history.replaceState(history.state, '', p.replace(/index\.html$/, '').replace(/\.html$/, '') + location.search + location.hash);
    }
  } catch (e) { /* ignore */ }

  const STRINGS = {
    om: {
      'tab.home': 'Fuula duraa', 'tab.explore': 'Daawwannaa', 'tab.plan': 'Karoora',
      'nav.cities': 'Magaalota', 'nav.map': 'Kaartaa', 'nav.plan': "Karoora imalaa", 'nav.directory': 'Teessoo',
      'nav.events': 'Ayyaanota', 'nav.words': 'Jechoota', 'nav.tools': 'Meeshaalee', 'nav.saved': 'Kan kuufame', 'nav.my': 'Oromiyaa koo',
      'nav.travel': 'Geejjiba', 'nav.culture': 'Aadaa', 'nav.more': 'Dabalata', 'nav.irreecha': 'Irreecha', 'nav.qubee': 'Qubee', 'nav.ready': 'Qophii', 'nav.cominghome': 'Gara biyyaatti', 'nav.tours': 'Imala fi viidiyoo', 'nav.apps': 'Appiiwwan', 'nav.emergency': 'Lakkoofsota balaa tasaa', 'nav.music': 'Muuziqaa', 'nav.contribute': 'Gumaachi', 'nav.eessa': 'Eessa haa deemnu?',
      'menu': 'Baafata', 'search': 'Barbaadi',
      'footer.tag': 'Oromiyaa xiqqoo: Oromiyaa guutuu bakka tokkotti.', 'footer.made': 'Jaalalaan hojjetame ❤',
      'footer.report': 'Jijjiirama gabaasi', 'save': 'Kuusi', 'saved': 'Kuufameera'
    },
    en: {
      'tab.home': 'Home', 'tab.explore': 'Explore', 'tab.plan': 'Plan',
      'nav.cities': 'Cities', 'nav.map': 'Map', 'nav.plan': 'Plan a trip', 'nav.directory': 'Directory',
      'nav.events': 'Events', 'nav.words': 'Phrasebook', 'nav.tools': 'Tools', 'nav.saved': 'Saved', 'nav.my': 'My Oromiyaa',
      'nav.travel': 'Getting around', 'nav.culture': 'Culture', 'nav.more': 'More', 'nav.irreecha': 'Irreecha', 'nav.qubee': 'Learn Qubee', 'nav.ready': 'Get ready', 'nav.cominghome': 'Coming home', 'nav.tours': 'Tours and vlogs', 'nav.apps': 'Apps to download', 'nav.emergency': 'Emergency numbers', 'nav.music': 'Music', 'nav.contribute': 'Contribute', 'nav.eessa': 'Where shall we go?',
      'menu': 'Menu', 'search': 'Search',
      'footer.tag': 'Little Oromia: all of Oromia in one place.', 'footer.made': 'Made with jaalala ❤ (that’s love)',
      'footer.report': 'Report a change', 'save': 'Save', 'saved': 'Saved'
    },
    am: {
      'tab.home': 'መነሻ', 'tab.explore': 'ያስሱ', 'tab.plan': 'ዕቅድ',
      'nav.cities': 'ከተሞች', 'nav.map': 'ካርታ', 'nav.plan': 'ጉዞ ያቅዱ', 'nav.directory': 'አድራሻዎች',
      'nav.events': 'በዓላት', 'nav.words': 'ቃላት', 'nav.tools': 'መሳሪያዎች', 'nav.saved': 'የተቀመጡ', 'nav.my': 'የእኔ ኦሮሚያ',
      'nav.travel': 'መጓጓዣ', 'nav.culture': 'ባህል', 'nav.more': 'ተጨማሪ', 'nav.irreecha': 'ኢሬቻ', 'nav.qubee': 'ቁቤ', 'nav.ready': 'ዝግጅት', 'nav.cominghome': 'ወደ ሀገር ቤት', 'nav.tours': 'ጉብኝትና ቪዲዮዎች', 'nav.apps': 'መተግበሪያዎች', 'nav.emergency': 'የአደጋ ጊዜ ቁጥሮች', 'nav.music': 'ሙዚቃ', 'nav.contribute': 'ያበርክቱ', 'nav.eessa': 'የት እንሂድ?',
      'menu': 'ማውጫ', 'search': 'ይፈልጉ',
      'footer.tag': 'ትንሿ ኦሮሚያ፦ መላው ኦሮሚያ በአንድ ቦታ።', 'footer.made': 'በጃለላ (በፍቅር) የተሰራ ❤',
      'footer.report': 'ለውጥ ይጠቁሙ', 'save': 'ያስቀምጡ', 'saved': 'ተቀምጧል'
    },
    ar: {
      'tab.home': 'الرئيسية', 'tab.explore': 'استكشف', 'tab.plan': 'خطّط',
      'nav.cities': 'المدن', 'nav.map': 'الخريطة', 'nav.plan': 'خطّط لرحلة', 'nav.directory': 'الدليل',
      'nav.events': 'الفعاليات', 'nav.words': 'كتاب العبارات', 'nav.tools': 'أدوات', 'nav.saved': 'المحفوظات', 'nav.my': 'أوروميا الخاصة بي',
      'nav.travel': 'التنقل', 'nav.culture': 'الثقافة', 'nav.more': 'المزيد', 'nav.irreecha': 'إريتشا', 'nav.qubee': 'تعلّم كوبي', 'nav.ready': 'استعد', 'nav.cominghome': 'العودة إلى الوطن', 'nav.tours': 'الجولات والفيديو', 'nav.apps': 'تطبيقات للتنزيل', 'nav.emergency': 'أرقام الطوارئ', 'nav.music': 'الموسيقى', 'nav.contribute': 'ساهم', 'nav.eessa': 'إلى أين نذهب؟',
      'menu': 'القائمة', 'search': 'بحث',
      'footer.tag': 'أوروميا الصغيرة: كل أوروميا في مكان واحد.', 'footer.made': 'صُنع بـ«جالالا» ❤ (أي بالحب)',
      'footer.report': 'أبلغ عن تغيير', 'save': 'احفظ', 'saved': 'محفوظ'
    },
    zh: {
      'tab.home': '首页', 'tab.explore': '探索', 'tab.plan': '规划',
      'nav.cities': '城市', 'nav.map': '地图', 'nav.plan': '规划行程', 'nav.directory': '实用名录',
      'nav.events': '活动', 'nav.words': '常用语', 'nav.tools': '工具', 'nav.saved': '收藏', 'nav.my': '我的奥罗米亚',
      'nav.travel': '交通出行', 'nav.culture': '文化', 'nav.more': '更多', 'nav.irreecha': '伊雷查节', 'nav.qubee': '学习 Qubee', 'nav.ready': '出行准备', 'nav.cominghome': '回家', 'nav.tours': '旅游与视频', 'nav.apps': '必备应用', 'nav.emergency': '紧急电话', 'nav.music': '音乐', 'nav.contribute': '参与贡献', 'nav.eessa': '去哪儿玩？',
      'menu': '菜单', 'search': '搜索',
      'footer.tag': '小奥罗米亚：整个奥罗米亚，尽在一处。', 'footer.made': '用 jaalala ❤ 制作（意思是“爱”）',
      'footer.report': '报告更正', 'save': '收藏', 'saved': '已收藏'
    },
    fr: {
      'tab.home': 'Accueil', 'tab.explore': 'Explorer', 'tab.plan': 'Préparer',
      'nav.cities': 'Villes', 'nav.map': 'Carte', 'nav.plan': 'Préparer un voyage', 'nav.directory': 'Annuaire',
      'nav.events': 'Événements', 'nav.words': 'Guide de conversation', 'nav.tools': 'Outils', 'nav.saved': 'Enregistrés', 'nav.my': 'Mon Oromiyaa',
      'nav.travel': 'Se déplacer', 'nav.culture': 'Culture', 'nav.more': 'Plus', 'nav.irreecha': 'Irreecha', 'nav.qubee': 'Apprendre le Qubee', 'nav.ready': 'Se préparer', 'nav.cominghome': 'Le retour au pays', 'nav.tours': 'Circuits et vidéos', 'nav.apps': 'Applis à télécharger', 'nav.emergency': 'Numéros d’urgence', 'nav.music': 'Musique', 'nav.contribute': 'Contribuer', 'nav.eessa': 'On sort où ?',
      'menu': 'Menu', 'search': 'Rechercher',
      'footer.tag': 'La petite Oromia : toute l’Oromia en un seul endroit.', 'footer.made': 'Fait avec jaalala ❤ (c’est-à-dire avec amour)',
      'footer.report': 'Signaler un changement', 'save': 'Enregistrer', 'saved': 'Enregistré'
    }
  };
  const NAV = [
    ['cities', 'cities'], ['map', 'map'], ['plan', 'plan'], ['travel', 'travel'],
    ['culture', 'culture'], ['directory', 'directory'], ['events', 'events']
  ];
  const MORE = [['eessa', 'eessa'], ['tours', 'tours'], ['apps', 'apps'], ['irreecha', 'irreecha'], ['qubee', 'qubee'], ['words', 'words'], ['tools', 'tools'], ['ready', 'ready'], ['cominghome', 'coming-home'], ['music', 'music'], ['contribute', 'contribute']];
  const LANGS = ['om', 'en', 'am', 'ar', 'zh', 'fr'];
  // Every language, in the header's language menu: [code, own name, short, English name].
  const ALL_LANGS = [['om', 'Afaan Oromoo', 'OM', 'Afaan Oromoo'], ['en', 'English', 'EN', 'English'], ['am', 'አማርኛ', 'አማ', 'Amharic'],
    ['ar', 'العربية', 'ع', 'Arabic'], ['zh', '中文', '中', 'Chinese'], ['fr', 'Français', 'FR', 'French']];
  const RTL = ['ar'];
  const listeners = [];

  const store = {
    get(k, fallback) { try { const v = localStorage.getItem(k); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  };

  function firstLang() {
    const v = store.get('oromia.lang', null);
    if (LANGS.includes(v)) return v;
    const nav = (navigator.language || 'en').slice(0, 2);
    return LANGS.includes(nav) ? nav : 'en';
  }
  let lang = firstLang();

  const t = key => (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key;
  const pick = obj => (obj == null || typeof obj !== 'object') ? obj : (obj[lang] || obj.en || obj.om || '');

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === undefined || v === null || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v; // only ever used with our own static strings
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    });
    (children || []).forEach(c => { if (c != null && c !== false) node.append(c.nodeType ? c : document.createTextNode(c)); });
    return node;
  }

  /* Data files. A failed or garbled file gives one plain message; the details go to the console. */
  // Each file is fetched once per page, however many parts of the page ask for it.
  const jsonCache = new Map();
  function loadJSON(path) {
    if (!jsonCache.has(path)) jsonCache.set(path, fetchJSON(path).catch(e => { jsonCache.delete(path); throw e; }));
    return jsonCache.get(path).then(d => (d && typeof d === 'object') ? structuredCloneSafe(d) : d);
  }
  const structuredCloneSafe = d => (typeof structuredClone === 'function' ? structuredClone(d) : JSON.parse(JSON.stringify(d)));
  async function fetchJSON(path) {
    let res;
    try { res = await fetch(path, { cache: 'no-cache' }); } catch (e) { console.warn(path, e); throw new Error(navigator.onLine === false ? 'You seem to be offline, and this part was not saved on your phone yet.' : 'Check your connection and try again.'); }
    if (!res.ok) { console.warn(path, res.status); throw new Error('Check your connection and try again.'); }
    try { return await res.json(); } catch (e) { console.warn(path, e); throw new Error('Please reload the page.'); }
  }

  /* ---------- Header and footer ---------- */
  /* Navigation, grouped the way visitors think: explore, plan, culture, practical. */
  const GROUPS = [
    { id: 'explore', om: 'Daawwannaa', en: 'Explore', am: 'ያስሱ', ar: 'استكشف', zh: '探索', fr: 'Explorer', items: [
      ['cities', 'cities', 'Finfinnee and the main cities'], ['map', 'map', 'Every zone and place, with safety status'],
      ['tours', 'tours', 'Tour operators, trips and travel films'], ['events', 'events', 'Holidays and festivals this year'], ['eessa', 'eessa', 'Community meetups, and add your own'] ] },
    { id: 'plan', om: 'Karoora', en: 'Plan', am: 'ዕቅድ', ar: 'خطّط', zh: '规划', fr: 'Préparer', items: [
      ['plan', 'plan', 'A day-by-day plan in seconds'], ['travel', 'travel', 'Flights, coaches, train and ride apps'],
      ['ready', 'ready', 'Visa, SIM, money: the checklist'], ['cominghome', 'coming-home', 'For the diaspora coming back'], ['apps', 'apps', 'Every app to download'] ] },
    { id: 'culture', om: 'Aadaa', en: 'Culture', am: 'ባህል', ar: 'الثقافة', zh: '文化', fr: 'Culture', items: [
      ['culture', 'culture', 'Gadaa, food, dress and proverbs'], ['irreecha', 'irreecha', 'The festival of thanksgiving'],
      ['qubee', 'qubee', 'Learn to read Afaan Oromoo'], ['words', 'words', 'Phrasebook, lessons and quiz'], ['music', 'music', 'The Oromo music player'] ] },
    { id: 'practical', om: 'Tajaajila', en: 'Practical', am: 'አገልግሎት', ar: 'معلومات عملية', zh: '实用', fr: 'Pratique', items: [
      ['directory', 'directory', 'Hospitals, offices, hotels, banks'], ['tools', 'tools', 'Calendar, prayer times, birr'], ['my', 'my', 'Saved places, trip and lessons'],
      ['emergency', 'tools#emergency', 'Police, ambulance, fire'], ['contribute', 'contribute', 'Help fill the gaps'] ] }
  ];
  const PAGE_GROUP = { cities: 'explore', map: 'explore', visit: 'explore', tours: 'explore', events: 'explore', eessa: 'explore', plan: 'plan', travel: 'plan', ready: 'plan', cominghome: 'plan', apps: 'plan',
    culture: 'culture', irreecha: 'culture', qubee: 'culture', words: 'culture', music: 'culture', directory: 'practical', tools: 'practical', contribute: 'practical' };
  const gLabel = g => g[lang] || g.en;

  function drawHeader() {
    const host = document.getElementById('site-header');
    if (!host) return;
    const page = document.body.dataset.page || '';
    const savedCount = getSaved().length;
    // Mark: an odaa (sycamore) tree inside a ring, the emblem of Oromo gathering.
    const MARK = '<img src="assets/img/odaa-mark.png" width="39" height="34" alt="" decoding="async">';
    const SEARCH = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    const GLOBE = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

    const groupEl = g => {
      const id = 'nav-' + g.id;
      const current = PAGE_GROUP[page] === g.id;
      const btn = el('button', { class: 'nav-trigger' + (current ? ' current' : ''), type: 'button', 'aria-expanded': 'false', 'aria-controls': id, 'data-group': g.id }, [
        el('span', { class: 'nt-label', 'data-glabel': g.id, text: gLabel(g) }),
        el('span', { class: 'chev', 'aria-hidden': 'true' })
      ]);
      const panel = el('div', { class: 'nav-panel', id, role: 'region', 'aria-label': g.en }, [
        el('p', { class: 'np-title', 'data-glabel': g.id, text: gLabel(g) }),
        el('ul', { class: 'np-list' }, g.items.map(([key, href, desc]) => el('li', {}, [
          el('a', { href, class: 'np-link', 'aria-current': page === key ? 'page' : null }, [
            el('span', { class: 'np-name', 'data-i18n': 'nav.' + key, text: t('nav.' + key) }),
            el('span', { class: 'np-desc', text: desc })
          ])
        ])))
      ]);
      return el('div', { class: 'nav-group' + (current ? ' current' : '') }, [btn, panel]);
    };

    const ICONS = {
      home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
      explore: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
      map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
      plan: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
      more: '<path d="M4 7h16M4 12h16M4 17h16"/>'
    };
    const icon = n => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[n] + '</svg>';
    const cur = ALL_LANGS.find(x => x[0] === lang) || ALL_LANGS[1];

    const header = el('header', { class: 'site-header' }, [
      el('a', { class: 'skip-link', href: '#main', text: 'Skip to content' }),
      el('div', { class: 'wrap ab-row' }, [
        el('a', { class: 'logo', href: './', 'aria-label': 'oromiyaa.et home', html: '<span class="mark">' + MARK + '</span><span class="logo-word">oromiyaa<em>.et</em></span>' }),
        el('nav', { class: 'main-nav', id: 'main-nav', 'aria-label': 'Main' }, [
          el('div', { class: 'drawer-top' }, [
            el('a', { class: 'drawer-sos', href: 'tools#emergency' }, [el('span', { class: 'dot', 'aria-hidden': 'true' }), el('span', { 'data-em-summary': '', text: 'Emergency numbers' })])
          ]),
          ...GROUPS.map(groupEl)
        ]),
        el('div', { class: 'bar-tools' }, [
          el('a', { class: 'wx-chip', id: 'top-weather', href: 'city?c=finfinnee', hidden: true }),
          el('button', { class: 'search-trigger', type: 'button', 'aria-label': 'Search oromiyaa.et', 'aria-keyshortcuts': isMac ? 'Meta+K' : 'Control+K', onclick: () => openSearch() }, [
            el('span', { html: SEARCH }), el('span', { class: 'st-text', 'data-i18n': 'search', text: t('search') }), el('kbd', { class: 'st-kbd', text: isMac ? '⌘K' : 'Ctrl K' })
          ]),
          el('div', { class: 'lang-more-wrap' }, [
            el('button', { class: 'icon-btn lang-more', id: 'lang-more', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'lang-menu', 'aria-label': 'Language: ' + cur[3] }, [
              el('span', { class: 'globe', 'aria-hidden': 'true', html: GLOBE }), el('span', { class: 'lang-cur', id: 'lang-cur', text: cur[2] })
            ]),
            el('div', { class: 'lang-menu', id: 'lang-menu', hidden: true }, ALL_LANGS.map(([code, own, , en]) =>
              el('button', { class: 'lang-opt', type: 'button', 'data-lang': code }, [el('span', { lang: code, dir: RTL.includes(code) ? 'rtl' : null, text: own }), el('small', { lang: 'en', text: en })])))
          ]),
          el('a', { href: 'my', class: 'icon-btn saved-link', 'aria-label': 'My Oromiyaa: saved places and progress', title: 'My Oromiyaa' }, [
            el('span', { html: '<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>' }),
            el('span', { class: 'badge', id: 'saved-count', text: String(savedCount), hidden: savedCount ? null : true })
          ]),
          el('a', { class: 'sos-pill', href: 'tools#emergency', 'aria-label': 'Emergency numbers', 'data-em-label': '' }, [el('span', { class: 'dot', 'aria-hidden': 'true' }), 'SOS']),
          el('button', { class: 'icon-btn menu-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'main-nav', 'aria-label': 'Menu' }, [el('span', { html: icon('more') })])
        ])
      ])
    ]);
    host.replaceWith(header);
    { const m = document.querySelector('main'); if (m) { if (!m.id) m.id = 'main'; m.setAttribute('tabindex', '-1'); header.querySelector('.skip-link').href = '#' + m.id; } }

    // Phones: an app-style tab bar along the bottom. "More" opens the full menu.
    const TABS = [['home', './', 'tab.home', p => p === 'home'], ['explore', 'cities', 'tab.explore', p => ['cities', 'city', 'visit', 'tours', 'events', 'place'].includes(p)],
      ['map', 'map', 'nav.map', p => p === 'map'], ['plan', 'plan', 'tab.plan', p => PAGE_GROUP[p] === 'plan']];
    const moreTab = el('button', { class: 'tab', type: 'button', 'aria-controls': 'main-nav', 'aria-expanded': 'false' }, [el('span', { html: icon('more') }), el('span', { class: 'tab-l', 'data-i18n': 'nav.more', text: t('nav.more') })]);
    const tabbar = el('nav', { class: 'tabbar', 'aria-label': 'Quick links' }, TABS.map(([ic, href, key, on]) =>
      el('a', { class: 'tab', href, 'aria-current': on(page) ? 'page' : null }, [el('span', { html: icon(ic) }), el('span', { class: 'tab-l', 'data-i18n': key, text: t(key) })])).concat([moreTab]));
    document.body.append(tabbar);
    document.body.classList.add('has-tabbar');

    // Desktop: one panel open at a time, closes on Escape, outside click or leaving the menu.
    const triggers = [...header.querySelectorAll('.nav-trigger')];
    const closeAll = except => triggers.forEach(b => { if (b !== except) b.setAttribute('aria-expanded', 'false'); });
    triggers.forEach(b => b.addEventListener('click', () => { const open = b.getAttribute('aria-expanded') !== 'true'; closeAll(b); b.setAttribute('aria-expanded', String(open)); }));
    header.addEventListener('keydown', e => { if (e.key === 'Escape') { const lm = document.getElementById('lang-menu'); if (lm && !lm.hidden) { lm.hidden = true; const mb = document.getElementById('lang-more'); mb.setAttribute('aria-expanded', 'false'); mb.focus(); return; } const open = triggers.find(b => b.getAttribute('aria-expanded') === 'true'); closeAll(); if (open) open.focus(); } });
    document.addEventListener('click', e => { if (!header.contains(e.target) && !tabbar.contains(e.target)) closeAll(); });
    header.querySelectorAll('.nav-group').forEach(g => g.addEventListener('focusout', e => { if (!g.contains(e.relatedTarget) && !mq.matches) g.querySelector('.nav-trigger').setAttribute('aria-expanded', 'false'); }));

    // Phone and tablet: the menu button (or the More tab) opens a full-height sheet with every group open.
    const mq = window.matchMedia('(max-width: 1023px)');
    const menuBtn = header.querySelector('.menu-btn');
    const nav = header.querySelector('#main-nav');
    let opener = menuBtn;
    const setMenu = open => {
      [menuBtn, moreTab].forEach(b => b.setAttribute('aria-expanded', String(open)));
      nav.classList.toggle('open', open); document.body.classList.toggle('menu-open', open);
      if (open) { const first = nav.querySelector('a'); if (first) first.focus(); }
    };
    menuBtn.addEventListener('click', () => { opener = menuBtn; setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    moreTab.addEventListener('click', () => { opener = moreTab; setMenu(moreTab.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); opener.focus(); } });
    const sync = () => { if (!mq.matches) setMenu(false); };
    if (mq.addEventListener) mq.addEventListener('change', sync);

    // Small live weather chip for Finfinnee (wide screens only).
    weather(9.03, 38.74).then(w => {
      const chip = document.getElementById('top-weather'); if (!chip || !w || !w.current) return;
      const d = describeWeather(w.current.weather_code), tc = Math.round(w.current.temperature_2m);
      chip.replaceChildren(el('span', { html: d.svg(16) }), el('span', { text: tc + '°C Finfinnee' }));
      chip.setAttribute('aria-label', 'Weather in Finfinnee: ' + tc + ' degrees, ' + d.text);
      chip.hidden = false;
    }).catch(() => {});
  }

  /* Text built in code ("3 results", "In Jimma"): look up a template in the chosen language's file and fill it.
     tf('{n} results', { n: 3 }) gives "3 results" in English, or the draft translation when there is one. */
  function tf(key, vars) {
    const tpl = (lang !== 'en' && TR[lang] && TR[lang][key]) || key;
    return tpl.replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m));
  }

  /* ---------- Emergency numbers: one shared, sourced list (data/emergency.json) ----------
   * Header, footer, Tools, the city pages, the directory and search all read it, so a number changes in one place.
   * Elements can ask for it: [data-em-summary] gets "Police 991 · Ambulance 907 · Fire 939", [data-em-label] gets an
   * aria-label with the numbers, [data-emergency-cards] gets tap-to-call cards with their status. */
  let emLoading = null;
  function emergency() { return emLoading || (emLoading = loadJSON('data/emergency.json').then(d => d.services).catch(e => { emLoading = null; throw e; })); }
  const emName = x => (x.name && (x.name[lang] || x.name.en)) || x.id;
  const emMain = list => list.filter(x => ['police', 'ambulance', 'fire'].includes(x.id));
  function emStatus(x) {
    const st = (x.checks && x.checks.phone && x.checks.phone.status) || 'awaiting';
    return { verified: ['ok', tf('Verified')], source: ['src', tf('Source available')], conflict: ['conflict', tf('Sources disagree')], awaiting: ['tbc', tf('Awaiting verification')] }[st] || ['tbc', tf('Awaiting verification')];
  }
  function emCard(x, opts) {
    const [cls, label] = emStatus(x);
    return el('div', { class: 'em-card' }, [
      el('a', { class: 'emergency', href: 'tel:' + x.phone, 'aria-label': tf('Call {name}, {phone}', { name: emName(x), phone: x.phone }) }, [el('strong', { text: x.phone }), el('span', { text: emName(x) })]),
      el('p', { class: 'em-status' }, [el('span', { class: 'tbadge ' + cls, text: label }), x.coverage && x.coverage !== 'national' ? ' ' + tf('Where: {where}', { where: x.coverage }) : null]),
      opts && opts.notes && x.note ? el('p', { class: 'em-note', text: x.note }) : null
    ]);
  }
  function drawEmergency() {
    emergency().then(list => {
      const main = emMain(list);
      const summary = main.map(x => emName(x) + ' ' + x.phone).join(' · ');
      document.querySelectorAll('[data-em-summary]').forEach(n => { n.textContent = summary; });
      document.querySelectorAll('[data-em-label]').forEach(n => n.setAttribute('aria-label', tf('Emergency numbers') + ': ' + summary));
      document.querySelectorAll('[data-emergency-cards]').forEach(n => n.replaceChildren(...(n.dataset.emergencyCards === 'all' ? list : main).map(x => emCard(x, { notes: n.dataset.notes !== 'no' }))));
    }).catch(() => {
      document.querySelectorAll('[data-emergency-cards]').forEach(n => { if (!n.children.length) n.replaceChildren(el('p', { class: 'note', text: tf('The emergency numbers could not load. Check your connection.') })); });
    });
  }
  // A contact card (vCard) with the main numbers, so they work with no signal and no browser.
  function emergencyVcard() {
    return emergency().then(list => emMain(list).map(x => ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + emName(x) + ' (Ethiopia)', 'N:' + emName(x) + ' (Ethiopia);;;;', 'ORG:Emergency · oromiyaa.et', 'TEL;TYPE=VOICE:' + x.phone, x.note ? 'NOTE:' + x.note.replace(/[\r\n]+/g, ' ') : '', 'END:VCARD'].filter(Boolean).join('\r\n')).join('\r\n'));
  }
  document.addEventListener('DOMContentLoaded', () => { drawEmergency(); new MutationObserver(ms => { if (ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('[data-emergency-cards],[data-em-summary]') || n.querySelector('[data-emergency-cards],[data-em-summary]'))))) drawEmergency(); }).observe(document.body, { childList: true, subtree: true }); });

  /* ---------- Confirm before something can't be undone ----------
   * A real modal dialog: focus moves into it, Escape cancels, focus returns to where it was. Resolves true or false. */
  function confirmDialog(message, okLabel, detail) {
    return new Promise(resolve => {
      const back = document.activeElement;
      const done = v => { dlg.close(); dlg.remove(); if (back && back.focus) back.focus(); resolve(v); };
      const ok = el('button', { class: 'btn btn-red', type: 'button', onclick: () => done(true) }, [okLabel || 'Yes']);
      const cancel = el('button', { class: 'btn btn-line', type: 'button', onclick: () => done(false) }, ['Cancel']);
      const dlg = el('dialog', { class: 'confirm-dlg', 'aria-labelledby': 'confirm-h', 'aria-describedby': detail ? 'confirm-p' : null }, [
        el('h2', { id: 'confirm-h', text: message }),
        detail ? el('p', { id: 'confirm-p', text: detail }) : null,
        el('div', { class: 'confirm-row' }, [cancel, ok])
      ]);
      dlg.addEventListener('cancel', e => { e.preventDefault(); done(false); });
      document.body.append(dlg);
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      cancel.focus();
    });
  }

  /* ---------- Tabs ----------
   * Every [role=tablist] on the site behaves the same: one tab in the Tab order (the selected one), arrow keys move
   * between tabs (reversed in Arabic), Home and End jump, and moving selects. A tablist with data-panel="id"
   * labels that element as the tab panel. */
  function syncTabs() {
    document.querySelectorAll('[role="tablist"]').forEach(list => {
      const tabs = [...list.querySelectorAll('[role="tab"]')];
      if (!tabs.length) return;
      const sel = tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0];
      tabs.forEach(t => { t.tabIndex = t === sel ? 0 : -1; if (!t.id) t.id = 'tab-' + Math.random().toString(36).slice(2, 8); });
      const panel = list.dataset.panel && document.getElementById(list.dataset.panel);
      if (panel) { panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', sel.id); tabs.forEach(t => t.setAttribute('aria-controls', panel.id)); }
      list.querySelectorAll('li').forEach(li => li.setAttribute('role', 'presentation'));
    });
  }
  let tabTimer = 0;
  new MutationObserver(() => { cancelAnimationFrame(tabTimer); tabTimer = requestAnimationFrame(syncTabs); })
    .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
  document.addEventListener('keydown', e => {
    const tab = e.target.closest && e.target.closest('[role="tab"]');
    if (!tab) return;
    const list = tab.closest('[role="tablist"]');
    const tabs = [...list.querySelectorAll('[role="tab"]')].filter(t => !t.disabled);
    const rtl = getComputedStyle(list).direction === 'rtl';
    const i = tabs.indexOf(tab);
    let next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + (rtl && e.key === 'ArrowRight' ? -1 : 1) + tabs.length) % tabs.length];
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i + (rtl && e.key === 'ArrowLeft' ? 1 : -1) + tabs.length) % tabs.length];
    else if (e.key === 'Home') next = tabs[0];
    else if (e.key === 'End') next = tabs[tabs.length - 1];
    if (!next) return;
    e.preventDefault();
    const label = next.textContent;
    next.click();
    // The click may redraw the tabs; focus whichever tab now carries that label.
    requestAnimationFrame(() => { const again = [...list.querySelectorAll('[role="tab"]')].find(t => t.textContent === label) || next; again.focus(); });
  });

  /* ---------- Search palette (Ctrl/⌘ K or /) ----------
   * The palette code and the shared search engine (search-core.js) load only when someone opens it. */
  let paletteLoading = null;
  function openSearch(q) {
    if (window.OromiaPalette) return window.OromiaPalette.open(q);
    const add = src => new Promise((res, rej) => { if (document.querySelector('script[src^="' + src + '"]')) return res(); const s = document.createElement('script'); s.src = asset(src); s.onload = res; s.onerror = rej; document.head.append(s); });
    if (!paletteLoading) paletteLoading = add('assets/js/search-core.js').then(() => add('assets/js/palette.js'));
    paletteLoading.then(() => window.OromiaPalette.open(q)).catch(() => { location.href = 'search' + (q ? '?q=' + encodeURIComponent(q) : ''); });
  }
  document.addEventListener('keydown', e => {
    const typing = /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); openSearch(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); openSearch(); }
  });

  function drawFooter() {
    const host = document.getElementById('site-footer');
    if (!host) return;
    const col = (title, links) => el('div', { class: 'foot-col' }, [el('p', { class: 'foot-h', text: title }), el('ul', {}, links.map(([label, href, key]) => el('li', {}, [el('a', { href, 'data-i18n': key || null, text: key ? t(key) : label })])))]);
    const footer = el('footer', { class: 'site-footer' }, [
      el('div', { class: 'wrap foot-grid' }, [
        el('div', { class: 'foot-brand' }, [
          el('p', { class: 'foot-logo', html: 'oromiyaa<em>.et</em>' }),
          el('p', { 'data-i18n': 'footer.tag', text: t('footer.tag') }),
          el('a', { class: 'foot-sos', href: 'tools#emergency' }, [el('span', { 'data-em-summary': '', text: 'Emergency numbers' })])
        ]),
        ...GROUPS.map(g => col(g.en, g.items.map(([k, h]) => [k, h, 'nav.' + k]))),
        col('oromiyaa.et', [['My Oromiyaa', 'my'], ['About and privacy', 'about'], ['How we check our information', 'trust'], ['Search', 'search', 'search'], ['Report a change', 'contribute', 'footer.report']]),
        el('div', { class: 'foot-col' }, [el('p', { class: 'foot-h', text: 'Official' }), el('ul', {}, [
          ['Ethiopia e-Visa', 'https://www.evisa.gov.et'], ['National Bank of Ethiopia', 'https://nbe.gov.et'], ['Ethiopian Airlines', 'https://www.ethiopianairlines.com']
        ].map(([label, href]) => el('li', {}, [el('a', { href, target: '_blank', rel: 'noopener', text: label })])))])
      ]),
      el('div', { class: 'wrap foot-base' }, [el('span', { text: '© ' + new Date().getFullYear() + ' oromiyaa.et' }), el('span', { class: 'made-with', 'data-i18n': 'footer.made', text: t('footer.made') })])
    ]);
    host.replaceWith(footer);
  }

  // Labels written "Afaan Oromoo · English" (kickers, card labels, [data-bi]) show only the chosen language.
  // Oromoo shows the first part; English and Amharic show the English part.
  let TR = {}; // draft translations, loaded below
  const BI = '.kicker:not([data-nobi]), .bi, [data-bi]';
  function splitBi(node) {
    if (!node.dataset.biOm) {
      const txt = node.textContent;
      const i = txt.indexOf(' · ');
      if (i < 0 || node.children.length) return;
      node.dataset.biOm = txt.slice(0, i).trim();
      node.dataset.biEn = txt.slice(i + 3).trim();
    }
    node.textContent = lang === 'om' ? node.dataset.biOm : (lang !== 'en' && TR[lang] && TR[lang][node.dataset.biEn]) || node.dataset.biEn;
  }
  function applyBi(root) {
    if (root.nodeType !== 1) return;
    if (root.matches(BI)) splitBi(root);
    root.querySelectorAll(BI).forEach(splitBi);
  }
  new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(applyBi)))
    .observe(document.documentElement, { childList: true, subtree: true });


  /* ---------- Page text translations (drafts) ----------
   * data/i18n/<lang>.json maps exact English text to that language. Any text node on the page that
   * matches is swapped; everything else stays in English. A note says the wording is a draft for review. */
  const trNodes = new Map(); // text node -> original English
  const SKIP = 'script, style, svg, textarea, input, select, .ugc, .kicker:not([data-nobi]), .bi, [data-bi], [data-i18n], .lang-switch, .tr-note, .leaflet-container';
  function translateTree(root) {
    if (!root || (lang !== 'en' && !TR[lang] && !trNodes.size)) return 0;
    const dict = TR[lang] || {};
    let n = 0;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: t => (t.parentElement && t.parentElement.closest(SKIP)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const orig = trNodes.has(t) ? trNodes.get(t) : t.nodeValue;
      const key = orig.trim();
      if (!key) continue;
      const hit = lang !== 'en' && dict[key];
      if (hit) { if (!trNodes.has(t)) trNodes.set(t, orig); t.nodeValue = orig.replace(key, hit); n++; }
      else if (trNodes.has(t)) { t.nodeValue = orig; trNodes.delete(t); }
    }
    // Placeholders and screen-reader labels are translated too.
    root.querySelectorAll('[placeholder], [aria-label]').forEach(node => {
      ['placeholder', 'aria-label'].forEach(a => {
        if (!node.hasAttribute(a)) return;
        const key = 'tr' + (a === 'placeholder' ? 'Ph' : 'Al');
        const orig = node.dataset[key] || node.getAttribute(a);
        const hit = lang !== 'en' && dict[orig.trim()];
        if (hit) { node.dataset[key] = orig; node.setAttribute(a, hit); n++; }
        else if (node.dataset[key]) { node.setAttribute(a, node.dataset[key]); delete node.dataset[key]; }
      });
    });
    return n;
  }
  const TR_NOTE = {
    om: ['Hiikkaan kun qophii duraati; dubbattoota afaanichaatiin hin mirkanoofne. ', 'Fooyyessuuf gargaari'],
    am: ['ይህ ትርጉም ረቂቅ ነው፤ በአፍ መፍቻ ተናጋሪዎች ገና አልተገመገመም። ', 'ለማሻሻል ያግዙ'],
    ar: ['هذه الترجمة مسودة، ولم يراجعها متحدثون أصليون بعد. بعض النصوص ما زالت بالإنجليزية. ', 'ساعد في تحسينها'],
    zh: ['此译文为草稿，尚未经母语人士审校，部分内容仍为英文。', '帮助改进'],
    fr: ['Cette traduction est un brouillon, pas encore relu par des locuteurs natifs. Certains textes restent en anglais. ', 'Aidez à l’améliorer']
  };
  function trNote() {
    const main = document.querySelector('main');
    if (!main) return;
    let note = main.querySelector('.tr-note');
    if (lang === 'en' || !TR[lang]) { if (note) note.remove(); return; }
    const [txt, link] = TR_NOTE[lang] || TR_NOTE.am;
    const fresh = el('p', { class: 'tr-note', role: 'note' }, [txt, el('a', { href: 'contribute?type=translation', text: link })]);
    note ? note.replaceWith(fresh) : main.prepend(fresh);
  }
  let trTimer = 0;
  function translatePage() { clearTimeout(trTimer); trTimer = setTimeout(() => { document.querySelectorAll('.site-header, main, .guide-foot, .fb-card, .site-footer, .palette, .confirm-dlg, .tabbar').forEach(translateTree); trNote(); }, 30); }
  /* Only the chosen language's file is downloaded (data/i18n/<lang>.json); English needs none. */
  const trLoading = {};
  function loadTr(l) {
    if (l === 'en' || TR[l]) return Promise.resolve(TR[l]);
    return trLoading[l] || (trLoading[l] = fetch('data/i18n/' + l + '.json')
      .then(r => { if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) throw new Error('missing'); return r.json(); })
      .then(d => { delete d._howto; TR[l] = d; return d; })
      .catch(() => { delete trLoading[l]; return null; }));
  }
  let trWatching = false;
  function watchTr() {
    if (trWatching) return;
    trWatching = true;
    new MutationObserver(list => { if (list.some(m => m.addedNodes.length && !(m.addedNodes[0].classList && m.addedNodes[0].classList.contains('tr-note')))) translatePage(); })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (lang !== 'en') loadTr(lang).then(() => { applyBi(document.body); translatePage(); watchTr(); });

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL.includes(lang) ? 'rtl' : 'ltr';
    const cl = ALL_LANGS.find(x => x[0] === lang), cur = document.getElementById('lang-cur'), more = document.getElementById('lang-more');
    if (cur && cl) cur.textContent = cl[2];
    if (more && cl) more.setAttribute('aria-label', 'Language: ' + cl[3]);
    applyBi(document.body);
    document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-glabel]').forEach(n => { const g = GROUPS.find(x => x.id === n.dataset.glabel); if (g) n.textContent = gLabel(g); });
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    listeners.forEach(fn => fn(lang));
    if (emLoading) drawEmergency();
    translatePage();
  }

  function setLang(next) {
    if (!LANGS.includes(next)) return;
    lang = next;
    store.set('oromia.lang', next);
    applyLang();
    if (next !== 'en') loadTr(next).then(() => { if (lang === next) { applyBi(document.body); translatePage(); watchTr(); } });
  }

  document.addEventListener('click', e => {
    const menu = document.getElementById('lang-menu'), more = document.getElementById('lang-more');
    const b = e.target.closest('[data-lang]');
    if (b) setLang(b.dataset.lang);
    if (menu && more) {
      const open = e.target.closest('#lang-more') ? menu.hidden : false;
      if (open || !e.target.closest('#lang-menu') || b) { menu.hidden = !open; more.setAttribute('aria-expanded', String(open)); }
      if (open) { const first = menu.querySelector('[aria-pressed="true"]') || menu.querySelector('button'); if (first) first.focus(); }
      else if (b && menu.contains(b)) more.focus();
    }
  });

  /* ---------- Saved places and cities ---------- */
  function getSaved() { return store.get('oromia.saved', []); }
  function isSaved(type, id) { return getSaved().some(s => s.type === type && s.id === id); }
  function toggleSaved(type, id, name) {
    let list = getSaved();
    list = isSaved(type, id) ? list.filter(s => !(s.type === type && s.id === id)) : list.concat([{ type, id, name }]);
    store.set('oromia.saved', list);
    const badge = document.getElementById('saved-count');
    if (badge) { badge.textContent = String(list.length); badge.hidden = !list.length; }
    return isSaved(type, id);
  }
  function saveButton(type, id, name) {
    const btn = el('button', { class: 'btn btn-line save-btn' });
    const paint = () => {
      const on = isSaved(type, id);
      btn.setAttribute('aria-pressed', String(on));
      btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.4-9.3-9C1.2 8.9 3 5 6.6 5c2.1 0 3.6 1.2 5.4 3.2C13.8 6.2 15.3 5 17.4 5 21 5 22.8 8.9 21.3 12 19 16.6 12 21 12 21z" fill="' + (on ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2"/></svg>';
      btn.append(on ? t('saved') : t('save'));
    };
    btn.addEventListener('click', () => { toggleSaved(type, id, name); paint(); });
    paint();
    return btn;
  }

  /* ---------- Live weather (Open-Meteo, free, no key) ---------- */
  const WEATHER = [[0, 'Clear', 'sun'], [1, 'Mostly clear', 'partly'], [2, 'Partly cloudy', 'partly'], [3, 'Cloudy', 'cloud'], [45, 'Fog', 'fog'], [48, 'Fog', 'fog'],
    [51, 'Drizzle', 'rain'], [53, 'Drizzle', 'rain'], [55, 'Drizzle', 'rain'], [61, 'Light rain', 'rain'], [63, 'Rain', 'rain'], [65, 'Heavy rain', 'rain'],
    [80, 'Showers', 'rain'], [81, 'Showers', 'rain'], [82, 'Heavy showers', 'rain'], [95, 'Thunderstorm', 'storm'], [96, 'Thunderstorm', 'storm'], [99, 'Thunderstorm', 'storm']];
  const ICONS = {
    sun: '<circle cx="12" cy="12" r="4.5" fill="#F2B544"/><g stroke="#F2B544" stroke-width="2" stroke-linecap="round"><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g>',
    partly: '<circle cx="9" cy="9" r="4" fill="#F2B544"/><path d="M8 19h9.5a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.5A2.8 2.8 0 0 0 8 19z" fill="#A9A091"/>',
    cloud: '<path d="M6.5 19h11a4 4 0 0 0 .3-8 6 6 0 0 0-11.5 1.8A3.1 3.1 0 0 0 6.5 19z" fill="#8A928B"/>',
    rain: '<path d="M6.5 15h11a4 4 0 0 0 .3-8 6 6 0 0 0-11.5 1.8A3.1 3.1 0 0 0 6.5 15z" fill="#8E8676"/><g stroke="#6FA8DC" stroke-width="2" stroke-linecap="round"><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></g>',
    storm: '<path d="M6.5 14h11a4 4 0 0 0 .3-8 6 6 0 0 0-11.5 1.8A3.1 3.1 0 0 0 6.5 14z" fill="#9C958A"/><path d="M12 14l-2.5 4.5h3L11 23l4.5-6h-3l1.5-3z" fill="#F2B544"/>',
    fog: '<g stroke="#8A928B" stroke-width="2" stroke-linecap="round"><path d="M4 9h16M3 13h18M5 17h14"/></g>'
  };
  function describeWeather(code) {
    const w = WEATHER.find(x => x[0] === code) || WEATHER.filter(x => x[0] <= code).pop() || WEATHER[0];
    return { text: w[1], kind: w[2], svg: (size) => '<svg width="' + (size || 24) + '" height="' + (size || 24) + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[w[2]] + '</svg>' };
  }
  /* Run fn once el comes within ~400px of the screen (or straight away without IntersectionObserver). */
  function whenNear(node, fn, margin) {
    if (!node) return;
    if (!('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: (margin || 400) + 'px 0px' });
    io.observe(node);
  }

  /* Weather for several places in one request (Open-Meteo accepts lists of coordinates). Cached 30 minutes. */
  async function weatherMany(points) {
    const out = new Array(points.length), need = [];
    points.forEach((p, i) => {
      const c = store.get('oromia.wx.' + p.lat + ',' + p.lon, null);
      if (c && Date.now() - c.at < 30 * 60 * 1000) out[i] = c.data; else need.push(i);
    });
    if (need.length) {
      const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + need.map(i => points[i].lat).join(',') + '&longitude=' + need.map(i => points[i].lon).join(',') +
        '&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Africa%2FAddis_Ababa&forecast_days=5';
      const res = await fetch(url);
      if (!res.ok) throw new Error('weather ' + res.status);
      let data = await res.json();
      if (!Array.isArray(data)) data = [data];
      need.forEach((i, k) => { out[i] = data[k]; store.set('oromia.wx.' + points[i].lat + ',' + points[i].lon, { at: Date.now(), data: data[k] }); });
    }
    return out;
  }

  async function weather(lat, lon) {
    const key = 'oromia.wx.' + lat + ',' + lon;
    const cached = store.get(key, null);
    if (cached && Date.now() - cached.at < 30 * 60 * 1000) return cached.data;
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Africa%2FAddis_Ababa&forecast_days=5';
    const res = await fetch(url);
    if (!res.ok) throw new Error('weather ' + res.status);
    const data = await res.json();
    store.set(key, { at: Date.now(), data });
    return data;
  }

  /* ---------- Ethiopian calendar and time ---------- */
  const ET_EPOCH = 1724221; // Julian day number of 1 Meskerem, year 1 (Amete Mihret)
  const g2jdn = (y, m, d) => { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; };
  const jdn2g = j => { const a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4), d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153); return [100 * b + d - 4800 + Math.floor(m / 10), m + 3 - 12 * Math.floor(m / 10), e - Math.floor((153 * m + 2) / 5) + 1]; };
  const e2jdn = (y, m, d) => ET_EPOCH - 1 + 365 * (y - 1) + Math.floor(y / 4) + 30 * (m - 1) + d;
  const jdn2e = j => { const y = Math.floor((4 * (j - ET_EPOCH) + 1463) / 1461); const m = Math.floor((j - e2jdn(y, 1, 1)) / 30) + 1; return [y, m, j + 1 - e2jdn(y, m, 1)]; };
  const ET_MONTHS = {
    om: ['Fulbaana', 'Onkololeessa', 'Sadaasa', 'Muddee', 'Amajjii', 'Guraandhala', 'Bitootessa', 'Ebla', 'Caamsaa', 'Waxabajjii', 'Adoolessa', 'Hagayya', 'Qaammee'],
    am: ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'],
    ar: ['مسكرم', 'تقمت', 'هدار', 'تاهساس', 'تير', 'يكاتيت', 'مجابيت', 'ميازيا', 'جنبوت', 'سني', 'حملي', 'نهاسي', 'باجمي'],
    fr: ['Mäskäräm', 'Teqemt', 'Hedar', 'Tahsas', 'Ter', 'Yäkatit', 'Mägabit', 'Miyazya', 'Guenbot', 'Säné', 'Hamlé', 'Nähasé', 'Pagumé'],
    en: ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miyazya', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume']
  };
  const ethiopian = {
    fromGregorian: (y, m, d) => jdn2e(g2jdn(y, m, d)),
    toGregorian: (y, m, d) => jdn2g(e2jdn(y, m, d)),
    monthName: (m, l) => (ET_MONTHS[l || lang] || ET_MONTHS.en)[m - 1],
    months: l => ET_MONTHS[l || lang] || ET_MONTHS.en,
    // Ethiopian clock: the day starts at 6 in the morning, so 7:00 is 1 o'clock of the day.
    // Ethiopia is always UTC+3, wherever the visitor is.
    now() { const d = new Date(Date.now() + 3 * 3600 * 1000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes() }; },
    today() { const n = this.now(); return jdn2e(g2jdn(n.y, n.m, n.d)); },
    time() {
      const n = this.now(), h = n.h, m = n.min;
      const eh = ((h + 6) % 12) || 12;
      const part = h >= 6 && h < 18 ? { en: 'of the day', om: 'guyyaa', am: 'ቀን' } : { en: 'of the night', om: 'halkan', am: 'ሌሊት' };
      return { hour: eh, minute: m, part };
    }
  };

  /* ---------- Small helpers ---------- */
  const fmtDate = iso => { const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function watchReveals(root) {
    const nodes = (root || document).querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) { nodes.forEach(n => n.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      e.target.dispatchEvent(new CustomEvent('revealed'));
      io.unobserve(e.target);
    }), { threshold: 0.12 });
    nodes.forEach(n => io.observe(n));
  }

  // A thumbnail that fails to load leaves its frame empty (with its own background) instead of a broken-image icon.
  document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG') { t.classList.add('img-missing'); t.removeAttribute('src'); } }, true);

  document.addEventListener('DOMContentLoaded', () => {
    drawHeader();
    drawFooter();
    // Visitor feedback (beta weeks): loaded after the page is ready so it never slows it down.
    setTimeout(() => { const f = document.createElement('script'); f.src = asset('assets/js/feedback.js'); f.defer = true; document.head.append(f); }, 1200);
    guideFooter();
    applyLang();
    watchReveals();
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }


  /* ---------- Photos ----------
   * An item can carry its own photo: { "photo": { "src": "...", "credit": "Visit Oromia", "licence": "", "link": "" } }.
   * Otherwise, if it has a "wiki" title, we use that Wikipedia article's lead image, but only when the file is on
   * Wikimedia Commons (freely licensed), and we show its author and licence from Commons. Cached for a week. */
  const stripTags = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').trim(); };
  async function photo(item) {
    if (!item) return null;
    if (item.photo && item.photo.src) return item.photo;
    if (!item.wiki) return null;
    const key = 'oromia.photo.' + item.wiki;
    const hit = store.get(key, null);
    if (hit && Date.now() - hit.at < 7 * 864e5) return hit.v;
    try {
      const sum = await (await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(item.wiki.replace(/ /g, '_')))).json();
      const orig = sum.originalimage && sum.originalimage.source;
      let v = null;
      if (orig && orig.includes('/wikipedia/commons/')) {
        const file = decodeURIComponent(orig.split('/').pop());
        const api = 'https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata|url&iiurlwidth=1600&format=json&origin=*&titles=File:' + encodeURIComponent(file);
        const pages = (await (await fetch(api)).json()).query.pages;
        const info = Object.values(pages)[0].imageinfo[0];
        const m = info.extmetadata || {};
        v = {
          src: info.thumburl || orig,
          credit: stripTags(m.Artist && m.Artist.value) || 'Wikimedia Commons',
          licence: (m.LicenseShortName && m.LicenseShortName.value) || '',
          link: info.descriptionurl || ''
        };
      }
      store.set(key, { at: Date.now(), v });
      return v;
    } catch (e) { return null; }
  }
  /* Put a photo behind a hero box and add a small credit line. */
  async function heroPhoto(box, item, shade) {
    const ph = await photo(item);
    if (!ph) return false;
    const img = new Image();
    img.onload = () => {
      box.style.backgroundImage = 'linear-gradient(180deg, rgba(0,0,0,.08), ' + (shade || 'rgba(0,0,0,.62)') + '), url("' + ph.src.replace(/"/g, '%22') + '")';
      box.style.backgroundSize = 'cover'; box.style.backgroundPosition = 'center';
      box.classList.add('has-photo');
      const credit = el('p', { class: 'photo-credit' }, ['Photo: ', ph.link ? el('a', { href: ph.link, target: '_blank', rel: 'noopener', text: ph.credit }) : ph.credit, ph.licence ? ' · ' + ph.licence : '']);
      box.append(credit);
    };
    img.src = ph.src;
    return true;
  }


  /* ---------- Audio ----------
   * A play button for any item with an "audio" file (e.g. "assets/audio/akkam.mp3", recorded by a native speaker).
   * Without a file there is no button: we never use a machine voice for Afaan Oromoo. */
  let playing = null;
  function audioButton(src, label) {
    if (!src) return null;
    const b = el('button', { class: 'play-btn', type: 'button', 'aria-label': 'Listen: ' + label, html: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>' });
    b.addEventListener('click', ev => {
      ev.stopPropagation();
      if (playing) { playing.pause(); playing = null; }
      const a = new Audio(src); playing = a;
      b.classList.add('on'); a.addEventListener('ended', () => b.classList.remove('on')); a.addEventListener('error', () => b.classList.remove('on'));
      a.play().catch(() => b.classList.remove('on'));
    });
    return b;
  }


  /* ---------- App download links ----------
   * appStrip(['ride','feres']) gives a row of apps from data/apps.json with Google Play / App Store links,
   * the store for this phone first. Used on Getting around, Coming home, city pages and the checklist. */
  let appsPromise = null;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(navigator.userAgent);
  function getApps() { return appsPromise || (appsPromise = loadJSON('data/apps.json')); }
  const PLAY_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 2.8v18.4c0 .5.5.8 1 .6l15.6-8.9c.5-.3.5-.9 0-1.2L5 2.2c-.5-.2-1 .1-1 .6z" fill="currentColor"/></svg>';
  const APPLE_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.8-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.1-1.2 2.9-2.4.9-1.3 1.3-2.6 1.3-2.7 0 0-2.4-.9-2.4-4.1zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z" fill="currentColor"/></svg>';
  /* Each app's own icon, read when the page opens from its App Store listing (Apple's public lookup,
   * one request for all apps, remembered for a week). Nothing is copied into this site. The initials show
   * first and stay if the lookup fails or the app has no App Store listing; an "icon" link in data/apps.json wins. */
  const ICON_KEY = 'oromia.appIcons.v1';
  let iconsPromise = null;
  const appleId = a => { const m = (a.ios || '').match(/id(\d+)/); return m ? m[1] : null; };
  function appIcons() {
    if (iconsPromise) return iconsPromise;
    const cached = store.get(ICON_KEY, null);
    if (cached && cached.icons && Date.now() - cached.t < 7 * 864e5) return (iconsPromise = Promise.resolve(cached.icons));
    iconsPromise = getApps().then(d => new Promise(resolve => {
      const ids = d.apps.map(appleId).filter(Boolean);
      if (!ids.length) return resolve({});
      const cb = 'oromiaAppIcons' + Date.now(), tag = document.createElement('script');
      let settled = false;
      const done = icons => { if (settled) return; settled = true; try { delete window[cb]; } catch (e) { window[cb] = undefined; } tag.remove(); resolve(icons); };
      window[cb] = data => {
        const icons = {};
        ((data && data.results) || []).forEach(r => { const u = r.artworkUrl512 || r.artworkUrl100; if (r.trackId && u) icons[r.trackId] = u.replace(/\/\d+x\d+bb\.(jpg|png)$/, '/128x128bb.$1'); });
        if (Object.keys(icons).length) store.set(ICON_KEY, { t: Date.now(), icons });
        done(icons);
      };
      tag.onerror = () => done({});
      setTimeout(() => done({}), 8000);
      tag.src = 'https://itunes.apple.com/lookup?id=' + ids.join(',') + '&entity=software&callback=' + cb;
      document.head.append(tag);
    })).catch(() => ({}));
    return iconsPromise;
  }
  function putIcon(tile, src) {
    const img = el('img', { src, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', decoding: 'async' });
    img.addEventListener('error', () => { img.remove(); tile.classList.remove('has-img'); });
    img.addEventListener('load', () => tile.classList.add('has-img'));
    tile.prepend(img);
  }
  function appTile(a, cats) {
    const c = cats && cats[a.cat];
    const tile = el('span', { class: 'app-icon mono', style: '--c:' + (c ? c.color : '#3D453F'), 'aria-hidden': 'true' }, [el('span', { class: 'mono-t', text: a.mono || a.name[0] })]);
    if (a.icon) putIcon(tile, a.icon);
    else if (appleId(a)) appIcons().then(icons => { const u = icons[appleId(a)]; if (u) putIcon(tile, u); });
    return tile;
  }
  function appStrip(ids, opts) {
    opts = opts || {};
    const box = el('div', { class: 'app-strip' + (opts.compact ? ' compact' : '') });
    getApps().then(d => {
      const cats = {}; d.categories.forEach(c => { cats[c.id] = c; });
      const list = ids.map(id => d.apps.find(a => a.id === id)).filter(Boolean);
      box.replaceChildren(...list.map(a => {
        const links = [];
        // On a phone there is one button, named after that phone's store; on a computer, one per phone type.
        const phone = isIOS || isAndroid;
        const gp = a.android && el('a', { class: 'mini-store', href: a.android, target: '_blank', rel: 'noopener', 'aria-label': a.name + ' on Google Play', html: PLAY_SVG + '<span>' + (phone ? 'Google Play' : 'Android') + '</span>' });
        const as = a.ios && el('a', { class: 'mini-store', href: a.ios, target: '_blank', rel: 'noopener', 'aria-label': a.name + ' on the App Store', html: APPLE_SVG + '<span>' + (phone ? 'App Store' : 'iPhone') + '</span>' });
        // On a phone, show only that phone's store (the other one is no use there); fall back to the other if missing.
        if (isIOS) { if (as) links.push(as); else if (gp) links.push(gp); }
        else if (isAndroid) { if (gp) links.push(gp); else if (as) links.push(as); }
        else { if (gp) links.push(gp); if (as) links.push(as); }
        return el('div', { class: 'strip-app' }, [
          appTile(a, cats),
          el('div', { class: 'strip-body' }, [el('a', { class: 'strip-name', href: 'apps#app-' + a.id, text: a.name }), el('div', { class: 'strip-links' }, links)])
        ]);
      }));
    }).catch(() => box.remove());
    return box;
  }


  /* ---------- "Tell us" links ----------
   * tellUs({ type, item, missing, page }) gives a small link to the Contribute page, pre-filled with
   * exactly what is missing, so people help right where the gap is. */
  // Sends answers to a Google Form in the background (no account, no new tab). 'link' is the form's pre-filled link;
  // its entry ids, in order, receive the values. Returns null if the link is missing or not a Google pre-filled link.
  function googleForm(link) {
    if (!link) return null;
    try {
      const u = new URL(link);
      const ids = [...u.searchParams.keys()].filter(k => /^entry\.\d+$/.test(k));
      if (!ids.length) return null;
      const action = u.origin + u.pathname.replace(/\/viewform$/, '/formResponse');
      return values => {
        const body = new URLSearchParams();
        values.forEach((v, i) => { if (ids[i] && v != null && v !== '') body.append(ids[i], String(v).slice(0, 20000)); });
        return fetch(action, { method: 'POST', mode: 'no-cors', body }).then(() => true, () => false);
      };
    } catch (e) { return null; }
  }

  function tellHref(o) {
    const q = new URLSearchParams();
    Object.entries(o || {}).forEach(([k, v]) => { if (v) q.set(k, v); });
    if (!q.has('page')) q.set('page', location.pathname.split('/').pop() + location.search);
    return 'contribute?' + q.toString();
  }
  function tellUs(o, label) {
    return el('a', { class: 'tell-us', href: tellHref(o), title: 'Know this? Tell us' }, [el('span', { 'aria-hidden': 'true', text: '＋ ' }), label || 'Know this? Tell us']);
  }


  /* ---------- Essentials: the ten practical guides, read in order ----------
   * Each guide page ends with where you are in the series, the previous and next guide,
   * a "was this useful?" question and a way to report a mistake. */
  const ESSENTIALS = [
    ['Getting around', 'travel', 'Flights, coaches, the train, ride apps and minibuses'],
    ['Apps to download', 'apps', 'Mobile money, banks, rides and delivery, with links'],
    ['Get ready', 'ready', 'Visa, SIM, money and safety: the checklist'],
    ['Coming home', 'coming-home', 'Yellow Card, money and your home zone, for the diaspora'],
    ['Directory', 'directory', 'Hospitals, offices, hotels, banks and universities'],
    ['Emergency numbers', 'tools#emergency', 'Police, ambulance, fire, and what to do'],
    ['Calendar and time', 'tools', 'Ethiopian date and time, prayer times, birr converter'],
    ['Phrasebook', 'words', 'Words that open every door, with a quiz'],
    ['Festivals and holidays', 'events', 'Every holiday this year, with countdowns'],
    ['Irreecha', 'irreecha', 'What happens, what to bring, how to take part']
  ];
  function guideFooter() {
    const file = location.pathname.split('/').pop().replace(/\.html$/, '').replace(/^index$/, '') || './';
    const i = ESSENTIALS.findIndex(e => e[1] === file);
    const main = document.querySelector('main');
    if (i < 0 || !main || document.querySelector('.guide-foot')) return;
    const prev = ESSENTIALS[i - 1], next = ESSENTIALS[i + 1];
    const key = 'oromia.useful.' + file;
    const voted = store.get(key, '');
    const ask = el('div', { class: 'gf-useful', 'aria-live': 'polite' });
    const drawAsk = v => {
      if (v) { ask.replaceChildren(...[el('p', { class: 'gf-thanks', text: v === 'yes' ? 'Galatoomi! Glad it helped.' : 'Thanks for telling us. What was missing?' }), v === 'no' ? el('a', { class: 'btn btn-line', href: tellHref({ type: 'error', item: ESSENTIALS[i][0], missing: 'This guide did not help' }), text: 'Tell us what to fix' }) : null].filter(Boolean)); return; }
      ask.replaceChildren(el('p', { text: 'Was this guide useful?' }), el('div', { class: 'row' }, ['yes', 'no'].map(v2 => el('button', { class: 'btn btn-line gf-vote', type: 'button', onclick: () => { store.set(key, v2); drawAsk(v2); window.dispatchEvent(new CustomEvent('oromia:helpful', { detail: { vote: v2, page: file } })); } }, [v2 === 'yes' ? '👍 Yes' : '👎 Not really']))));
    };
    drawAsk(voted);
    const nav = (e, dir) => e ? el('a', { class: 'gf-link ' + dir, href: e[1] }, [el('small', { text: dir === 'prev' ? '← Previous' : 'Next →' }), el('strong', { text: e[0] })]) : el('span');
    main.after(el('aside', { class: 'guide-foot', 'aria-label': 'More essentials' }, [el('div', { class: 'wrap' }, [
      el('div', { class: 'gf-top' }, [
        el('a', { class: 'gf-progress', href: './#essentials' }, [el('strong', { text: (i + 1) + ' of ' + ESSENTIALS.length }), ' essentials']),
        el('a', { class: 'tell-us', href: tellHref({ type: 'error', item: ESSENTIALS[i][0] }) }, ['Notice something wrong? Tell us'])
      ]),
      ask,
      el('nav', { class: 'gf-nav', 'aria-label': 'Previous and next guide' }, [nav(prev, 'prev'), nav(next, 'next')])
    ])]));
  }

  window.Oromia = {
    get lang() { return lang; },
    t, setLang, loadJSON, el, pick, store, fmtDate, reduceMotion, watchReveals,
    loadAllTranslations: () => Promise.all(['om', 'am', 'ar', 'zh', 'fr'].map(l => loadJSON('data/i18n/' + l + '.json').then(d => { const c = { ...d }; delete c._howto; return [l, c]; }))).then(list => Object.fromEntries(list)),
    confirm: confirmDialog, tf, emergency, emergencyVcard, emName,
    getSaved, isSaved, toggleSaved, saveButton, weather, weatherMany, whenNear, describeWeather, ethiopian, photo, heroPhoto, audioButton, openSearch, appStrip, appTile, getApps, tellUs, tellHref, googleForm, ESSENTIALS,
    onLang(fn) { listeners.push(fn); }
  };
})();
