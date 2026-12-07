/* Apps to download: every app people need in Oromia, by category, with store links for their phone,
 * a starter pack, and ticks for what you have installed (kept on this device). */
(function () {
  const O = window.Oromia;
  const { el } = O;
  const HAVE = 'oromia.appsHave';
  const ua = navigator.userAgent || '';
  const device = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'both';
  let data, cats = {}, state = { cat: 'all', who: 'all', q: '' };

  const have = () => O.store.get(HAVE, []);
  const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 2.8v18.4c0 .5.5.8 1 .6l15.6-8.9c.5-.3.5-.9 0-1.2L5 2.2c-.5-.2-1 .1-1 .6z" fill="currentColor"/></svg>';
  const APPLE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.8-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.1-1.2 2.9-2.4.9-1.3 1.3-2.6 1.3-2.7 0 0-2.4-.9-2.4-4.1zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z" fill="currentColor"/></svg>';

  function tile(a) {
    const c = cats[a.cat] || { color: '#3D453F' };
    if (a.icon) return el('img', { class: 'app-icon', src: a.icon, alt: '', width: '64', height: '64' });
    return el('span', { class: 'app-icon mono', style: '--c:' + c.color, 'aria-hidden': 'true' }, [el('span', { text: a.mono || a.name[0] })]);
  }

  function storeButtons(a) {
    const b = [];
    const android = a.android && el('a', { class: 'store', href: a.android, target: '_blank', rel: 'noopener', html: PLAY + '<span><small>Get it on</small>Google Play</span>', 'aria-label': a.name + ' on Google Play' });
    const ios = a.ios && el('a', { class: 'store', href: a.ios, target: '_blank', rel: 'noopener', html: APPLE + '<span><small>Download on the</small>App Store</span>', 'aria-label': a.name + ' on the App Store' });
    if (device === 'ios') { if (ios) b.push(ios); if (android) b.push(android); }
    else { if (android) b.push(android); if (ios) b.push(ios); }
    if (!a.ios && a.android) b.push(el('span', { class: 'note store-note', text: 'Android only for now' }));
    return b;
  }

  function card(a) {
    const mine = have().includes(a.id);
    const c = cats[a.cat] || {};
    return el('article', { class: 'app' + (mine ? ' got' : ''), id: 'app-' + a.id }, [
      el('div', { class: 'app-top' }, [
        tile(a),
        el('div', { class: 'app-name' }, [
          el('h3', { text: a.name }),
          el('p', { class: 'app-by', text: a.by }),
          el('span', { class: 'app-cat', style: '--c:' + (c.color || '#3D453F'), text: c.en || '' })
        ]),
        el('label', { class: 'got-it', title: 'I have this app' }, [
          el('input', { type: 'checkbox', checked: mine ? true : null, onchange: e => { const h = have().filter(x => x !== a.id); if (e.target.checked) h.push(a.id); O.store.set(HAVE, h); render(); } }),
          el('span', { text: mine ? 'Installed' : 'Got it?' })
        ])
      ]),
      el('p', { class: 'app-what', text: a.what }),
      el('div', { class: 'stores' }, storeButtons(a))
    ]);
  }


  /* ---------- I want to… ---------- */
  const TASKS = [
    ['ride', 'Get a ride', 'M5 17h14l-1.6-5.2A2 2 0 0 0 15.5 10.4h-7a2 2 0 0 0-1.9 1.4zM7 17v2M17 17v2M7.5 14h.01M16.5 14h.01', ['ride', 'feres', 'yango'], 'The fare is shown before you book. Check the plate and driver’s name before you get in.'],
    ['pay', 'Pay in a shop', 'M3 7h18v10H3zM3 10h18M7 14h3', ['telebirr', 'mpesa', 'cbebirr'], 'Most shops show a telebirr or M-PESA QR code at the till. Scan it, check the name, then pay.'],
    ['home', 'Send money home', 'M4 11l8-6 8 6M6 10v9h12v-9M12 19v-5', ['telebirr-remit', 'coop', 'oroodigital'], 'From abroad, send to a family member’s telebirr wallet or bank account through official channels only.'],
    ['food', 'Order food', 'M6 3v8M9 3v8M6 7h3M7.5 11v10M15 3c-2 2-2 6 0 8v10', ['beu', 'deliveraddis', 'zmall'], 'Delivery covers most of Finfinnee. Pay by mobile money or cash on arrival.'],
    ['bus', 'Book a coach', 'M5 4h14v12H5zM5 11h14M8 19v-3M16 19v-3M8 14h.01M16 14h.01', ['mengedegna', 'guzo'], 'Coaches leave at dawn and don’t run at night. Book a day ahead.'],
    ['fly', 'Catch a flight', 'M2 16l20-6-3-2-7 2-5-5-2 1 3 5-4 1-2-2-1 1z', ['ethiopian'], 'Check in on the app and keep your boarding pass on the phone. Domestic flights reach Jimma, Robe and Nekemte.'],
    ['train', 'Take the train', 'M7 3h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 10h14M8 21l2-4M16 21l-2-4', ['edr'], 'The Ethio-Djibouti train leaves Furi-Lebu for Bishooftuu, Adama and Dire Dawa. Bring your passport.'],
    ['data', 'Top up data', 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01', ['myethiotel', 'mpesa', 'telebirr'], 'Buy a data bundle in the app: far cheaper than paying by the megabyte.'],
    ['map', 'Find my way offline', 'M9 4l6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14', ['maps'], 'In Google Maps, search Oromia, tap your profile, then Offline maps, and download the area before you leave Wi-Fi.'],
    ['talk', 'Read a sign or chat', 'M4 5h16v11H8l-4 4zM8 9h8M8 12h5', ['translate', 'telegram', 'whatsapp'], 'Translate works with Afaan Oromoo and Amharic, including through your camera. Most businesses answer on Telegram.']
  ];
  function taskPicker() {
    let pick = O.store.get('oromia.appTask', 'ride');
    if (!TASKS.some(t => t[0] === pick)) pick = 'ride';
    const grid = el('div', { class: 'tasks', role: 'tablist', 'aria-label': 'What do you want to do?' });
    const out = el('div', { class: 'task-answer', 'aria-live': 'polite' });
    const paint = () => {
      O.store.set('oromia.appTask', pick);
      grid.replaceChildren(...TASKS.map(([id, label, path]) => el('button', { class: 'task', role: 'tab', 'aria-selected': String(id === pick), onclick: () => { pick = id; paint(); } }, [
        el('span', { class: 'task-ico', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="28" height="28"><path d="' + path + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' }),
        el('span', { text: label })
      ])));
      const t = TASKS.find(x => x[0] === pick);
      out.replaceChildren(
        el('p', { class: 'task-q', text: 'To ' + t[1].toLowerCase() + ', you need:' }),
        O.appStrip(t[3]),
        el('p', { class: 'task-tip' }, [el('strong', { text: 'Tip: ' }), t[4]])
      );
    };
    paint();
    return el('div', { class: 'task-box' }, [grid, out]);
  }

  /* ---------- Phone home screen ---------- */
  function phone() {
    const box = el('div', { class: 'phone', role: 'img', 'aria-label': 'Your phone home screen with the starter pack apps' });
    const paint = () => {
      const t = O.ethiopian.time();
      const n = O.ethiopian.now();
      const pack = data.apps.filter(a => a.essential);
      const mine = data.apps.filter(a => !a.essential && have().includes(a.id));
      const icon = a => {
        const got = have().includes(a.id);
        const href = got ? '#app-' + a.id : (device === 'ios' ? a.ios : a.android) || a.android || a.ios;
        return el('a', { class: 'phone-app' + (got ? ' got' : ''), href, target: got ? null : '_blank', rel: got ? null : 'noopener', title: got ? a.name : 'Download ' + a.name, tabindex: '-1' }, [
          tile(a), got ? null : el('span', { class: 'dl', 'aria-hidden': 'true', text: '↓' }), el('span', { class: 'phone-label', text: a.name.replace(/^My /, '').split(' ')[0] })
        ]);
      };
      box.replaceChildren(el('div', { class: 'phone-screen' }, [
        el('div', { class: 'phone-status' }, [el('span', { text: String(n.h).padStart(2, '0') + ':' + String(n.min).padStart(2, '0') }), el('span', { class: 'notch' }), el('span', { text: '4G ▮▮▮' })]),
        el('div', { class: 'phone-clock' }, [
          el('strong', { text: t.hour + ':' + String(t.minute).padStart(2, '0') }),
          el('span', { text: 'sa’aatii ' + t.part.om + ' · Ethiopian time' })
        ]),
        el('div', { class: 'phone-grid' }, pack.concat(mine).slice(0, 16).map(icon)),
        el('p', { class: 'phone-hint', text: have().length ? 'Ticked apps light up. Tap a faded one to download it.' : 'Tap an app to download it, then tick it below.' })
      ]));
    };
    paint();
    phone.paint = paint;
    setInterval(paint, 30000);
    return box;
  }

  /* ---------- Save emergency numbers as a contact ---------- */
  function saveSOS() {
    const vcf = ['BEGIN:VCARD', 'VERSION:3.0', 'N:Emergency;Ethiopia;;;', 'FN:Ethiopia emergency', 'ORG:oromiyaa.et', 'TEL;TYPE=voice;TYPE=pref:991', 'TEL;TYPE=voice:907', 'NOTE:Police 991 · Ambulance 907', 'END:VCARD'].join('\r\n');
    const url = URL.createObjectURL(new Blob([vcf], { type: 'text/vcard' }));
    return el('a', { class: 'btn btn-red', href: url, download: 'ethiopia-emergency.vcf', text: 'Save 991 and 907 to my contacts' });
  }
  function shareBtn() {
    const b = el('button', { class: 'btn btn-line', type: 'button' }, ['Send this list to my phone']);
    b.addEventListener('click', async () => {
      const url = location.href.split('#')[0];
      try {
        if (navigator.share) await navigator.share({ title: 'Apps for Oromia', url });
        else { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; }
      } catch (e) { /* closed the share sheet */ }
    });
    return b;
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    return data.apps.filter(a =>
      (state.cat === 'all' || (state.cat === 'starter' ? a.essential : a.cat === state.cat)) &&
      (state.who === 'all' || a.who.includes(state.who)) &&
      (!q || (a.name + ' ' + a.by + ' ' + a.what + ' ' + (cats[a.cat] ? cats[a.cat].en : '')).toLowerCase().includes(q)));
  }

  function render() {
    if (phone.paint) phone.paint();
    const list = filtered();
    const pack = data.apps.filter(a => a.essential);
    const got = pack.filter(a => have().includes(a.id)).length;
    document.getElementById('pack-ring').style.setProperty('--p', Math.round(got / pack.length * 100));
    document.getElementById('pack-num').textContent = got + '/' + pack.length;
    document.getElementById('pack-list').replaceChildren(...pack.map(a => el('a', { href: '#app-' + a.id, class: 'pack-item' + (have().includes(a.id) ? ' got' : ''), onclick: () => { state.cat = 'all'; state.q = ''; document.getElementById('app-q').value = ''; drawFilters(); render(); } }, [tile(a), el('span', { text: a.name })])));
    document.getElementById('app-count').textContent = list.length + (list.length === 1 ? ' app' : ' apps');
    const grid = document.getElementById('app-grid');
    if (!list.length) { grid.replaceChildren(el('p', { class: 'empty', text: 'No app matches. Try another word or category.' })); return; }
    if (state.cat === 'all' && !state.q) {
      grid.replaceChildren(...data.categories.map(c => {
        const items = list.filter(a => a.cat === c.id);
        if (!items.length) return null;
        return el('section', { class: 'app-group' }, [
          el('h3', { class: 'app-group-title', style: '--c:' + c.color }, [el('span', { class: 'bi', text: c.om + ' · ' + c.en }), el('small', { text: items.length + (items.length === 1 ? ' app' : ' apps') })]),
          el('div', { class: 'app-grid' }, items.map(card))
        ]);
      }).filter(Boolean));
    } else grid.replaceChildren(el('div', { class: 'app-grid' }, list.map(card)));
  }

  function drawFilters() {
    document.getElementById('app-cats').replaceChildren(...[['all', 'All'], ['starter', '★ Starter pack']].concat(data.categories.map(c => [c.id, c.en])).map(([id, label]) =>
      el('button', { class: 'pill', 'aria-pressed': String(state.cat === id), onclick: () => { state.cat = id; drawFilters(); render(); } }, [label])));
    document.getElementById('app-who').replaceChildren(...[['all', 'Everyone'], ['visitor', 'Visiting'], ['diaspora', 'Coming home'], ['resident', 'Living here']].map(([id, label]) =>
      el('button', { class: 'pill', 'aria-pressed': String(state.who === id), onclick: () => { state.who = id; drawFilters(); render(); } }, [label])));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try { data = await O.loadJSON('data/apps.json'); } catch (e) { document.getElementById('page').replaceChildren(el('p', { class: 'empty', text: 'This page could not load: ' + e.message })); return; }
    data.categories.forEach(c => { cats[c.id] = c; });
    const q = el('input', { id: 'app-q', type: 'search', class: 'select', placeholder: 'Search apps: bank, taxi, food, bus…', 'aria-label': 'Search apps', oninput: e => { state.q = e.target.value; render(); } });
    document.getElementById('page').replaceChildren(
      el('div', { class: 'wrap' }, [el('div', { class: 'page-head' }, [
        el('p', { class: 'kicker', text: 'Appiiwwan · Apps to download' }),
        el('h1', { text: 'Your phone, ready for Oromia' }),
        el('p', { text: 'Mobile money, banks, rides, food delivery, flights, buses and the rest: every app worth having in Finfinnee and across Oromia, with a download link for your phone.' })
      ])]),
      el('section', { class: 'section' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Maal barbaadda? · I want to…' }),
        el('h2', { class: 'section-title', text: 'What do you need to do?' }),
        taskPicker()
      ])]),
      el('section', { class: 'section deep' }, [el('div', { class: 'wrap starter-wrap' }, [
        phone(),
        el('div', { class: 'starter' }, [
          el('div', { class: 'pack-ring', id: 'pack-ring', role: 'img', 'aria-label': 'Starter pack progress' }, [el('strong', { id: 'pack-num' }), el('small', { text: 'installed' })]),
          el('div', { class: 'pack-body' }, [
            el('p', { class: 'kicker', text: 'Qophii · Starter pack' }),
            el('h2', { class: 'pack-title', text: 'Install these before you land' }),
            el('p', { class: 'note', text: 'Tick each app as you install it; your ticks stay on this device. Most need an Ethiopian SIM, which you can buy at the airport with your passport.' }),
            el('div', { class: 'pack-list', id: 'pack-list' }),
            el('div', { class: 'row', style: { marginTop: '18px' } }, [saveSOS(), shareBtn()])
          ])
        ])
      ])]),
      el('section', { class: 'section' }, [el('div', { class: 'wrap' }, [
        el('div', { class: 'app-tools' }, [
          q,
          el('div', { class: 'pill-group', id: 'app-cats', role: 'group', 'aria-label': 'Category' }),
          el('div', { class: 'app-who-row' }, [el('span', { class: 'finder-label', text: 'I am' }), el('div', { class: 'pill-group', id: 'app-who', role: 'group', 'aria-label': 'Who is it for' })]),
          el('p', { class: 'count', id: 'app-count', 'aria-live': 'polite' })
        ]),
        el('div', { id: 'app-grid' }),
        el('div', { class: 'op-notes' }, [
          el('p', { class: 'note', text: 'Store links checked ' + new Date(data.checked + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + '. ' + (device === 'both' ? 'Both stores are shown.' : 'Links for your phone are shown first.') + ' Only download from the official store, and never share a PIN or one-time code.' }),
          el('p', { class: 'note' }, ['Icons are simple letter tiles, not the companies’ logos. An app we should add, or one that stopped working? ', el('a', { href: 'contribute.html?type=error', text: 'Tell us' }), '.'])
        ])
      ])])
    );
    drawFilters(); render();
  });
})();
