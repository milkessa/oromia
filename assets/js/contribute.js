/* Contribute: the most-wanted board (worked out from the data), three missions (translate, record, local guide),
 * a suggestion form pre-filled from wherever the visitor came from, badges, the thank-you wall and guidelines.
 * Suggestions go to the team's Tally form when data/contribute.json has one; otherwise GitHub, Telegram, email or copy. */
(function () {
  const O = window.Oromia;
  const { el } = O;
  const params = new URLSearchParams(location.search);
  let cfg = {}, D = {};

  const TYPES = [
    ['address', 'Fix or add an address', 'Name, city, street or landmark, phone, website, and how you know it is right.'],
    ['place', 'A place to visit', 'Name, zone, what makes it special, how to get there, best season, entry fee.'],
    ['photo', 'Share a photo', 'What it shows and who took it. You give permission to use it with credit.'],
    ['translation', 'Improve a translation', 'Which words, and your better Afaan Oromoo or Amharic.'],
    ['voice', 'A voice recording', 'Which phrase or letter you recorded.'],
    ['proverb', 'A mammaaksa', 'The proverb in Afaan Oromoo, its meaning in English, and where it comes from.'],
    ['music', 'A song or film', 'The YouTube link, the artist or place, and whether it is the official upload.'],
    ['operator', 'A tour operator or business', 'Company name, licence number, office address, website, and what you offer in Oromia.'],
    ['error', 'Something is wrong', 'The page, what you saw, and what you expected.']
  ];
  const BADGES = [[1, 'Jalqaba', 'First step'], [3, 'Gargaaraa', 'Helper'], [10, 'Hayyuu', 'Expert'], [25, 'Abbaa Gadaa', 'Pillar of the community']];
  const myCount = () => O.store.get('oromia.contribs', 0);
  const bump = () => { O.store.set('oromia.contribs', myCount() + 1); drawBadges(); };

  /* ------------------------------------------------------------ sending */
  function send(o) {
    // o: { type, item, missing, page, details, name, listme }
    if (cfg.tally_form) {
      const q = new URLSearchParams();
      Object.entries(o).forEach(([k, v]) => { if (v) q.set(k, String(v)); });
      window.open('https://tally.so/r/' + cfg.tally_form + '?' + q.toString(), '_blank', 'noopener');
      return 'Your suggestion is open in a new tab: add a photo or file there if you have one, then press Submit.';
    }
    const label = (TYPES.find(t => t[0] === o.type) || TYPES[0])[1];
    const body = ['**Type:** ' + label, o.item ? '**About:** ' + o.item : '', o.missing ? '**Missing:** ' + o.missing : '', '', o.details || '', '', o.page ? '**Page:** ' + o.page : '', o.name ? '**From:** ' + o.name + (o.listme ? ' (happy to be thanked by name)' : '') : '', '_Sent from oromia.et_'].filter((x, i, a) => x || a[i - 1]).join('\n');
    window.open('https://github.com/milkessa/oromia/issues/new?title=' + encodeURIComponent('[' + o.type + '] ' + (o.item || o.details.slice(0, 60))) + '&body=' + encodeURIComponent(body), '_blank', 'noopener');
    return 'Opened on GitHub. No account? Use “Copy” and send it to the team by email or Telegram.';
  }
  const plain = o => [o.item && 'About: ' + o.item, o.missing && 'Missing: ' + o.missing, o.details, o.page && 'Page: ' + o.page, o.name && 'From: ' + o.name].filter(Boolean).join('\n');

  /* ------------------------------------------------------------ most wanted */
  function gaps() {
    const g = [];
    const dir = D.directory.entries.filter(e => e.cat !== 'emergency');
    const noPhone = dir.filter(e => !e.phone).length, noAddr = dir.filter(e => !e.address).length;
    const pl = D.places.places;
    const noSum = pl.filter(p => !p.summary).length, noFee = pl.filter(p => !p.fee).length, noRoute = pl.filter(p => !(p.getThere && p.getThere.length)).length;
    const noPhoto = pl.filter(p => !p.photo && !p.wiki).length;
    const phrases = D.phrases.groups.flatMap(x => x.items);
    const unchecked = phrases.filter(p => !p.checked).length, noAudio = phrases.filter(p => !p.audio).length;
    const trKeys = Object.keys(D.tr.om || {}).length + Object.keys(D.tr.am || {}).length;
    const reviewed = Object.keys(O.store.get('oromia.review', {})).length;
    g.push({ n: noPhone, total: dir.length, what: 'phone numbers to confirm', where: 'Directory', href: 'directory.html', icon: '☎' });
    g.push({ n: noAddr, total: dir.length, what: 'addresses to confirm', where: 'Directory', href: 'directory.html', icon: '⌖' });
    g.push({ n: trKeys, total: trKeys, what: 'draft translations to review', where: 'Translators', href: 'review.html', icon: '✎', skipScore: true });
    g.push({ n: unchecked, total: phrases.length, what: 'phrases need a native speaker', where: 'Phrasebook', href: 'words.html', icon: '✓' });
    g.push({ n: noAudio, total: phrases.length, what: 'phrases need a voice', where: 'Record below', href: '#voice', icon: '🎙' });
    g.push({ n: noSum, total: pl.length, what: 'places need a description', where: 'Places', href: 'map.html', icon: '✍' });
    g.push({ n: noPhoto, total: pl.length, what: 'places need your photo', where: 'Places', href: 'map.html', icon: '📷' });
    g.push({ n: noFee, total: pl.length, what: 'entry fees to confirm', where: 'Places', href: 'map.html', icon: '🎟' });
    g.push({ n: noRoute, total: pl.length, what: 'places need directions', where: 'Places', href: 'map.html', icon: '➜' });
    return g.filter(x => x.n > 0).sort((a, b) => b.n / b.total - a.n / a.total);
  }
  function completeness(list) {
    list = list.filter(x => !x.skipScore);
    const want = list.reduce((s, x) => s + x.total, 0), missing = list.reduce((s, x) => s + x.n, 0);
    return want ? Math.round((1 - missing / want) * 100) : 100;
  }

  /* ------------------------------------------------------------ voice recorder */
  function recorder() {
    const phrases = D.phrases.groups.flatMap(g => g.items.map(p => ({ ...p, group: g.name }))).filter(p => !p.audio);
    const want = params.get('phrase');
    const sel = el('select', { class: 'select', id: 'rec-phrase', 'aria-label': 'Phrase to record' }, phrases.map(p => el('option', { value: p.om, selected: p.om === want ? true : null, text: p.om + ' — ' + p.en })));
    const big = el('p', { class: 'rec-word' });
    const status = el('p', { class: 'note', 'aria-live': 'polite' });
    const timerEl = el('span', { class: 'rec-time', text: '0:00' });
    const out = el('div', { class: 'rec-out' });
    const btn = el('button', { class: 'rec-btn', type: 'button', 'aria-label': 'Start recording' }, [el('span', { class: 'rec-dot', 'aria-hidden': 'true' })]);
    let rec = null, chunks = [], t0 = 0, tick = 0, stream = null;
    const showWord = () => { const p = phrases.find(x => x.om === sel.value); big.replaceChildren(el('strong', { text: p ? p.om : '' }), el('small', { text: p ? p.en : '' })); };
    sel.addEventListener('change', () => { showWord(); out.replaceChildren(); });
    showWord();
    const stop = () => { if (rec && rec.state === 'recording') rec.stop(); };
    btn.addEventListener('click', async () => {
      if (rec && rec.state === 'recording') return stop();
      if (!navigator.mediaDevices || !window.MediaRecorder) { status.textContent = 'This browser cannot record. Try Chrome, or record on your phone’s voice memo app and send the file.'; return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { status.textContent = 'Microphone permission was not given. Allow it in your browser and try again.'; return; }
      chunks = []; rec = new MediaRecorder(stream);
      rec.ondataavailable = e => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop()); clearInterval(tick);
        btn.classList.remove('on'); btn.setAttribute('aria-label', 'Record again');
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const ext = (rec.mimeType || '').includes('mp4') ? 'm4a' : (rec.mimeType || '').includes('ogg') ? 'ogg' : 'webm';
        const name = 'oromia-' + sel.value.toLowerCase().replace(/[^a-z0-9']+/g, '-').replace(/'/g, '').replace(/^-|-$/g, '') + '.' + ext;
        out.replaceChildren(
          el('audio', { controls: true, src: url }),
          el('div', { class: 'row' }, [
            el('a', { class: 'btn btn-line', href: url, download: name, text: '1 · Save the file' }),
            el('button', { class: 'btn btn-red', type: 'button', onclick: () => { status.textContent = send({ type: 'voice', item: sel.value, details: 'Recording of “' + sel.value + '”. File name: ' + name + ' (attach it).', page: 'words.html' }); bump(); } }, ['2 · Send it to us'])
          ])
        );
        status.textContent = 'Listen back. Happy? Save the file, then send it and attach the file. Not happy? Press the red button to record again.';
      };
      rec.start(); t0 = Date.now(); btn.classList.add('on'); btn.setAttribute('aria-label', 'Stop recording');
      status.textContent = 'Recording… say the phrase once, clearly, then press stop.';
      tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); timerEl.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s >= 15) stop(); }, 250);
    });
    return el('div', { class: 'recorder' }, [
      el('label', { for: 'rec-phrase', class: 'age-label', text: 'Choose a phrase (' + phrases.length + ' still need a voice)' }), sel,
      el('div', { class: 'rec-stage' }, [big, el('div', { class: 'rec-ctl' }, [btn, timerEl])]),
      status, out,
      el('p', { class: 'note', text: 'Recordings stay on your device until you choose to send them. Record in a quiet room; 15 seconds at most.' })
    ]);
  }

  /* ------------------------------------------------------------ the form */
  function form() {
    let type = params.get('type') || (params.get('mission') === 'voice' ? 'voice' : 'address');
    if (!TYPES.some(t => t[0] === type)) type = 'address';
    const item = params.get('item') || '', missing = params.get('missing') || '', page = params.get('page') || '';
    const pills = el('div', { class: 'pill-group', role: 'group', 'aria-label': 'What is it about?' });
    const hint = el('p', { class: 'note' });
    const about = el('input', { id: 'c-item', class: 'select', value: item, placeholder: 'What is it about? (a place, office, phrase…)' });
    const body = el('textarea', { id: 'c-body', class: 'select', rows: '6' });
    const name = el('input', { id: 'c-name', class: 'select', placeholder: 'Your name (optional)', autocomplete: 'name' });
    const listme = el('input', { type: 'checkbox', id: 'c-list' });
    const msg = el('p', { class: 'note', 'aria-live': 'polite' });
    const drawPills = () => {
      pills.replaceChildren(...TYPES.map(([id, label]) => el('button', { type: 'button', class: 'pill', 'aria-pressed': String(type === id), onclick: () => { type = id; drawPills(); } }, [label])));
      const t = TYPES.find(x => x[0] === type); hint.textContent = 'Please include: ' + t[2]; body.placeholder = t[2];
    };
    drawPills();
    const collect = () => ({ type, item: about.value.trim(), missing, page, details: body.value.trim(), name: name.value.trim(), listme: listme.checked ? 'yes' : '' });
    const f = el('form', { class: 'contrib', id: 'suggest' }, [
      item || missing ? el('div', { class: 'helping' }, [el('small', { text: 'You’re helping with' }), el('strong', { text: item || 'this page' }), missing ? el('span', { text: 'Missing: ' + missing }) : null]) : null,
      el('label', { class: 'age-label', text: 'What is it about?' }), pills, hint,
      el('label', { for: 'c-item', class: 'age-label', text: 'Subject' }), about,
      el('label', { for: 'c-body', class: 'age-label', text: 'Details' }), body,
      el('div', { class: 'two' }, [
        el('div', {}, [el('label', { for: 'c-name', class: 'age-label', text: 'Name' }), name]),
        el('label', { class: 'check-line', for: 'c-list' }, [listme, el('span', { text: 'Thank me by name on the contributors’ wall' })])
      ]),
      el('div', { class: 'row' }, [
        el('button', { class: 'btn btn-red', type: 'submit', text: cfg.tally_form ? 'Send to the team' : 'Send (opens GitHub)' }),
        el('button', { class: 'btn btn-line', type: 'button', onclick: () => {
          const o = collect(); if (!o.details) { msg.textContent = 'Add some details first.'; return; }
          (navigator.clipboard ? navigator.clipboard.writeText(plain(o)) : Promise.reject()).then(() => { msg.textContent = 'Copied. Paste it to the team on Telegram or by email.'; bump(); }, () => { msg.textContent = 'Select the text and copy it.'; });
        } }, ['Copy']),
        cfg.telegram ? el('a', { class: 'btn btn-line', href: cfg.telegram, target: '_blank', rel: 'noopener', text: 'Telegram' }) : null,
        cfg.email ? el('a', { class: 'btn btn-line', href: 'mailto:' + cfg.email, text: 'Email' }) : null
      ].filter(Boolean)),
      msg
    ].filter(Boolean));
    f.addEventListener('submit', e => {
      e.preventDefault();
      const o = collect();
      if (!o.details && !o.item) { msg.textContent = 'Please tell us what it is about and add a few details.'; return; }
      msg.textContent = send(o); bump();
    });
    return f;
  }

  /* ------------------------------------------------------------ badges and wall */
  function drawBadges() {
    const box = document.getElementById('my-badges'); if (!box) return;
    const n = myCount();
    box.replaceChildren(...BADGES.map(([need, om, en]) => el('div', { class: 'badge-chip' + (n >= need ? ' got' : '') }, [
      el('span', { class: 'badge-medal', 'aria-hidden': 'true', text: n >= need ? '★' : String(need) }),
      el('span', {}, [el('strong', { text: om }), el('small', { text: en + (n >= need ? '' : ' · ' + need + ' contributions') })])
    ])).concat([el('p', { class: 'note', style: { flexBasis: '100%' }, text: n ? 'You have sent ' + n + (n === 1 ? ' contribution' : ' contributions') + ' from this device. Galatoomi!' : 'Send your first suggestion to earn Jalqaba.' })]));
  }

  /* ------------------------------------------------------------ page */
  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const [c, dir, pl, ph, tr] = await Promise.all(['data/contribute.json', 'data/directory.json', 'data/places.json', 'data/phrases.json', 'data/translations.json'].map(u => O.loadJSON(u)));
      cfg = c; D = { directory: dir, places: pl, phrases: ph, tr };
    } catch (e) { document.getElementById('page').replaceChildren(el('p', { class: 'empty', text: 'This page could not load: ' + e.message })); return; }
    const g = gaps(), pct = completeness(g);
    const people = (cfg.contributors || []);
    document.getElementById('page').replaceChildren(
      el('div', { class: 'wrap' }, [el('div', { class: 'page-head contrib-head' }, [
        el('div', {}, [
          el('p', { class: 'kicker', text: 'Gumaacha · Contribute' }),
          el('h1', { text: 'Little Oromia is built by all of us' }),
          el('p', { text: 'You know your town, your language and your road home better than any guidebook. Fill a gap, check a translation, lend your voice. The team reviews everything before it goes live.' }),
          el('div', { class: 'row' }, [el('a', { class: 'btn btn-red', href: '#wanted', text: 'See what’s missing' }), el('a', { class: 'btn btn-line', href: '#suggest', text: 'Send a suggestion' })])
        ]),
        el('div', { class: 'complete', role: 'img', 'aria-label': 'Little Oromia is ' + pct + ' percent complete', style: '--p:' + pct }, [el('strong', { text: pct + '%' }), el('small', { text: 'of the facts filled in' })])
      ])]),
      el('section', { class: 'section deep', id: 'wanted' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Barbaachisaa · Most wanted' }),
        el('h2', { class: 'section-title', text: 'Where your help counts most' }),
        el('div', { class: 'wanted' }, g.map(x => el('a', { class: 'want', href: x.href }, [
          el('span', { class: 'want-ico', 'aria-hidden': 'true', text: x.icon }),
          el('span', { class: 'want-n', text: String(x.n) }),
          el('span', { class: 'want-what', text: x.what }),
          el('span', { class: 'want-bar', 'aria-hidden': 'true' }, [el('i', { style: '--w:' + Math.round((1 - x.n / x.total) * 100) + '%' })]),
          el('span', { class: 'want-where', text: x.where + ' →' })
        ])))
      ])]),
      el('section', { class: 'section' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Ergamoota · Missions' }),
        el('h2', { class: 'section-title', text: 'Pick a mission' }),
        el('div', { class: 'missions' }, [
          el('a', { class: 'mission', href: 'review.html', style: '--c:#1D5A3B' }, [el('span', { class: 'mission-ico', 'aria-hidden': 'true', text: '✎' }), el('h3', { text: 'Translator' }), el('p', { text: 'Read the English beside our draft Afaan Oromoo or Amharic, then tap Correct or fix it. Ten minutes makes a difference.' }), el('span', { class: 'mission-go', text: 'Start reviewing →' })]),
          el('a', { class: 'mission', href: '#voice', style: '--c:#8C2A1C' }, [el('span', { class: 'mission-ico', 'aria-hidden': 'true', text: '🎙' }), el('h3', { text: 'Voice' }), el('p', { text: 'Record how a phrase really sounds, right here in your browser, so learners hear a native speaker.' }), el('span', { class: 'mission-go', text: 'Record a phrase →' })]),
          el('a', { class: 'mission', href: '#suggest', style: '--c:#7A4A0E' }, [el('span', { class: 'mission-ico', 'aria-hidden': 'true', text: '⌖' }), el('h3', { text: 'Local guide' }), el('p', { text: 'Add an address, a place, a photo, a proverb or a song from your town, or fix something that’s wrong.' }), el('span', { class: 'mission-go', text: 'Add something →' })])
        ])
      ])]),
      el('section', { class: 'section deep', id: 'voice' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Sagalee · Voice' }),
        el('h2', { class: 'section-title', text: 'Lend your voice' }),
        recorder()
      ])]),
      el('section', { class: 'section' }, [el('div', { class: 'wrap contrib-grid' }, [
        el('div', {}, [
          el('p', { class: 'kicker', text: 'Yaada kee · Your suggestion' }),
          el('h2', { class: 'section-title', text: 'Tell the team' }),
          form()
        ]),
        el('aside', { class: 'contrib-side' }, [
          el('div', { class: 'side-box' }, [el('h3', { text: 'Your badges' }), el('div', { class: 'badges', id: 'my-badges' })]),
          el('div', { class: 'side-box' }, [el('h3', { text: 'Before you send' }), el('ul', { class: 'rules' }, [
            el('li', { text: 'Only facts you know or can point to a source for.' }),
            el('li', { text: 'No private phone numbers or personal details of other people.' }),
            el('li', { text: 'Photos and recordings must be your own, or shared with permission.' }),
            el('li', { text: 'No political campaigning or attacks on any group.' }),
            el('li', { text: 'The team checks every suggestion before it appears.' })
          ])])
        ])
      ])]),
      el('section', { class: 'section deep' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Galata · Thank you' }),
        el('h2', { class: 'section-title', text: 'The people building Little Oromia' }),
        people.length
          ? el('ul', { class: 'wall' }, people.map(p => el('li', {}, [el('strong', { text: p.name }), el('small', { text: [p.city, p.helped].filter(Boolean).join(' · ') })])))
          : el('div', { class: 'wall-empty' }, [el('p', { text: 'This wall is waiting for its first names. Send a suggestion and tick “Thank me by name” to be one of them.' })])
      ])])
    );
    drawBadges();
    if (location.hash) { const t = document.querySelector(location.hash); if (t) setTimeout(() => t.scrollIntoView(), 50); }
  });
})();
