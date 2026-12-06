/* Suggest a change: builds a pre-filled GitHub issue, so every suggestion is public, tracked and reviewed by the team.
 * Nothing is sent from this page itself. */
(function () {
  const O = window.Oromia;
  const { el } = O;
  const REPO = 'https://github.com/milkessa/oromia/issues/new';
  const TYPES = [
    ['address', 'Fix or add an address', 'Name, city, street or landmark, phone, website — and how you know it is right.'],
    ['place', 'Suggest a place to visit', 'Name, zone, what makes it special, how to get there, best season.'],
    ['translation', 'Improve a translation', 'Which page, the current words, and your better Afaan Oromoo or Amharic.'],
    ['music', 'Music and artists', 'Artist name and their official channel links.'],
    ['video', 'Suggest a film or vlog', 'The YouTube link, the place it shows, and who made it.'],
    ['operator', 'List a tour operator', 'Company name, licence number, office address, website, and the trips you run in Oromia.'],
    ['proverb', 'Send a mammaaksa', 'The proverb in Afaan Oromoo, its meaning in English, and where it comes from.'],
    ['photo', 'Offer a photo', 'What it shows, who took it, and whether you give permission to use it with credit.'],
    ['error', 'Something is wrong', 'The page, what you saw, and what you expected.']
  ];

  document.addEventListener('DOMContentLoaded', () => {
    let type = new URLSearchParams(location.search).get('type') || 'address';
    if (!TYPES.some(t => t[0] === type)) type = 'address';
    const pills = el('div', { class: 'pill-group', role: 'group', 'aria-label': 'What is it about?' });
    const hint = el('p', { class: 'note' });
    const title = el('input', { id: 'c-title', class: 'select', required: true, maxlength: '120', placeholder: 'A short title' });
    const body = el('textarea', { id: 'c-body', class: 'select', rows: '8', required: true });
    const page = el('input', { id: 'c-page', class: 'select', value: document.referrer && document.referrer.startsWith(location.origin) ? document.referrer : '', placeholder: 'Which page? (optional)' });
    const drawPills = () => {
      pills.replaceChildren(...TYPES.map(([id, label]) => el('button', { type: 'button', class: 'pill', 'aria-pressed': String(type === id), onclick: () => { type = id; drawPills(); } }, [label])));
      const t = TYPES.find(x => x[0] === type);
      hint.textContent = 'Please include: ' + t[2];
      body.placeholder = t[2];
    };
    drawPills();
    const form = el('form', { class: 'contrib' }, [
      el('label', { class: 'age-label', text: 'What is it about?' }), pills, hint,
      el('label', { for: 'c-title', class: 'age-label', text: 'Title' }), title,
      el('label', { for: 'c-body', class: 'age-label', text: 'Details' }), body,
      el('label', { for: 'c-page', class: 'age-label', text: 'Page' }), page,
      el('div', { class: 'row' }, [
        el('button', { class: 'btn btn-red', type: 'submit', text: 'Continue on GitHub' }),
        el('button', { class: 'btn btn-line', type: 'button', onclick: () => {
          const txt = title.value + '\n\n' + body.value + (page.value ? '\n\nPage: ' + page.value : '');
          (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { copied.textContent = 'Copied. Paste it in an email or message to the team.'; }, () => { copied.textContent = 'Select the text above and copy it.'; });
        } }, ['Copy the text instead'])
      ]),
      (copied => copied)(el('p', { class: 'note', 'aria-live': 'polite' }))
    ]);
    const copied = form.lastChild;
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      if (!title.value.trim() || !body.value.trim()) { copied.textContent = 'Please add a title and some details.'; return; }
      const label = TYPES.find(x => x[0] === type)[1];
      const text = '**Type:** ' + label + '\n\n' + body.value + (page.value ? '\n\n**Page:** ' + page.value : '') + '\n\n_Sent from oromia.et_';
      window.open(REPO + '?title=' + encodeURIComponent('[' + type + '] ' + title.value) + '&body=' + encodeURIComponent(text), '_blank', 'noopener');
    });
    document.getElementById('page').replaceChildren(el('div', { class: 'wrap' }, [
      el('div', { class: 'page-head' }, [
        el('p', { class: 'kicker', text: 'Gumaacha · Contribute' }),
        el('h1', { text: 'Help build little Oromia' }),
        el('p', { text: 'This site grows with the people who know Oromia best. Every suggestion becomes a public note on GitHub that the team reviews before anything changes.' })
      ]),
      form,
      el('p', { class: 'note', style: { margin: '20px 0 64px' }, text: 'You need a free GitHub account to post. Please don’t share private phone numbers or personal details of other people.' })
    ]));
  });
})();
