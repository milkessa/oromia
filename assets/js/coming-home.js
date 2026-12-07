/* Coming home: a guide for the diaspora. Find your home zone, count down to the trip, papers, money, investing,
 * the children and Irreecha. Facts are linked to their sources; anything unconfirmed says so. */
(function () {
  const O = window.Oromia;
  const { el } = O;

  function homeZone(zones, places) {
    const saved = O.store.get('oromia.homeZone', '');
    const sel = el('select', { id: 'home-zone', class: 'select', 'aria-label': 'Your home zone' },
      [el('option', { value: '', text: 'Choose your home zone…' })].concat(zones.map(z => el('option', { value: z.id, text: z.name, selected: z.id === saved ? true : null }))));
    const out = el('div', { class: 'home-zone-card', 'aria-live': 'polite' });
    const paint = async () => {
      const z = zones.find(x => x.id === sel.value);
      O.store.set('oromia.homeZone', sel.value);
      if (!z) { out.replaceChildren(el('p', { class: 'note', text: 'Pick a zone to see its capital, places to take the family, the latest safety status and today’s weather.' })); return; }
      const list = z.places.map(id => places[id]).filter(Boolean);
      const wx = el('p', { class: 'note', text: z.lat ? 'Checking the weather…' : '' });
      out.replaceChildren(
        el('h3', { text: z.name }),
        el('p', { text: z.capital ? 'Zone capital: ' + z.capital : 'Zone capital: to be added' }),
        el('p', { class: 'status ' + (z.advisory ? 'adv' : 'ok'), text: z.advisory ? '▲ Named on the US do-not-travel list. Ask family about the road before you go.' : 'Not on the US do-not-travel list. Still ask family about local conditions.' }),
        wx,
        list.length ? el('div', {}, [el('p', { class: 'note', text: 'Places to take the family' }), el('ul', {}, list.map(p => el('li', {}, [el('a', { href: 'place.html?p=' + p.id, text: p.name })])))]) : null,
        el('div', { class: 'row' }, [el('a', { class: 'btn btn-red', href: 'map.html#' + z.id, text: 'See it on the map' }), el('a', { class: 'btn btn-line', href: 'directory.html', text: 'Offices and numbers' })])
      );
      if (z.lat) {
        try {
          const w = await O.weather(z.lat, z.lon);
          const d = O.describeWeather(w.current.weather_code);
          wx.textContent = 'Now in ' + (z.capital || z.name) + ': ' + Math.round(w.current.temperature_2m) + '°C, ' + d.text.toLowerCase() + '.';
        } catch (e) { wx.textContent = ''; }
      }
    };
    sel.addEventListener('change', paint);
    paint();
    return el('div', { class: 'home-zone' }, [el('label', { for: 'home-zone', class: 'age-label', text: 'Where is home?' }), sel, out]);
  }

  function countdown() {
    const saved = O.store.get('oromia.tripDate', '');
    const input = el('input', { type: 'date', id: 'trip-date', class: 'select', value: saved, 'aria-label': 'Arrival date' });
    const out = el('div', { class: 'trip-out', 'aria-live': 'polite' });
    const SEASONS = [['Birra', [9, 10, 11], 'spring after the rains: green hills, flowers, Irreecha'], ['Bona', [12, 1, 2], 'the dry season: clear skies, best for trekking and parks'], ['Arfaasaa', [3, 4, 5], 'the short rains'], ['Ganna', [6, 7, 8], 'the long rains: green, cool and muddy roads']];
    const paint = () => {
      O.store.set('oromia.tripDate', input.value);
      if (!input.value) { out.replaceChildren(el('p', { class: 'note', text: 'Add your arrival date to start the countdown.' })); return; }
      const [y, m, d] = input.value.split('-').map(Number);
      const days = Math.round((Date.UTC(y, m - 1, d) - (n => Date.UTC(n.y, n.m - 1, n.d))(O.ethiopian.now())) / 864e5);
      const [ey, em, ed] = O.ethiopian.fromGregorian(y, m, d);
      const s = SEASONS.find(x => x[1].includes(m));
      out.replaceChildren(
        el('p', { class: 'trip-days', text: days > 0 ? String(days) : days === 0 ? 'Today!' : 'Welcome back' }),
        days > 0 ? el('p', { class: 'note', text: days === 1 ? 'day to go' : 'days to go' }) : null,
        el('p', {}, ['In the Ethiopian calendar you land on ', el('strong', { text: ed + ' ' + O.ethiopian.monthName(em) + ' ' + ey }), '.']),
        el('p', {}, ['It will be ', el('strong', { text: s[0] }), ', ' + s[2] + '.'])
      );
    };
    input.addEventListener('input', paint);
    paint();
    return el('div', { class: 'trip' }, [el('label', { for: 'trip-date', class: 'age-label', text: 'When do you land?' }), input, out]);
  }

  const PLAN7 = [
    ['Akkam!', 'Greetings: akkam (hello), nagaa (peace), galatoomi (thank you).'],
    ['Lakkoofsa', 'Count to ten together: tokko, lama, sadii, afur, shan…'],
    ['Maatii', 'Family words: abbaa (father), haadha (mother), akaakayyuu (grandfather), akkoo (grandmother).'],
    ['Qubee', 'Play the Qubee letter game for ten minutes.'],
    ['Buna', 'Learn the coffee ceremony words, then help make buna for the elders.'],
    ['Mammaaksa', 'Learn one proverb and ask a grandparent to explain it.'],
    ['Sirba', 'Listen to an Oromo song together and pick out three words you know.']
  ];

  function section(kicker, title, body, cls) {
    return el('section', { class: 'section' + (cls ? ' ' + cls : '') }, [el('div', { class: 'wrap reveal' }, [el('p', { class: 'kicker', text: kicker }), el('h2', { class: 'section-title', text: title })].concat(body))]);
  }
  const card = (title, text, link, label) => el('div', { class: 'card' }, [el('h3', { text: title }), el('p', { text: text }), link ? el('a', { class: 'note', href: link, text: label || 'Source' }) : null]);

  document.addEventListener('DOMContentLoaded', async () => {
    const [z, p] = await Promise.all([O.loadJSON('data/zones.json'), O.loadJSON('data/places.json')]);
    const places = {}; p.places.forEach(x => { places[x.id] = x; });
    document.getElementById('page').replaceChildren(
      el('div', { class: 'wrap' }, [el('div', { class: 'page-head' }, [
        el('p', { class: 'kicker', text: 'Gara biyyaatti · Coming home' }),
        el('h1', { text: 'Welcome home' }),
        el('p', { text: 'For Oromo families abroad coming back to visit, to reconnect or to stay: the papers, the money, the road to your home zone, and how to bring the children closer to the language.' }),
        el('div', { class: 'row' }, [el('a', { class: 'btn btn-red', href: 'ready.html?mode=diaspora', text: 'Open the coming-home checklist' }), el('a', { class: 'btn btn-line', href: 'irreecha.html', text: 'Irreecha guide' })])
      ])]),
      section('Biyya koo · My home zone', 'Find your way home', [el('div', { class: 'home-tools' }, [homeZone(z.zones, places), countdown()])], 'deep'),
      section('Waraqaa · Papers', 'Your papers', [el('div', { class: 'grid-cards' }, [
        card('Ethiopian Origin ID (Yellow Card)', 'For foreign nationals of Ethiopian origin, under Proclamation No. 270/2002. Holders need no entry visa, residence permit or work permit, and invest as domestic investors. It does not give the right to vote. Apply through your nearest Ethiopian embassy or the Immigration and Citizenship Service.', 'https://en.wikipedia.org/wiki/Ethiopian_Origin_ID_Card'),
        card('Ethiopian passport', 'If you still hold Ethiopian citizenship, travel on your Ethiopian passport. Ethiopia does not allow dual citizenship, so taking another nationality ends Ethiopian citizenship; the Yellow Card exists for exactly that case.', 'https://en.wikipedia.org/wiki/Ethiopian_Origin_ID_Card'),
        card('Otherwise: e-visa', 'Apply only at the official evisa.gov.et site, one to two weeks before you fly.', 'https://www.evisa.gov.et', 'evisa.gov.et'),
        card('Children’s documents', 'Bring birth certificates and copies of every passport, kept apart from the originals. Fees, processing times and the exact list of documents: check with your embassy before you apply.')
      ])]),
      section('Maallaqa · Money', 'Money, the legal way', [el('div', { class: 'grid-cards' }, [
        card('Send through banks and licensed services', 'Exchange money only at banks and licensed bureaus; street exchange is illegal. The National Bank of Ethiopia relaxed its foreign-exchange rules in 2024 and again in 2026.', 'https://nbe.gov.et/nbe%5Fnews/public-notice-notice-on-relaxation-of-foreign-exchange-directives-fxd-01-2024/', 'National Bank of Ethiopia notice'),
        card('Diaspora accounts', 'Ethiopian banks offer foreign-currency accounts for the diaspora under National Bank directives. Ask your bank which account fits you and what you need to open it.', 'https://nbe.gov.et/files/fxd-69-2021diaspora-account-amendment/', 'National Bank directive'),
        card('Mobile money', 'telebirr and M-PESA need a local SIM registered with your passport. Handy for minibus fares, family and markets.', 'apps.html', 'All the apps')
      ]), el('h3', { class: 'display', style: { fontSize: '22px', margin: '28px 0 0' }, text: 'Apps for sending and spending' }), O.appStrip(['telebirr-remit', 'telebirr', 'mpesa', 'coop', 'oroodigital', 'siinqee', 'cbe'])], 'light'),
      section('Invastimantii · Investing', 'Building something at home', [el('div', { class: 'grid-cards' }, [
        card('Invest Oromia', 'The region’s investment office: the rules, the sectors and how to apply for land or a licence.', 'https://investinoromia.et/', 'investinoromia.et'),
        card('As a Yellow Card holder', 'You invest as a domestic investor, with the same rights.', 'https://en.wikipedia.org/wiki/Ethiopian_Origin_ID_Card'),
        card('Before you sign anything', 'Use a licensed lawyer, check land documents at the official office, and never pay cash without a receipt.')
      ])]),
      section('Ijoollee · The children', 'Bring the language home', [
        el('p', { class: 'lead', style: { maxWidth: '720px' }, text: 'A week of small games for the flight or the first days at home. Ten minutes a day is enough.' }),
        el('ol', { class: 'plan7' }, PLAN7.map(([t, d], i) => el('li', {}, [el('span', { class: 'day-n', text: 'Day ' + (i + 1) }), el('strong', { text: t }), el('span', { text: d })]))),
        el('div', { class: 'row', style: { marginTop: '18px' } }, [el('a', { class: 'btn btn-red', href: 'qubee.html', text: 'Qubee games' }), el('a', { class: 'btn btn-line', href: 'words.html', text: 'Phrasebook' }), el('a', { class: 'btn btn-line', href: 'music.html', text: 'Oromo music' })]),
        el('p', { class: 'note', text: 'Family words are a draft and need checking by a native speaker; usage differs between regions.' })
      ], 'deep'),
      section('Irreecha · Homecoming', 'Coming home for Irreecha', [
        el('p', { class: 'lead', style: { maxWidth: '720px' }, text: 'Irreecha, at the start of Birra, brings many families home. Flights and hotels around Finfinnee and Bishooftuu fill early, so book months ahead.' }),
        el('a', { class: 'btn btn-red', href: 'irreecha.html', text: 'Dates, meaning and tips' })
      ])
    );
    O.watchReveals();
  });
})();
