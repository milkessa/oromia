/* How we check our information: four statuses, and where each part of the site stands today,
   counted live from the data files. Open tasks live on the Contribute page, not here. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON } = O;

  const LANGS = [['om', 'Afaan Oromoo'], ['am', 'Amharic'], ['ar', 'Arabic'], ['zh', 'Chinese'], ['fr', 'French']];
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

  // One row: a label, a four-part bar, and the numbers in words (the bar is decoration; the words carry it).
  function bar(label, n) {
    const total = n.verified + n.source + n.conflict + n.awaiting;
    return el('div', { class: 'tr-row' }, [
      el('p', { class: 'tr-label' }, [el('strong', { text: O.tf(label) }), el('span', { text: O.tf('{n} in total', { n: total }) })]),
      el('div', { class: 'tr-bar', 'aria-hidden': 'true' }, ['verified', 'source', 'conflict', 'awaiting'].map(k => el('span', { class: { verified: 'ok', source: 'src', conflict: 'conflict', awaiting: 'tbc' }[k], style: { width: pct(n[k], total) + '%' } }))),
      el('p', { class: 'tr-nums' }, [O.tf('{v} verified · {s} with a source · {c} where sources disagree · {a} awaiting verification', { v: n.verified, s: n.source, c: n.conflict, a: n.awaiting })])
    ]);
  }
  const count = list => { const n = { verified: 0, source: 0, conflict: 0, awaiting: 0 }; list.forEach(st => { n[st in n ? st : 'awaiting']++; }); return n; };

  async function draw() {
    const box = document.getElementById('trust-body');
    let dr, pl, ph, em, langs;
    try {
      [dr, pl, ph] = await Promise.all(['directory', 'places', 'phrases'].map(f => loadJSON('data/' + f + '.json')));
      em = await O.emergency();
      langs = await Promise.all(LANGS.map(([l]) => loadJSON('data/i18n/' + l + '.json').then(d => Object.keys(d).filter(k => k !== '_howto').length).catch(() => null)));
    } catch (e) {
      box.replaceChildren(el('p', { class: 'empty', text: O.tf('The figures could not load.') + ' ' + e.message }));
      return;
    }
    const entries = dr.entries;
    // Each field is counted on its own: a phone number and an address can have different statuses.
    const phones = count(entries.filter(e => e.phone).map(e => ((e.checks || {}).phone || {}).status));
    const addresses = count(entries.filter(e => e.address).map(e => ((e.checks || {}).address || {}).status));
    const emergency = count(em.map(x => ((x.checks || {}).phone || {}).status));
    const noPhone = entries.filter(e => !e.phone).length;
    const places = pl.places;
    const pS = places.filter(p => (p.sources && p.sources.length) || p.source).length;
    const items = ph.groups.flatMap(g => g.items);
    const phV = items.filter(p => p.checked).length;
    const voiced = items.filter(p => p.audio).length;

    box.replaceChildren(
      el('h2', { class: 'section-title trust-h', text: 'Four statuses' }),
      el('p', { class: 'lede-sm', text: 'Each fact gets its own status. A phone number can be verified while the address next to it is still waiting.' }),
      el('ul', { class: 'trust-key' }, [
        el('li', {}, [el('span', { class: 'tbadge ok', text: 'Verified' }), el('span', { text: 'An editor confirmed it, and the entry says how and when (for example: phoned on a given date).' })]),
        el('li', {}, [el('span', { class: 'tbadge src', text: 'Source available' }), el('span', { text: 'It comes from a page you can open, such as the organisation’s own website or a government travel page. Not yet confirmed by our editors. A website link on its own does not count as a source for a number or an address.' })]),
        el('li', {}, [el('span', { class: 'tbadge conflict', text: 'Sources disagree' }), el('span', { text: 'Official sources give different answers. We show every one, with links, until an editor confirms which is right.' })]),
        el('li', {}, [el('span', { class: 'tbadge tbc', text: 'Awaiting verification' }), el('span', { text: 'We have no confirmation or source yet. We never guess a number, a price or an address: if we don’t know, it says so.' })])
      ]),

      el('h2', { class: 'section-title trust-h', text: 'Where things stand' }),
      bar('Emergency numbers', emergency),
      bar('Directory phone numbers', phones),
      bar('Directory addresses', addresses),
      el('p', { class: 'note', text: O.tf('{n} of {t} directory entries have no phone number yet.', { n: noPhone, t: entries.length }) }),
      bar('Place guides', { verified: 0, source: pS, conflict: 0, awaiting: places.length - pS }),
      bar('Phrases (native-speaker check)', { verified: phV, source: 0, conflict: 0, awaiting: items.length - phV }),
      el('p', { class: 'note', text: O.tf('{n} of {t} phrases have a recording by a native speaker.', { n: voiced, t: items.length }) }),

      el('h2', { class: 'section-title trust-h', text: 'Translations' }),
      el('p', { class: 'lede-sm', text: 'Every language other than English is a draft. None has been signed off by a native speaker yet, and text without a translation stays in English.' }),
      el('table', { class: 'trust-table' }, [
        el('thead', {}, [el('tr', {}, [el('th', { scope: 'col', text: 'Language' }), el('th', { scope: 'col', text: 'Lines translated' }), el('th', { scope: 'col', text: 'Native review' })])]),
        el('tbody', {}, LANGS.map(([l, name], i) => el('tr', {}, [el('th', { scope: 'row', text: name }), el('td', { text: langs[i] == null ? 'Could not load' : langs[i].toLocaleString('en-US') }), el('td', { text: 'Not yet' })])))
      ]),

      el('div', { class: 'trust-help' }, [
        el('h2', { text: 'Can you help close a gap?' }),
        el('p', { text: 'The open tasks (missing numbers, numbers to confirm by phone, phrases to check) are on the Contribute page.' }),
        el('p', { class: 'note', text: 'Points for accepted contributions are recorded now, but turning them into birr is not open yet. We will announce when it starts.' }),
        el('a', { class: 'btn btn-red', href: 'contribute#tasks', text: 'See open tasks' })
      ])
    );
  }

  document.addEventListener('DOMContentLoaded', draw);
})();
