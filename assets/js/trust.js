/* How we check our information: three statuses, and where each part of the site stands today,
   counted live from the data files. Open tasks live on the Contribute page, not here. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON } = O;

  const LANGS = [['om', 'Afaan Oromoo'], ['am', 'Amharic'], ['ar', 'Arabic'], ['zh', 'Chinese'], ['fr', 'French']];
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

  // One row: a label, a three-part bar, and the numbers in words (the bar is decoration; the words carry it).
  function bar(label, v, s, a) {
    const total = v + s + a;
    return el('div', { class: 'tr-row' }, [
      el('p', { class: 'tr-label' }, [el('strong', { text: label }), el('span', { text: total + ' in total' })]),
      el('div', { class: 'tr-bar', 'aria-hidden': 'true' }, [
        el('span', { class: 'ok', style: { width: pct(v, total) + '%' } }), el('span', { class: 'src', style: { width: pct(s, total) + '%' } }), el('span', { class: 'tbc', style: { width: pct(a, total) + '%' } })
      ]),
      el('p', { class: 'tr-nums' }, [v + ' verified · ' + s + ' with a source · ' + a + ' awaiting verification'])
    ]);
  }

  async function draw() {
    const box = document.getElementById('trust-body');
    let dr, pl, ph, langs;
    try {
      [dr, pl, ph] = await Promise.all(['directory', 'places', 'phrases'].map(f => loadJSON('data/' + f + '.json')));
      langs = await Promise.all(LANGS.map(([l]) => loadJSON('data/i18n/' + l + '.json').then(d => Object.keys(d).filter(k => k !== '_howto').length).catch(() => null)));
    } catch (e) {
      box.replaceChildren(el('p', { class: 'empty', text: 'The figures could not load. ' + e.message }));
      return;
    }
    const entries = dr.entries;
    const dV = entries.filter(e => e.verified_how && e.checked).length;
    const dS = entries.filter(e => !(e.verified_how && e.checked) && (e.source || e.web)).length;
    const dA = entries.length - dV - dS;
    const noPhone = entries.filter(e => !e.phone).length;
    const places = pl.places;
    const pS = places.filter(p => (p.sources && p.sources.length) || p.source).length;
    const items = ph.groups.flatMap(g => g.items);
    const phV = items.filter(p => p.checked).length;
    const voiced = items.filter(p => p.audio).length;

    box.replaceChildren(
      el('h2', { class: 'section-title trust-h', text: 'Three statuses' }),
      el('ul', { class: 'trust-key' }, [
        el('li', {}, [el('span', { class: 'tbadge ok', text: 'Verified' }), el('span', { text: 'An editor confirmed it, and the entry says how and when (for example: phoned on a given date).' })]),
        el('li', {}, [el('span', { class: 'tbadge src', text: 'Source available' }), el('span', { text: 'It comes from a page you can open, such as the organisation’s own website or a government travel page. Not yet confirmed by our editors.' })]),
        el('li', {}, [el('span', { class: 'tbadge tbc', text: 'Awaiting verification' }), el('span', { text: 'We have no confirmation or source yet. We never guess a number, a price or an address: if we don’t know, it says so.' })])
      ]),

      el('h2', { class: 'section-title trust-h', text: 'Where things stand' }),
      bar('Directory entries', dV, dS, dA),
      el('p', { class: 'note', text: noPhone + ' of ' + entries.length + ' entries have no phone number yet. Where sources disagree, the entry says so.' }),
      bar('Place guides', 0, pS, places.length - pS),
      bar('Phrases (native-speaker check)', phV, 0, items.length - phV),
      el('p', { class: 'note', text: voiced + ' of ' + items.length + ' phrases have a recording by a native speaker.' }),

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
