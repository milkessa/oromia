/* Open tasks on the Contribute page: what is missing or unconfirmed, each with a button that opens the form.
   Worked out from the data files, so the list shrinks as gaps are filled. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON } = O;
  let section = null;

  const task = (title, sub, href, action) => el('li', {}, [el('span', {}, [el('strong', { text: title }), sub ? el('small', { text: sub }) : null]), el('a', { class: 'btn btn-line', href, text: action, 'aria-label': action + ': ' + title })]);
  const group = (title, list, more) => list.length ? el('details', { class: 'task-group', open: true }, [
    el('summary', {}, [el('strong', { text: title }), el('span', { class: 'note', text: ' ' + (list.length + more) })]),
    el('ul', { class: 'todo-list' }, list),
    more ? el('p', { class: 'note', text: more + ' more like this.' }) : null
  ]) : null;

  async function build() {
    const [dr, pl, ph] = await Promise.all(['directory', 'places', 'phrases'].map(f => loadJSON('data/' + f + '.json')));
    const href = o => O.tellHref({ ...o, page: 'contribute#tasks' });
    const missing = dr.entries.filter(e => !e.phone);
    const confirm = dr.entries.filter(e => e.phone && ((e.checks || {}).phone || {}).status !== 'verified');
    const phrases = ph.groups.flatMap(g => g.items).filter(p => !p.checked);
    const fees = pl.places.filter(p => !p.fee);
    const N = 6;
    return el('section', { class: 'section', id: 'tasks', 'aria-labelledby': 'tasks-h' }, [el('div', { class: 'wrap' }, [
      el('h2', { class: 'section-title', id: 'tasks-h', text: 'Open tasks' }),
      el('p', { class: 'lede-sm', text: 'Gaps we know about. Each answer goes to the editors first. Tick “Collect points” on the form to earn points; turning points into birr is not open yet.' }),
      group('Phone numbers we still need', missing.slice(0, N).map(e => task(e.name, e.city, href({ type: 'address', item: e.name, missing: 'phone number' }), 'I know it')), Math.max(0, missing.length - N)),
      group('Numbers to confirm by calling', confirm.slice(0, N).map(e => task(e.name, e.phone, href({ type: 'address', item: e.name + ' ' + e.phone, missing: 'confirmed by calling' }), 'I called it')), Math.max(0, confirm.length - N)),
      group('Phrases waiting for a native speaker', phrases.slice(0, N).map(p => task(p.om, p.en, href({ type: 'translation', item: p.om + ' = ' + p.en, missing: 'native speaker check' }), 'Check it')), Math.max(0, phrases.length - N)),
      group('Entry fees we don’t know yet', fees.slice(0, N).map(p => task(p.name, p.type || '', href({ type: 'place', item: p.name, missing: 'entry fee' }), 'I know it')), Math.max(0, fees.length - N)),
      el('p', { class: 'note' }, ['How the site labels what it knows: ', el('a', { href: 'trust', text: 'How we check our information' }), '.'])
    ])]);
  }

  function place() {
    const page = document.getElementById('page-rest') || document.getElementById('page');
    if (!page || !section || page.querySelector('#tasks') || page.querySelector('.count:only-child')) return;
    page.append(section);
    if (location.hash === '#tasks') section.scrollIntoView();
  }
  document.addEventListener('DOMContentLoaded', async () => {
    try { section = await build(); } catch (e) { return; }
    place();
    new MutationObserver(place).observe(document.getElementById('page-rest') || document.getElementById('page'), { childList: true });
  });
})();
