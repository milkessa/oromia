/* Get ready: a checklist for visitors and for diaspora coming home. Ticks are kept on this device. */
(function () {
  const O = window.Oromia;
  const { el } = O;

  const LISTS = {
    visitor: {
      label: 'I’m visiting',
      items: [
        ['passport', 'Passport valid for 6 months', 'It must be valid for at least six months from the day you arrive.'],
        ['visa', 'E-visa from evisa.gov.et only', 'About USD 62 for a 30-day single-entry tourist visa, or USD 152 for 90 days. Approval takes about 3 days; apply 1–2 weeks before you fly. Avoid lookalike sites.', 'https://www.evisa.gov.et'],
        ['advice', 'Check travel advice for each zone', 'Several zones of Oromia are under advisories. See the zone map and your government’s advice.', 'map.html'],
        ['insurance', 'Travel insurance', 'Make sure it covers the areas you plan to visit.'],
        ['apps', 'Install the apps', 'A ride app (RIDE, Feres or Yango), Mengedegna for coaches, the Ethiopian Airlines app and Telegram.', 'apps.html'],
        ['sim', 'Plan your SIM', 'Ethio Telecom and Safaricom both sell SIMs at the airport with your passport. Mobile money (telebirr, M-PESA) needs a local number.'],
        ['money', 'Money plan', 'Change money only at banks and licensed bureaus; street exchange is illegal. Carry birr in small notes.', 'tools.html#money'],
        ['power', 'Plug adapter', '220 V with European-style plugs. Bring a power bank for long road days.'],
        ['offline', 'Save oromiyaa.et offline', 'Add it to your home screen: emergency numbers and your saved places work without signal.'],
        ['words', 'Learn five words', 'Akkam, nagaa, galatoomi, eeyyee, lakki.', 'words.html'],
        ['altitude', 'Plan for the altitude', 'Finfinnee sits at about 2,355 m. Take the first day or two easy and drink plenty of water.'],
        ['dates', 'Check the calendar', 'Holidays close banks and offices and fill the roads. Irreecha is in early October.', 'events.html']
      ]
    },
    diaspora: {
      label: 'I’m coming home',
      items: [
        ['yellow', 'Ethiopian Origin ID (Yellow Card)', 'For foreign nationals of Ethiopian origin. Holders need no entry visa, residence permit or work permit, and invest as domestic investors. Apply through your Ethiopian embassy.', 'https://en.wikipedia.org/wiki/Ethiopian_Origin_ID_Card'],
        ['visa2', 'Or an e-visa', 'Without a Yellow Card or Ethiopian passport, apply at evisa.gov.et only.', 'https://www.evisa.gov.et'],
        ['docs', 'Family documents', 'Bring birth certificates for children, and copies of passports and IDs, kept separately from the originals.'],
        ['advice2', 'Check the road home', 'Look up your home zone’s status before you travel, and ask family about local conditions.', 'map.html'],
        ['money2', 'Send money the legal way', 'Use banks and licensed transfer services. Mobile money (telebirr, M-PESA) needs a local number.', 'tools.html#money'],
        ['sim2', 'Local SIM', 'Buy at the airport or a shop with your passport; keep your number registered for next time.'],
        ['invest', 'Thinking of investing?', 'Start with Invest Oromia for the region’s rules and opportunities.', 'https://investinoromia.et/'],
        ['kids', 'Teach the children a little Afaan Oromoo', 'Start with greetings and numbers, then play the Qubee games together.', 'qubee.html'],
        ['irreecha', 'Plan around Irreecha', 'Early October brings families home. Book flights and cars early.', 'irreecha.html'],
        ['offline2', 'Save emergency numbers', 'Police 991, ambulance 907. Save oromiyaa.et to your home screen.', 'tools.html#emergency']
      ]
    }
  };

  let mode = O.store.get('oromia.readyMode', 'visitor');
  const askMode = new URLSearchParams(location.search).get('mode');
  if (askMode === 'diaspora' || askMode === 'visitor') mode = askMode;

  function render() {
    const done = new Set(O.store.get('oromia.ready.' + mode, []));
    const list = LISTS[mode];
    const pct = Math.round(done.size / list.items.length * 100);
    const r = 52, circ = 2 * Math.PI * r;
    const ring = el('div', { class: 'ring-wrap', html:
      '<svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><circle cx="60" cy="60" r="' + r + '" fill="none" stroke="#E5E8E3" stroke-width="12"/>' +
      '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="#0F7A4F" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + circ + '" stroke-dashoffset="' + (circ * (1 - pct / 100)) + '" transform="rotate(-90 60 60)" style="transition:stroke-dashoffset .6s"/></svg>' +
      '<span class="ring-num">' + pct + '%</span>' });

    const items = list.items.map(([id, title, detail, link]) => {
      const on = done.has(id);
      const box = el('input', { type: 'checkbox', id: 'r-' + id, checked: on ? true : null });
      box.addEventListener('change', () => {
        const s = new Set(O.store.get('oromia.ready.' + mode, []));
        box.checked ? s.add(id) : s.delete(id);
        O.store.set('oromia.ready.' + mode, [...s]);
        render();
      });
      return el('li', { class: 'check' + (on ? ' done' : '') }, [
        box,
        el('label', { for: 'r-' + id }, [el('strong', { text: title }), el('span', { text: detail })]),
        link ? el('a', { href: link, class: 'note', text: link.startsWith('http') ? 'Official site' : 'Open', target: link.startsWith('http') ? '_blank' : null, rel: link.startsWith('http') ? 'noopener' : null }) : null
      ]);
    });

    document.getElementById('page').replaceChildren(el('div', { class: 'wrap', style: { paddingBottom: '72px' } }, [
      el('div', { class: 'page-head' }, [
        el('p', { class: 'kicker', text: 'Qophii · Get ready' }),
        el('h1', { text: 'Ready for Oromia?' }),
        el('p', { text: 'Tick things off as you go. Your progress stays on this device.' }),
        el('div', { class: 'pill-group', role: 'tablist' }, Object.entries(LISTS).map(([id, l]) => el('button', {
          class: 'pill', role: 'tab', 'aria-selected': String(id === mode), onclick: () => { mode = id; O.store.set('oromia.readyMode', id); render(); }
        }, [l.label])))
      ]),
      el('div', { class: 'ready' }, [
        el('div', { class: 'ready-side' }, [ring,
          el('p', { class: 'lead', style: { margin: 0 }, text: done.size === list.items.length ? 'You’re ready. Baga nagaan dhuftan!' : done.size + ' of ' + list.items.length + ' done' }),
          el('button', { class: 'btn btn-line', onclick: () => window.print() }, ['Print the list']),
          done.size ? el('button', { class: 'btn btn-line', onclick: () => { O.store.set('oromia.ready.' + mode, []); render(); } }, ['Start over']) : null
        ]),
        el('ul', { class: 'checklist' }, items)
      ]),
      el('p', { class: 'note', style: { marginTop: '24px' } }, ['Sources: ', el('a', { href: 'https://www.evisa.gov.et', text: 'Ethiopia e-visa (official)' }), ' · ',
        el('a', { href: 'https://en.wikipedia.org/wiki/Ethiopian_Origin_ID_Card', text: 'Ethiopian Origin ID Card' }), '. Rules change: confirm fees and requirements on the official sites.'])
    ]));
  }

  document.addEventListener('DOMContentLoaded', render);
})();
