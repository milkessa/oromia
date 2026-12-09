/* Visitor feedback for the first weeks (settings: data/feedback.json).
 * 1. A thin "beta" bar under the header with a link to give feedback. Dismissible, stays dismissed.
 * 2. After a visitor's second page or ~40 seconds, a small card in the corner: three one-tap answers,
 *    then an optional comment. Asked once per visitor; never covers the page or takes focus.
 * 3. The guides' "Was this useful?" votes are sent too.
 * Answers go to a Google Form (recorded in the background) or a Tally form (opened, pre-filled).
 * Nothing shows until a destination is set, and everything switches off after the end date. */
(function () {
  'use strict';
  const O = window.Oromia; if (!O) return;
  const { el, store } = O;
  const page = (location.pathname.split('/').pop() || 'index.html') + location.search;
  const lang = document.documentElement.lang || 'en';
  const siteName = () => { const w = document.querySelector('.logo-word'); return w ? w.textContent.trim() : 'this site'; };

  O.loadJSON('data/feedback.json').then(cfg => {
    const et = O.ethiopian.now(), pad = n => String(n).padStart(2, '0'), today = et.y + '-' + pad(et.m) + '-' + pad(et.d);
    if ((cfg.start && today < cfg.start) || (cfg.end && today > cfg.end)) return;

    // Work out where answers go. A Google pre-filled link gives the form action and the entry id of each question, in order.
    let google = null;
    if (cfg.google_prefilled_link) {
      try {
        const u = new URL(cfg.google_prefilled_link);
        const ids = [...u.searchParams.keys()].filter(k => /^entry\.\d+$/.test(k));
        if (ids.length >= 1) google = { action: u.origin + u.pathname.replace(/\/viewform$/, '/formResponse'), ids };
      } catch (e) { /* bad link: ignore */ }
    }
    const tally = !google && cfg.tally_form ? cfg.tally_form : null;
    if (!google && !tally) return;

    const send = d => {
      const data = { rating: d.rating || '', comment: d.comment || '', page: d.page || page, lang, kind: d.kind || 'site' };
      if (google) {
        const body = new URLSearchParams();
        [data.rating, data.comment, data.page + (data.kind !== 'site' ? ' (' + data.kind + ')' : ''), data.lang].forEach((v, i) => { if (google.ids[i]) body.append(google.ids[i], v); });
        return fetch(google.action, { method: 'POST', mode: 'no-cors', body }).then(() => true).catch(() => false);
      }
      window.open('https://tally.so/r/' + encodeURIComponent(tally) + '?' + new URLSearchParams(data), '_blank', 'noopener');
      return Promise.resolve(true);
    };
    O.sendFeedback = send;

    /* ---------- 3. Guide votes ---------- */
    window.addEventListener('oromia:helpful', e => { if (google) send({ kind: 'guide', rating: e.detail.vote === 'yes' ? 'Helpful' : 'Not helpful', page: e.detail.page }); });

    /* ---------- 2. The one-tap card ---------- */
    const card = el('section', { class: 'fb-card', 'aria-label': 'Feedback', hidden: true });
    const close = remember => { card.classList.remove('in'); setTimeout(() => { card.hidden = true; }, 200); if (remember) store.set('oromia.fb.asked', true); };
    const drawThanks = text => card.replaceChildren(el('p', { class: 'fb-q', text }), el('button', { class: 'fb-x', type: 'button', 'aria-label': 'Close', text: '×', onclick: () => close(true) }));
    const drawComment = rating => {
      const box = el('textarea', { class: 'fb-text', rows: '3', placeholder: 'What should we fix or add? (optional)', 'aria-label': 'What should we fix or add?' });
      card.replaceChildren(
        el('button', { class: 'fb-x', type: 'button', 'aria-label': 'Close', text: '×', onclick: () => close(true) }),
        el('p', { class: 'fb-q', text: rating ? 'Thanks! Anything we should fix or add?' : 'What should we fix or add?' }),
        box,
        el('div', { class: 'fb-row' }, [
          el('button', { class: 'btn btn-red fb-send', type: 'button', text: 'Send', onclick: () => {
            if (!box.value.trim()) { if (rating) { drawThanks('Galatoomi! Thank you.'); setTimeout(() => close(true), 1800); } else box.focus(); return; }
            send({ rating: rating || '', comment: box.value.trim() }).then(() => { drawThanks('Galatoomi! We read every message.'); setTimeout(() => close(true), 2200); });
          } }),
          el('button', { class: 'btn btn-line', type: 'button', text: rating ? 'No thanks' : 'Cancel', onclick: () => close(!!rating) })
        ]));
      box.focus();
    };
    const drawAsk = () => {
      card.replaceChildren(
        el('button', { class: 'fb-x', type: 'button', 'aria-label': 'Not now', text: '×', onclick: () => close(true) }),
        el('p', { class: 'fb-q', text: 'How is ' + siteName() + ' so far?' }),
        el('div', { class: 'fb-faces', role: 'group', 'aria-label': 'Your rating' }, [['😀', 'Great'], ['😐', 'Okay'], ['🙁', 'Not good']].map(([f, label]) =>
          el('button', { class: 'fb-face', type: 'button', onclick: () => {
            if (tally) { send({ rating: label }); drawThanks('Thanks! Finish in the form that just opened.'); setTimeout(() => close(true), 2500); return; }
            send({ rating: label }); drawComment(label);
          } }, [el('span', { class: 'fb-emoji', 'aria-hidden': 'true', text: f }), el('span', { text: label })]))),
        el('p', { class: 'fb-note', text: 'Anonymous. Takes one tap.' })
      );
    };
    const open = mode => {
      if (!card.isConnected) document.body.append(card);
      if (mode === 'comment' && google) drawComment(''); else if (mode === 'comment') { send({ kind: 'bar' }); return; } else drawAsk();
      card.hidden = false; requestAnimationFrame(() => card.classList.add('in'));
    };
    card.addEventListener('keydown', e => { if (e.key === 'Escape') close(true); });

    if (!store.get('oromia.fb.asked', false)) {
      const pages = store.get('oromia.fb.pages', 0) + 1; store.set('oromia.fb.pages', pages);
      const ready = () => { if (!store.get('oromia.fb.asked', false) && card.hidden !== false) open('ask'); };
      if (pages >= (cfg.ask_after_pages || 2)) setTimeout(ready, 4000);
      else setTimeout(ready, (cfg.ask_after_seconds || 40) * 1000);
    }

    /* ---------- 1. The beta bar ---------- */
    if (!store.get('oromia.fb.bar', false)) {
      const header = document.querySelector('.site-header');
      const bar = el('div', { class: 'beta-bar', role: 'region', 'aria-label': 'Beta notice' }, [el('div', { class: 'wrap beta-row' }, [
        el('span', { class: 'beta-tag', text: 'Beta' }),
        el('p', {}, [siteName() + ' is new. ', el('button', { class: 'beta-link', type: 'button', text: 'Tell us what you think', onclick: () => open('comment') })]),
        el('button', { class: 'beta-x', type: 'button', 'aria-label': 'Hide this notice', text: '×', onclick: () => { store.set('oromia.fb.bar', true); bar.remove(); } })
      ])]);
      if (header) header.after(bar);
    }
  }).catch(() => {});
})();
