/* Review translations: native speakers read each English line beside its draft Afaan Oromoo or Amharic
 * and mark it correct or suggest a better one. Progress stays on this device until they send it. */
(function () {
  const O = window.Oromia;
  const { el } = O;
  const KEY = 'oromia.review';
  let tr = {}, cfg = {}, lang = O.store.get('oromia.reviewLang', 'om'), filter = 'todo', i = 0;
  const reviews = () => O.store.get(KEY, {});
  const save = r => O.store.set(KEY, r);
  const id = (l, en) => l + '|' + en;
  const LABEL = { om: 'Afaan Oromoo', am: 'Amharic', ar: 'Arabic', zh: 'Chinese', fr: 'French' };

  function list() {
    const r = reviews();
    return Object.entries(tr[lang] || {}).map(([en, draft]) => ({ en, draft, r: r[id(lang, en)] }))
      .filter(x => filter === 'all' || (filter === 'todo' ? !x.r : !!x.r));
  }

  function draw() {
    const all = Object.keys(tr[lang] || {}), r = reviews();
    const done = all.filter(en => r[id(lang, en)]).length;
    const L = list();
    if (i >= L.length) i = Math.max(0, L.length - 1);
    const x = L[i];
    document.getElementById('rv-progress').replaceChildren(
      el('div', { class: 'explore-bar' }, [el('span', { style: '--p:' + Math.round(done / Math.max(1, all.length) * 100) + '%' })]),
      el('p', { class: 'note', text: done + ' of ' + all.length + ' ' + LABEL[lang] + ' lines reviewed on this device.' })
    );
    const card = document.getElementById('rv-card');
    if (!x) { card.replaceChildren(el('div', { class: 'rv-done' }, [el('p', { class: 'rv-big', text: 'Galatoomi!' }), el('p', { text: filter === 'todo' ? 'You have reviewed every line in this list. Send your review below.' : 'Nothing here yet.' })])); drawSend(); return; }
    const fix = el('textarea', { class: 'select', rows: '3', placeholder: 'Your better ' + LABEL[lang] + '…', 'aria-label': 'Your suggestion' });
    if (x.r && x.r.fix) fix.value = x.r.fix;
    const fixBox = el('div', { class: 'rv-fix', hidden: !(x.r && x.r.fix) }, [fix, el('button', { class: 'btn btn-red', type: 'button', onclick: () => { if (!fix.value.trim()) return; const rr = reviews(); rr[id(lang, x.en)] = { ok: false, fix: fix.value.trim() }; save(rr); next(); } }, ['Save my fix'])]);
    card.replaceChildren(...[
      el('p', { class: 'rv-count', text: (i + 1) + ' / ' + L.length }),
      el('div', { class: 'rv-pair' }, [
        el('div', {}, [el('small', { text: 'English' }), el('p', { class: 'rv-en', text: x.en })]),
        el('div', {}, [el('small', { text: LABEL[lang] + ' (draft)' }), el('p', { class: 'rv-draft', lang, text: x.draft })])
      ]),
      x.r ? el('p', { class: 'rv-status ' + (x.r.ok ? 'ok' : 'fix'), text: x.r.ok ? '✓ You marked this correct' : '✎ Your fix: ' + x.r.fix }) : null,
      el('div', { class: 'rv-actions' }, [
        el('button', { class: 'btn btn-red', type: 'button', onclick: () => { const rr = reviews(); rr[id(lang, x.en)] = { ok: true }; save(rr); next(); } }, ['✓ Correct']),
        el('button', { class: 'btn btn-line', type: 'button', onclick: () => { fixBox.hidden = false; fix.focus(); } }, ['✎ Needs a fix']),
        el('button', { class: 'btn btn-line', type: 'button', onclick: next }, ['Skip'])
      ]),
      fixBox,
      el('div', { class: 'rv-nav' }, [
        el('button', { class: 'mp-btn small light', type: 'button', 'aria-label': 'Previous line', onclick: () => { i = Math.max(0, i - 1); draw(); }, text: '←' }),
        el('button', { class: 'mp-btn small light', type: 'button', 'aria-label': 'Next line', onclick: next, text: '→' })
      ])
    ].filter(Boolean));
    drawSend();
  }
  function next() { const L = list(); if (filter === 'todo') { draw(); return; } i = Math.min(L.length - 1, i + 1); draw(); }

  function summary() {
    const r = reviews();
    const lines = Object.entries(r).filter(([k]) => k.startsWith(lang + '|')).map(([k, v]) => (v.ok ? '✓ ' : '✎ ') + k.slice(3) + (v.ok ? '' : '  →  ' + v.fix));
    return { count: lines.length, fixes: lines.filter(l => l.startsWith('✎')).length, text: LABEL[lang] + ' review from oromiyaa.et\n\n' + lines.join('\n') };
  }
  function drawSend() {
    const s = summary();
    const box = document.getElementById('rv-send');
    const msg = el('p', { class: 'note', 'aria-live': 'polite' });
    const name = el('input', { class: 'select', placeholder: 'Your name (optional)', 'aria-label': 'Your name' });
    box.replaceChildren(
      el('h3', { text: s.count ? 'Send your review: ' + s.count + ' lines, ' + s.fixes + (s.fixes === 1 ? ' fix' : ' fixes') : 'Your review will appear here' }),
      s.count ? el('div', { class: 'row' }, [
        name,
        el('button', { class: 'btn btn-red', type: 'button', onclick: () => {
          const google = O.googleForm(cfg.google_prefilled_link);
          if (google) {
            // Same private form as the Contribute page: Type, Subject, Details, Name, Credit me, Reward, Phone, Page, Language.
            google(['Translation review', LABEL[lang] + ' review (' + s.count + ' lines)', s.text, name.value, '', '', '', 'review.html', lang]);
            msg.textContent = 'Sent to the team. Galatoomi! They will go through your notes.';
            O.store.set('oromia.contribs', O.store.get('oromia.contribs', 0) + 1);
            return;
          }
          const file = new Blob([s.text], { type: 'text/plain' });
          const a = el('a', { href: URL.createObjectURL(file), download: 'oromia-review-' + lang + '.txt' }); document.body.append(a); a.click(); a.remove();
          if (cfg.tally_form) {
            const q = new URLSearchParams({ type: 'translation', item: LABEL[lang] + ' review (' + s.count + ' lines)', details: s.text.slice(0, 1500) + (s.text.length > 1500 ? '\n… (full list in the attached file)' : ''), name: name.value });
            window.open('https://tally.so/r/' + cfg.tally_form + '?' + q.toString(), '_blank', 'noopener');
            msg.textContent = 'Your review file is downloaded and the form is open: attach the file there and submit.';
          } else {
            msg.textContent = 'Your review file is downloaded. Send it to the team.';
          }
          O.store.set('oromia.contribs', O.store.get('oromia.contribs', 0) + 1);
        } }, ['Send review']),
        el('button', { class: 'btn btn-line', type: 'button', onclick: ev => { const b = ev.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to clear'; return; } save(Object.fromEntries(Object.entries(reviews()).filter(([k]) => !k.startsWith(lang + '|')))); i = 0; draw(); } }, ['Start over'])
      ]) : el('p', { class: 'note', text: 'Mark a few lines, then send them all at once. Nothing leaves your device until you press Send.' }),
      msg
    );
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try { [tr, cfg] = await Promise.all([O.loadJSON('data/translations.json'), O.loadJSON('data/contribute.json')]); } catch (e) { document.getElementById('page').replaceChildren(el('p', { class: 'empty', text: 'Could not load: ' + e.message })); return; }
    const langPills = el('div', { class: 'pill-group', role: 'group', 'aria-label': 'Language' });
    const filterPills = el('div', { class: 'pill-group', role: 'group', 'aria-label': 'Show' });
    const drawPills = () => {
      langPills.replaceChildren(...[['om', 'Afaan Oromoo'], ['am', 'Amharic'], ['ar', 'Arabic'], ['zh', 'Chinese'], ['fr', 'French']].map(([k, l]) => el('button', { class: 'pill', 'aria-pressed': String(lang === k), onclick: () => { lang = k; O.store.set('oromia.reviewLang', k); i = 0; drawPills(); draw(); } }, [l])));
      filterPills.replaceChildren(...[['todo', 'Not reviewed'], ['done', 'Reviewed'], ['all', 'All']].map(([k, l]) => el('button', { class: 'pill', 'aria-pressed': String(filter === k), onclick: () => { filter = k; i = 0; drawPills(); draw(); } }, [l])));
    };
    drawPills();
    document.getElementById('page').replaceChildren(el('div', { class: 'wrap', style: { paddingBottom: '72px' } }, [
      el('div', { class: 'page-head' }, [
        el('p', { class: 'kicker', text: 'Hiiktota · Translators' }),
        el('h1', { text: 'Check our Afaan Oromoo and Amharic' }),
        el('p', { text: 'Every line below is a draft that needs a native speaker. Read the English, then tap Correct or write a better version. Your progress is saved on this device; send everything when you’re done.' })
      ]),
      el('div', { class: 'rv-tools' }, [langPills, filterPills]),
      el('div', { id: 'rv-progress', class: 'rv-progress' }),
      el('div', { id: 'rv-card', class: 'rv-card' }),
      el('div', { id: 'rv-send', class: 'rv-send' }),
      el('p', { class: 'note', style: { marginTop: '18px' } }, ['Keyboard: ', el('kbd', { text: 'C' }), ' correct · ', el('kbd', { text: 'F' }), ' fix · ', el('kbd', { text: '→' }), ' skip.'])
    ]));
    document.addEventListener('keydown', e => {
      if (/input|textarea/i.test(e.target.tagName)) return;
      const b = document.querySelectorAll('.rv-actions button');
      if (e.key === 'c' && b[0]) b[0].click(); else if (e.key === 'f' && b[1]) b[1].click(); else if (e.key === 'ArrowRight' && b[2]) b[2].click();
    });
    draw();
  });
})();
