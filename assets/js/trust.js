/* How we check our information: counted live from the site's own data files,
   with the open tasks anyone can help with. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON } = O;

  const stat = (n, label) => el('div', { class: 'trust-stat' }, [el('strong', { text: n }), el('span', { text: label })]);
  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '0%';

  function todo(title, sub, href, action) {
    return el('li', {}, [el('span', {}, [el('strong', { text: title }), sub ? el('small', { text: sub }) : null]), el('a', { class: 'btn btn-line', href, text: action })]);
  }

  async function draw() {
    const box = document.getElementById('trust-body');
    let dr, pl, ph, ev, tr;
    try {
      [dr, pl, ph, ev, tr] = await Promise.all(['directory', 'places', 'phrases', 'events', 'translations'].map(f => loadJSON('data/' + f + '.json')));
    } catch (e) {
      box.replaceChildren(el('p', { class: 'empty', text: 'The figures could not load. ' + e.message }));
      return;
    }
    const entries = dr.entries;
    const withPhone = entries.filter(e => e.phone);
    const confirmed = entries.filter(e => e.checked);
    const fromSite = withPhone.filter(e => !e.checked && e.web);
    const missing = entries.filter(e => !e.phone);
    const places = pl.places;
    const placeSrc = places.filter(p => (p.sources && p.sources.length) || p.source);
    const noFee = places.filter(p => !p.fee);
    const items = ph.groups.flatMap(g => g.items);
    const checkedPh = items.filter(p => p.checked);
    const voiced = items.filter(p => p.audio);
    const langs = Object.keys(tr).filter(k => !k.startsWith('_'));
    const lines = langs.length ? Object.keys(tr[langs[0]] || {}).length : 0;

    box.replaceChildren(
      el('h2', { class: 'section-title', style: { fontSize: '28px' }, text: 'What the labels mean' }),
      el('ul', { class: 'trust-key' }, [
        el('li', {}, [el('span', { class: 'tbadge ok', text: 'Confirmed' }), el('span', { text: 'An editor called or visited, and the date is shown on the entry.' })]),
        el('li', {}, [el('span', { class: 'tbadge src', text: 'From an official source' }), el('span', { text: 'Copied from the organisation’s own website or a public authority, with the link. Not yet confirmed by phone.' })]),
        el('li', {}, [el('span', { class: 'tbadge tbc', text: 'To be confirmed' }), el('span', { text: 'We don’t have it yet, or haven’t been able to check it. We never guess a number, a price or an address.' })])
      ]),

      el('h2', { class: 'section-title', style: { fontSize: '28px' }, text: 'Where things stand today' }),
      el('div', { class: 'trust-stats' }, [
        stat(withPhone.length + ' of ' + entries.length, 'directory entries with a phone number (' + pct(withPhone.length, entries.length) + ')'),
        stat(String(confirmed.length), 'confirmed by an editor, with a date'),
        stat(String(fromSite.length), 'with the organisation’s official website, not yet confirmed by phone'),
        stat(placeSrc.length + ' of ' + places.length, 'place guides that list their sources'),
        stat(checkedPh.length + ' of ' + items.length, 'phrases checked by a native speaker'),
        stat(voiced.length + ' of ' + items.length, 'phrases with a native speaker’s recording'),
        stat(String(langs.length + 1), 'languages, with ' + lines.toLocaleString('en-US') + ' translated lines each, still drafts awaiting native review'),
        stat(String(ev.fixed.length + ev.dated.length), 'holidays and events, dates worked out from the calendars')
      ]),

      el('h2', { class: 'section-title', style: { fontSize: '28px' }, text: 'Help us check' }),
      el('p', { class: 'lede-sm', text: 'Each fix goes to the editors first. Tick “Collect points” on the form to earn points toward birr.' }),
      el('h3', { text: 'Phone numbers we still need' }),
      el('ul', { class: 'todo-list' }, missing.slice(0, 12).map(e => todo(e.name, e.city, O.tellHref({ type: 'address', item: e.name, missing: 'phone number', page: 'trust' }), 'I know it'))),
      missing.length > 12 ? el('p', { class: 'note' }, [(missing.length - 12) + ' more in the ', el('a', { href: 'directory', text: 'directory' }), '.']) : null,
      el('h3', { text: 'Numbers to confirm by phone' }),
      el('ul', { class: 'todo-list' }, fromSite.slice(0, 8).map(e => todo(e.name, e.phone + ' · official website listed', O.tellHref({ type: 'address', item: e.name + ' ' + e.phone, missing: 'confirmed by calling', page: 'trust' }), 'I called it'))),
      el('h3', { text: 'Phrases waiting for a native speaker' }),
      el('ul', { class: 'todo-list' }, items.filter(p => !p.checked).slice(0, 8).map(p => todo(p.om, p.en, O.tellHref({ type: 'translation', item: p.om + ' = ' + p.en, missing: 'native speaker check', page: 'trust' }), 'Check it'))),
      noFee.length ? el('h3', { text: 'Entry fees we don’t know yet' }) : null,
      noFee.length ? el('ul', { class: 'todo-list' }, noFee.slice(0, 8).map(p => todo(p.name, p.type || '', O.tellHref({ type: 'place', item: p.name, missing: 'entry fee', page: 'trust' }), 'I know it'))) : null,
      el('p', { class: 'note', style: { marginTop: '28px' }, text: 'Spotted something wrong anywhere on the site? Use “Report a change” at the bottom of any page.' })
    );
  }

  document.addEventListener('DOMContentLoaded', draw);
})();
