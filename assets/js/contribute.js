/* Contribute: the most-wanted board (worked out from the data), three missions (translate, record, local guide),
 * a suggestion form pre-filled from wherever the visitor came from, badges, the thank-you wall and guidelines.
 * Suggestions go to the team's private Google Form (data/contribute.json), recorded without leaving the page.
 * Points come from data/rewards.json and turn into birr at its rate. Payment details only go through that private form. */
(function () {
  const O = window.Oromia;
  const { el } = O;
  const params = new URLSearchParams(location.search);
  let cfg = {}, D = {}, R = { rates: [], methods: [], rules: [] };
  // Points for a contribution type, and what points are worth in birr.
  const rate = type => R.coming_soon ? 0 : (R.rates.find(r => r.type === type) || {}).points || 0;
  const birr = n => (Math.round(n * 100) / 100).toLocaleString('en-US') + ' ETB';
  const toEtb = pts => pts * (R.etb_per_point || 0);
  const pts = n => n.toLocaleString('en-US') + (n === 1 ? ' point' : ' points');

  const TYPES = [
    ['address', 'Fix or add an address', 'Name, city, street or landmark, phone, website, and how you know it is right.'],
    ['place', 'A place to visit', 'Name, zone, what makes it special, how to get there, best season, entry fee.'],
    ['photo', 'Share a photo', 'What it shows and who took it. You give permission to use it with credit.'],
    ['translation', 'Improve a translation', 'Which words, which language, and your better wording.'],
    ['voice', 'A voice recording', 'Which phrase or letter you recorded.'],
    ['proverb', 'A mammaaksa', 'The proverb in Afaan Oromoo, its meaning in English, and where it comes from.'],
    ['music', 'A song or film', 'The YouTube link, the artist or place, and whether it is the official upload.'],
    ['operator', 'A tour operator or business', 'Company name, licence number, office address, website, and what you offer in Oromia.'],
    ['error', 'Something is wrong', 'The page, what you saw, and what you expected.']
  ];
  const BADGES = [[1, 'Jalqaba', 'First step'], [3, 'Gargaaraa', 'Helper'], [10, 'Hayyuu', 'Expert'], [25, 'Abbaa Gadaa', 'Pillar of the community']];
  const myCount = () => O.store.get('oromia.contribs', 0);
  // Each send is remembered on this device, with the reward it could earn, so contributors can keep track.
  const sent = () => O.store.get('oromia.sent', []);
  const bump = o => {
    O.store.set('oromia.contribs', myCount() + 1);
    if (o) O.store.set('oromia.sent', sent().concat([{ type: o.type, item: o.item || '', date: new Date().toISOString().slice(0, 10), points: o.reward ? rate(o.type) : 0, method: o.pay_method || '' }]).slice(-50));
    drawBadges(); drawMine();
  };

  /* ------------------------------------------------------------ sending */
  function send(o) {
    // o: { type, item, missing, page, details, name, listme, reward, pay_method, pay_to }
    const label = (TYPES.find(t => t[0] === o.type) || TYPES[0])[1];
    const google = O.googleForm(cfg.google_prefilled_link);
    if (google) {
      const m = R.methods.find(x => x.id === o.pay_method) || {};
      // Order matches the form: Type, Subject, Details, Name, Credit me, Reward, Phone for reward, Page, Language.
      google([label, [o.item, o.missing && 'missing: ' + o.missing].filter(Boolean).join(' · '), o.details, o.name, o.listme ? 'yes' : 'no',
        o.reward ? (o.reward_points ? o.reward_points + ' points · ' : '') + (m.label || 'yes') : 'no', o.reward ? o.pay_to : '', o.page || location.pathname.split('/').pop(), O.lang]);
      const file = o.type === 'photo' || o.type === 'voice';
      return 'Sent to the team. Galatoomi! They check every suggestion before it goes live.' +
        (file ? ' Files can’t be sent from here: the team will contact you for it, so add a phone number or Telegram name in the details if you haven’t.' : '');
    }
    if (cfg.tally_form) {
      const q = new URLSearchParams();
      Object.entries(o).forEach(([k, v]) => { if (v) q.set(k, String(v)); });
      window.open('https://tally.so/r/' + cfg.tally_form + '?' + q.toString(), '_blank', 'noopener');
      return 'Your suggestion is open in a new tab: add a photo or file there if you have one, then press Submit.';
    }
    return 'Sending isn’t set up yet. Use “Copy” and send it to the team.';
  }
  const plain = o => [o.item && 'About: ' + o.item, o.missing && 'Missing: ' + o.missing, o.details, o.page && 'Page: ' + o.page, o.name && 'From: ' + o.name,
    o.reward && 'Points to: ' + ((R.methods.find(m => m.id === o.pay_method) || {}).label || '') + (o.pay_to ? ' · ' + o.pay_to : '')].filter(Boolean).join('\n');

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
    // The five translation files are large, so they load after the page is drawn; until then the count shows "…".
    const trKeys = D.tr ? Object.entries(D.tr).filter(([k]) => k !== '_howto').reduce((n, [, v]) => n + Object.keys(v || {}).length, 0) : 1;
    const reviewed = Object.keys(O.store.get('oromia.review', {})).length;
    g.push({ n: noPhone, total: dir.length, what: 'phone numbers to confirm', reward: 'address', where: 'Directory', href: 'directory', icon: '☎' });
    g.push({ n: noAddr, total: dir.length, what: 'addresses to confirm', reward: 'address', where: 'Directory', href: 'directory', icon: '⌖' });
    g.push({ n: trKeys, total: trKeys, what: 'draft translations to review', reward: 'translation', where: 'Translators', href: 'review', icon: '✎', skipScore: true, id: 'tr-count', pending: !D.tr });
    g.push({ n: unchecked, total: phrases.length, what: 'phrases need a native speaker', reward: 'translation', where: 'Phrasebook', href: 'words', icon: '✓' });
    g.push({ n: noAudio, total: phrases.length, what: 'phrases need a voice', reward: 'voice', where: 'Record below', href: '#voice', icon: '🎙' });
    g.push({ n: noSum, total: pl.length, what: 'places need a description', reward: 'place', where: 'Places', href: 'map', icon: '✍' });
    g.push({ n: noPhoto, total: pl.length, what: 'places need your photo', reward: 'photo', where: 'Places', href: 'map', icon: '📷' });
    g.push({ n: noFee, total: pl.length, what: 'entry fees to confirm', reward: 'error', where: 'Places', href: 'map', icon: '🎟' });
    g.push({ n: noRoute, total: pl.length, what: 'places need directions', reward: 'place', where: 'Places', href: 'map', icon: '➜' });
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
            el('button', { class: 'btn btn-red', type: 'button', onclick: () => { const o = { type: 'voice', item: sel.value, details: 'Recording of “' + sel.value + '”. File name: ' + name + ' (attach it).', page: 'words' }; status.textContent = send(o); bump(o); } }, ['2 · Send it to us'])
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
    // Reward: opt in, choose how to be paid, give the number or account.
    let method = O.store.get('oromia.payMethod', (R.methods[0] || {}).id);
    const wants = el('input', { type: 'checkbox', id: 'c-reward', checked: O.store.get('oromia.wantsReward', false) ? true : null });
    const est = el('span', { class: 'reward-est' });
    const payPills = el('div', { class: 'pill-group', role: 'group', 'aria-label': 'How should we pay you?' });
    const payLabel = el('label', { for: 'c-pay', class: 'age-label' });
    const payTo = el('input', { id: 'c-pay', class: 'select', autocomplete: 'off', value: O.store.get('oromia.payTo', '') });
    const payNote = el('p', { class: 'note' });
    const privacy = el('p', { class: 'note reward-private', text: 'Your payment details go only to the team through a private form. They are never shown on the site.' });
    const later = R.cashout_open ? null : el('p', { class: 'note', text: 'Cashing in is not open yet. Your points are kept under this number until it opens, so use the same one each time.' });
    const payBox = el('div', { class: 'reward-pay' }, [el('span', { class: 'age-label', text: 'How should we pay you?' }), payPills, payLabel, payTo, payNote, later, privacy]);
    const drawPay = () => {
      const m = R.methods.find(x => x.id === method) || R.methods[0]; if (!m) return;
      payPills.replaceChildren(...R.methods.map(x => el('button', { type: 'button', class: 'pill', 'aria-pressed': String(x.id === m.id), onclick: () => { method = x.id; O.store.set('oromia.payMethod', method); drawPay(); } }, [x.label])));
      payLabel.textContent = m.field; payTo.placeholder = m.placeholder; payTo.inputMode = m.kind === 'phone' ? 'tel' : 'text'; payNote.textContent = m.note;
      payBox.hidden = !wants.checked;
    };
    const drawEst = () => {
      const n = rate(type);
      est.textContent = n ? '+' + pts(n) + (type === 'translation' ? ' for every 20 lines' : '') + ' if accepted' + (R.cashout_open ? ', worth ' : ' (planned value ') + birr(toEtb(n)) + (R.cashout_open ? '' : ')') + (R.sample ? ' (sample values)' : '') : '';
    };
    wants.addEventListener('change', () => { O.store.set('oromia.wantsReward', wants.checked); drawPay(); });
    const rewardBox = R.methods.length && !R.coming_soon ? el('fieldset', { class: 'reward-box' }, [
      el('legend', { class: 'age-label', text: 'Points' }),
      el('label', { class: 'check-line', for: 'c-reward' }, [wants, el('span', {}, [R.cashout_open ? 'Collect points for this, to turn into birr' : 'Collect points for this (turning points into birr is not open yet)', el('br'), est])]),
      payBox
    ]) : null;
    const phoneOk = v => /^(\+?251|0)?[79]\d{8}$/.test(v.replace(/[\s-]/g, ''));
    const drawPills = () => {
      pills.replaceChildren(...TYPES.map(([id, label]) => el('button', { type: 'button', class: 'pill', 'aria-pressed': String(type === id), onclick: () => { type = id; drawPills(); } }, [label])));
      const t = TYPES.find(x => x[0] === type); hint.textContent = 'Please include: ' + t[2]; body.placeholder = t[2];
      drawEst();
    };
    drawPills(); drawPay();
    const collect = () => {
      const o = { type, item: about.value.trim(), missing, page, details: body.value.trim(), name: name.value.trim(), listme: listme.checked ? 'yes' : '' };
      if (wants.checked) Object.assign(o, { reward: 'yes', reward_points: String(rate(type)), pay_method: method, pay_to: payTo.value.trim() });
      return o;
    };
    // Checks a reward request is complete; returns a message, or '' when fine.
    const payProblem = o => {
      if (!o.reward) return '';
      const m = R.methods.find(x => x.id === o.pay_method) || {};
      if (!o.name) return 'Add your name so the team knows whose points these are.';
      if (!o.pay_to) return 'Add your ' + (m.field || 'payment details') + ', or untick the points box.';
      if (m.kind === 'phone' && !phoneOk(o.pay_to)) return 'That doesn’t look like an Ethiopian mobile number. Use 09… or 07… (10 digits).';
      O.store.set('oromia.payTo', o.pay_to);
      return '';
    };
    const f = el('form', { class: 'contrib', id: 'suggest' }, [
      item || missing ? el('div', { class: 'helping' }, [el('small', { text: 'You’re helping with' }), el('strong', { text: item || 'this page' }), missing ? el('span', { text: 'Missing: ' + missing }) : null]) : null,
      el('label', { class: 'age-label', text: 'What is it about?' }), pills, hint,
      el('label', { for: 'c-item', class: 'age-label', text: 'Subject' }), about,
      el('label', { for: 'c-body', class: 'age-label', text: 'Details' }), body,
      el('div', { class: 'two' }, [
        el('div', {}, [el('label', { for: 'c-name', class: 'age-label', text: 'Name' }), name]),
        el('label', { class: 'check-line', for: 'c-list' }, [listme, el('span', { text: 'Thank me by name on the contributors’ wall' })])
      ]),
      rewardBox,
      el('div', { class: 'row' }, [
        el('button', { class: 'btn btn-red', type: 'submit', text: 'Send to the team' }),
        el('button', { class: 'btn btn-line', type: 'button', onclick: () => {
          const o = collect(); if (!o.details) { msg.textContent = 'Add some details first.'; return; }
          const bad = payProblem(o); if (bad) { msg.textContent = bad; return; }
          (navigator.clipboard ? navigator.clipboard.writeText(plain(o)) : Promise.reject()).then(() => { msg.textContent = 'Copied. Paste it to the team on Telegram or by email.'; bump(o); }, () => { msg.textContent = 'Select the text and copy it.'; });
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
      const bad = payProblem(o); if (bad) { msg.textContent = bad; return; }
      msg.textContent = send(o); bump(o);
      if (O.googleForm(cfg.google_prefilled_link)) body.value = '';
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

  /* ------------------------------------------------------------ rewards */
  function drawMine() {
    const box = document.getElementById('my-rewards'); if (!box) return;
    // Older versions stored birr ('etb'); count those as points at the current rate.
    const list = sent().map(x => ({ ...x, points: x.points || (x.etb && R.etb_per_point ? Math.round(x.etb / R.etb_per_point) : 0) })).filter(x => x.points);
    if (!list.length) { box.replaceChildren(el('p', { class: 'note', text: 'No points yet. Send a contribution and tick “Collect points”; it shows here while the team reviews it.' })); return; }
    const total = list.reduce((s, x) => s + x.points, 0);
    box.replaceChildren(
      el('p', { class: 'mine-total' }, [el('strong', { text: pts(total) }), el('span', { text: ' waiting for review' + (R.cashout_open ? ', worth ' : ', planned value ') + birr(toEtb(total)) + ' · ' + list.length + (list.length === 1 ? ' contribution' : ' contributions') })]),
      R.min_points ? el('div', { class: 'pts-meter', role: 'img', 'aria-label': pts(Math.min(total, R.min_points)) + ' of ' + pts(R.min_points) + ' needed to cash in' }, [
        el('span', { style: { width: Math.min(100, Math.round(total / R.min_points * 100)) + '%' } })]) : null,
      R.min_points ? el('small', { class: 'note', text: total >= R.min_points ? (R.cashout_open ? 'Enough to cash in once these are accepted.' : 'Enough for the minimum once these are accepted and cashing in opens.') : (R.min_points - total).toLocaleString('en-US') + ' more points to reach ' + pts(R.min_points) + '.' }) : null,
      el('ul', { class: 'mine-list' }, list.slice(-6).reverse().map(x => el('li', {}, [
        el('span', { text: ((TYPES.find(t => t[0] === x.type) || [])[1] || x.type) + (x.item ? ': ' + x.item : '') }),
        el('small', { text: x.date + ' · ' + pts(x.points) })
      ]))),
      el('p', { class: 'note', text: 'This list lives only on this device. The team confirms your points when it accepts each contribution.' })
    );
  }
  function rewards() {
    if (R.coming_soon) return el('section', { class: 'section', id: 'rewards' }, [el('div', { class: 'wrap' }, [
      el('div', { class: 'soon-card' }, [
        el('span', { class: 'soon-badge', text: 'Coming soon' }),
        el('p', { class: 'kicker', text: 'Badhaasa · Rewards in birr' }),
        el('h2', { class: 'section-title', text: 'Rewards in birr are coming soon' }),
        el('p', { class: 'lede-sm', text: 'We’re setting up a way to thank contributors in birr, by telebirr, CBE Birr, bank transfer or airtime. We’ll announce it here when it starts.' }),
        el('p', { class: 'note', text: 'Until then, every contribution you send still counts toward your badges, and you can be thanked by name on the contributors’ wall.' })
      ])
    ])]);
    const rateLine = R.etb_per_point ? pts(100) + ' = ' + birr(toEtb(100)) : '';
    const minLine = R.min_points ? 'Cash in from ' + pts(R.min_points) + ' (' + birr(toEtb(R.min_points)) + ').' : '';
    const when = R.cashout_open ? (R.pay_within ? ' Usually paid within ' + R.pay_within + '.' : '') : ' Cashing in is not open yet.';
    return el('section', { class: 'section', id: 'rewards' }, [el('div', { class: 'wrap' }, [
      el('p', { class: 'kicker', text: 'Qabxii · Points' }),
      el('h2', { class: 'section-title', text: R.cashout_open ? 'Earn points, turn them into birr' : 'Earn points now, birr later' }),
      el('p', { class: 'lede-sm', text: R.cashout_open ? 'Every contribution the team accepts earns points. Collect enough and cash them in for birr by telebirr, CBE Birr, bank transfer or airtime.' : 'Every contribution the team accepts earns points. Turning points into birr is not open yet. When it opens, it will be by telebirr, CBE Birr, bank transfer or airtime.' }),
      el('div', { class: 'pts-rate' }, [
        el('div', {}, [el('small', { text: 'Exchange rate' }), el('strong', { text: rateLine })]),
        el('div', {}, [el('small', { text: 'Cash in from' }), el('strong', { text: R.min_points ? pts(R.min_points) : '—' })]),
        el('div', {}, [el('small', { text: 'Cash-out' }), el('strong', { text: R.cashout_open ? 'Open' : 'Not open yet' })])
      ]),
      R.sample ? el('p', { class: 'sample-flag', role: 'note' }, [el('strong', { text: 'Sample values. ' }), 'The points and the rate may still change before cashing in opens. You keep the points shown on the day you sent.']) : null,
      el('div', { class: 'reward-grid' }, [
        el('div', {}, [
          el('h3', { class: 'reward-h', text: 'What each contribution earns' }),
          el('ul', { class: 'rate-list' }, R.rates.map(r => el('li', {}, [
            el('span', { class: 'rate-what' }, [el('strong', { text: r.label }), el('small', { text: r.unit })]),
            el('span', { class: 'rate-etb' }, [el('strong', { text: r.points.toLocaleString('en-US') }), el('small', { text: 'points · ' + birr(toEtb(r.points)) })])
          ])))
        ]),
        el('div', { class: 'reward-side' }, [
          el('h3', { class: 'reward-h', text: 'How it works' }),
          el('ol', { class: 'steps' }, [
            el('li', {}, [el('strong', { text: 'Send' }), el('span', { text: 'Use the form below and tick “Collect points”.' })]),
            el('li', {}, [el('strong', { text: 'We check' }), el('span', { text: 'The team checks every fact, photo and translation.' })]),
            el('li', {}, [el('strong', { text: 'Accepted' }), el('span', { text: 'It goes live on the site, and the points are added to your total.' })]),
            el('li', {}, [el('strong', { text: 'Cash in' }), el('span', { text: (minLine + when).trim() })])
          ]),
          el('h3', { class: 'reward-h', text: R.cashout_open ? 'How you get paid' : 'How payment will work' }),
          el('ul', { class: 'pay-list' }, R.methods.map(m => el('li', { text: m.label }))),
          el('h3', { class: 'reward-h', text: 'Your points on this device' }),
          el('div', { id: 'my-rewards' })
        ])
      ]),
      el('details', { class: 'fine' }, [el('summary', { text: 'The fine print' }), el('ul', { class: 'rules' }, R.rules.map(r => el('li', { text: r }))),
        R.contact ? el('p', { class: 'note', text: 'Questions about your points: ' + R.contact }) : null])
    ])]);
  }

  /* ------------------------------------------------------------ page */
  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const [c, dir, pl, ph, rw] = await Promise.all(['data/contribute.json', 'data/directory.json', 'data/places.json', 'data/phrases.json', 'data/rewards.json'].map(u => O.loadJSON(u)));
      cfg = c; D = { directory: dir, places: pl, phrases: ph, tr: null }; R = rw;
    } catch (e) { document.getElementById('page-rest').replaceChildren(el('p', { class: 'empty wrap', text: 'This page could not load: ' + e.message })); return; }
    const g = gaps(), pct = completeness(g);
    const people = (cfg.contributors || []);
    // The heading is already in the page (contribute.html), so it shows at once; only the parts that depend on data change here.
    const lede = document.getElementById('contrib-lede');
    if (lede && (R.coming_soon || R.cashout_open)) lede.textContent = 'You know your town, your language and your road home better than any guidebook. Fill a gap, check a translation, lend your voice' + (R.coming_soon ? '. Rewards in birr are coming soon.' : ', and earn points you can turn into birr.');
    const pb = document.getElementById('contrib-points'); if (pb && R.coming_soon) pb.textContent = 'Rewards: coming soon';
    const ring = document.getElementById('contrib-ring');
    if (ring) { ring.setAttribute('aria-label', 'Little Oromia is ' + pct + ' percent complete'); ring.style.setProperty('--p', pct); ring.querySelector('strong').textContent = pct + '%'; }
    document.getElementById('page-rest').replaceChildren(
      el('section', { class: 'section deep', id: 'wanted' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Barbaachisaa · Most wanted' }),
        el('h2', { class: 'section-title', text: 'Where your help counts most' }),
        el('div', { class: 'wanted' }, g.map(x => el('a', { class: 'want', href: x.href }, [
          el('span', { class: 'want-ico', 'aria-hidden': 'true', text: x.icon }),
          el('span', { class: 'want-n', id: x.id || null, text: x.pending ? '…' : String(x.n) }),
          el('span', { class: 'want-what', text: x.what }),
          el('span', { class: 'want-bar', 'aria-hidden': 'true' }, [el('i', { style: '--w:' + Math.round((1 - x.n / x.total) * 100) + '%' })]),
          el('span', { class: 'want-where', text: x.where + ' →' }),
          rate(x.reward) ? el('span', { class: 'want-etb', text: '+' + pts(rate(x.reward)) + (x.reward === 'translation' ? ' / 20 lines' : '') }) : null
        ])))
      ])]),
      rewards(),
      el('section', { class: 'section deep' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Hojiiwwan · Missions' }),
        el('h2', { class: 'section-title', text: 'Pick a mission' }),
        el('div', { class: 'missions' }, [
          el('a', { class: 'mission', href: 'review', style: '--c:#0F7A4F' }, [el('span', { class: 'mission-ico', 'aria-hidden': 'true', text: '✎' }), el('h3', { text: 'Translator' }), el('p', { text: 'Read the English beside our draft Afaan Oromoo, Amharic, Arabic, Chinese or French, then tap Correct or fix it. Ten minutes makes a difference.' }), el('span', { class: 'mission-go', text: 'Start reviewing →' })]),
          el('a', { class: 'mission', href: '#voice', style: '--c:#0B5D3B' }, [el('span', { class: 'mission-ico', 'aria-hidden': 'true', text: '🎙' }), el('h3', { text: 'Voice' }), el('p', { text: 'Record how a phrase really sounds, right here in your browser, so learners hear a native speaker.' }), el('span', { class: 'mission-go', text: 'Record a phrase →' })]),
          el('a', { class: 'mission', href: '#suggest', style: '--c:#7A4A0E' }, [el('span', { class: 'mission-ico', 'aria-hidden': 'true', text: '⌖' }), el('h3', { text: 'Local guide' }), el('p', { text: 'Add an address, a place, a photo, a proverb or a song from your town, or fix something that’s wrong.' }), el('span', { class: 'mission-go', text: 'Add something →' })])
        ])
      ])]),
      el('section', { class: 'section', id: 'voice' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Sagalee · Voice' }),
        el('h2', { class: 'section-title', text: 'Lend your voice' }),
        recorder()
      ])]),
      el('section', { class: 'section deep' }, [el('div', { class: 'wrap contrib-grid' }, [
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
      el('section', { class: 'section' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Galata · Thank you' }),
        el('h2', { class: 'section-title', text: 'The people building Little Oromia' }),
        people.length
          ? el('ul', { class: 'wall' }, people.map(p => el('li', {}, [el('strong', { text: p.name }), el('small', { text: [p.city, p.helped].filter(Boolean).join(' · ') })])))
          : el('div', { class: 'wall-empty' }, [el('p', { text: 'This wall is waiting for its first names. Send a suggestion and tick “Thank me by name” to be one of them.' })])
      ])])
    );
    drawBadges(); drawMine();
    // Now the translation count (about 280 KB of files, so only after everything else is on screen)
    const later = window.requestIdleCallback || (f => setTimeout(f, 300));
    later(() => O.loadAllTranslations().then(tr => {
      D.tr = tr;
      const n = Object.entries(tr).filter(([k]) => k !== '_howto').reduce((s, [, v]) => s + Object.keys(v || {}).length, 0);
      const box = document.getElementById('tr-count'); if (box) box.textContent = String(n);
    }).catch(() => { const box = document.getElementById('tr-count'); if (box) box.textContent = '—'; }));
    if (location.hash) { const t = document.querySelector(location.hash); if (t) setTimeout(() => t.scrollIntoView(), 50); }
  });
})();
