/* Getting around: a "how do I get to…" picker for every city, then the ways to travel. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON } = O;

  // Airports in Oromia with Ethiopian Airlines service. Check the airline's app for current schedules.
  const FLIGHTS = {
    jimma: 'Jimma airport',
    robe: 'Bale Robe airport',
    nekemte: 'Gudina Tumsa Airport, Nekemte'
  };
  const OTHER_AIRPORTS = [['Gore Metu', 'Illubabor, new in 2026'], ['Negele Borena', 'Guji, new in 2026'], ['Yabelo', 'Borena, opened 2025']];
  const NEAR = ['sheger', 'bishoftu', 'adama', 'ambo'];

  function options(c) {
    const out = [];
    if (c.id === 'finfinnee') {
      out.push(['Fly in', 'Bole International Airport is Ethiopian Airlines’ hub, with direct flights from across Africa, the Middle East, Europe, Asia and the Americas.']);
      out.push(['Get around', 'Ride apps (RIDE, Feres, Yango), blue-and-white minibuses, city buses and two light-rail lines. See below.']);
      return out;
    }
    if (FLIGHTS[c.id]) out.push(['Fly', 'Ethiopian Airlines flies from Bole to ' + FLIGHTS[c.id] + '. Book in the airline’s app or in telebirr; if you flew in on Ethiopian, ask about the discounted domestic fare.']);
    out.push(['Coach', 'Selam Bus, Sky Bus and Golden Bus run to most cities. Coaches leave at dawn (5–6 am) and do not run at night; book a day ahead in the Mengedegna app.']);
    if (NEAR.includes(c.id)) out.push(['Minibus or ride', 'Close enough for shared minibuses from Finfinnee, or a ride-app car or driver for the day.']);
    out.push(['Car with driver', 'The most comfortable road option. A city sedan costs about USD 40–60 a day; a 4x4 for longer trips costs more. Book through your hotel or a licensed tour operator.']);
    return out;
  }

  function picker(cities, zones) {
    const others = cities.filter(c => !c.featured);
    let chosen = O.store.get('oromia.route', 'jimma');
    if (!others.some(c => c.id === chosen)) chosen = others[0].id;
    const tabs = el('div', { class: 'pill-group', role: 'tablist', 'aria-label': 'Destination' });
    const panel = el('div', { class: 'route-panel', 'aria-live': 'polite' });
    const paint = () => {
      O.store.set('oromia.route', chosen);
      tabs.replaceChildren(...others.map(c => el('button', { class: 'pill', role: 'tab', 'aria-selected': String(c.id === chosen), onclick: () => { chosen = c.id; paint(); } }, [c.name])));
      const c = others.find(x => x.id === chosen);
      const z = zones.find(x => x.id === c.zone);
      panel.style.setProperty('--c', c.color);
      panel.replaceChildren(...[
        el('div', { class: 'route-head' }, [
          el('div', {}, [
            el('p', { class: 'note', text: 'From Finfinnee to' }),
            el('h3', { text: c.name }),
            el('p', { class: 'note', text: c.alt })
          ]),
          el('div', { class: 'route-km' }, [el('b', { text: c.km ? String(c.km) : '–' }), el('span', { text: 'km by road, approx.' })])
        ]),
        el('div', { class: 'route-line', 'aria-hidden': 'true' }, [el('span', { class: 'dot a' }), el('span', { class: 'track' }), el('span', { class: 'dot b' })]),
        el('div', { class: 'route-options' }, options(c).map(([t, d], i) => el('div', { class: 'route-opt', style: { animationDelay: i * 80 + 'ms' } }, [el('strong', { text: t }), el('span', { text: d }), ROUTE_APPS[t] ? O.appStrip(ROUTE_APPS[t], { compact: true, onlyMine: true }) : null].filter(Boolean)))),
        z && z.advisory ? el('p', { class: 'flag-warn', style: { fontSize: '14px' }, text: '▲ ' + z.name + ' zone is on a travel advisory list. Check road conditions locally before you go.' }) : null,
        el('a', { class: 'btn btn-paper', href: 'city.html?c=' + c.id, text: c.name + ' city guide →', style: { alignSelf: 'flex-start' } })
      ].filter(Boolean));
    };
    paint();
    return el('section', { class: 'reveal' }, [tabs, panel]);
  }

  const ROUTE_APPS = { 'Get around': ['ride', 'feres', 'yango'], 'Fly': ['ethiopian'], 'Coach': ['mengedegna', 'guzo'], 'Minibus or ride': ['ride', 'feres', 'yango'], 'Train': ['edr'] };
  const WAY_APPS = { 'Ride apps': ['ride', 'feres', 'yango'] };

  /* Your journey, app by app: from the plane to the road out of town. */
  const JOURNEY = [
    ['Land at Bole', 'Buy a SIM at the airport with your passport, then top up data.', ['myethiotel', 'mpesa']],
    ['Set up money', 'Register mobile money on your new number: most shops, taxis and tickets take it.', ['telebirr', 'cbebirr']],
    ['Ride to your hotel', 'Order a car with the price shown before you go. Never take an off-app fare.', ['ride', 'feres', 'yango']],
    ['Eat in', 'Too tired to go out? Restaurants deliver across Finfinnee.', ['beu', 'deliveraddis', 'zmall']],
    ['Head out of town', 'Coaches leave at dawn; the train runs east; flights reach Jimma, Robe and Nekemte.', ['mengedegna', 'edr', 'ethiopian']],
    ['Find your way', 'Download Oromia in Google Maps for offline use: signal drops between towns. Translate reads Afaan Oromoo signs.', ['maps', 'translate', 'telegram']]
  ];
  function journey() {
    let step = O.store.get('oromia.journeyStep', 0);
    const rail = el('ol', { class: 'journey-rail', role: 'tablist', 'aria-label': 'Journey steps' });
    const panel = el('div', { class: 'journey-panel', 'aria-live': 'polite' });
    const paint = () => {
      O.store.set('oromia.journeyStep', step);
      rail.replaceChildren(...JOURNEY.map(([t], i) => el('li', {}, [el('button', { class: 'journey-stop' + (i < step ? ' done' : '') + (i === step ? ' on' : ''), role: 'tab', 'aria-selected': String(i === step), onclick: () => { step = i; paint(); } }, [el('span', { class: 'journey-n', text: String(i + 1) }), el('span', { class: 'journey-t', text: t })])])));
      const [t, d, apps] = JOURNEY[step];
      panel.replaceChildren(
        el('p', { class: 'journey-step', text: 'Step ' + (step + 1) + ' of ' + JOURNEY.length }),
        el('h3', { text: t }),
        el('p', { text: d }),
        O.appStrip(apps),
        el('div', { class: 'row', style: { marginTop: '16px' } }, [
          step > 0 ? el('button', { class: 'btn btn-line', onclick: () => { step--; paint(); } }, ['← Back']) : null,
          step < JOURNEY.length - 1 ? el('button', { class: 'btn btn-red', onclick: () => { step++; paint(); } }, ['Next step →']) : el('a', { class: 'btn btn-red', href: 'apps.html', text: 'See every app →' })
        ].filter(Boolean))
      );
    };
    paint();
    return el('section', { class: 'reveal', style: { marginTop: '64px' } }, [
      el('p', { class: 'kicker', text: 'Appiiwwan karaa · Apps for the road' }),
      el('h2', { class: 'section-title', text: 'Your journey, app by app' }),
      el('div', { class: 'journey' }, [rail, panel])
    ]);
  }

  const CITY_WAYS = [
    ['Ride apps', 'Uber does not operate in Ethiopia. Use RIDE (short code 8294), Feres (6090) or Yango (8610). The fare is shown up front; pay the driver in cash or mobile money. Install them and register with a number that receives SMS before you need them.'],
    ['Minibus taxis', 'Blue-and-white minibuses on fixed shared routes; the conductor calls the destination and takes the fare, about 10–65 birr by distance. Carry small notes and watch your phone and bag.'],
    ['City buses', 'Anbessa and Sheger buses: about 10 birr for up to 12 km, paid in cash to the conductor. Crowded at rush hour.'],
    ['Light rail', 'Two lines, east–west and north–south. A few birr per trip; buy at the station window. Riding without a ticket costs a 100-birr fine.'],
    ['Bajaj', 'Three-wheelers are not allowed in central Finfinnee but are the easy short hop in other towns. Agree the price first and pay cash.']
  ];
  const TIPS = ['Check the driver’s name, car and plate before you get in.', 'Make sure the trip has started in the app, and share it with a friend.', 'Never accept a different car or an off-app price.', 'Traffic drives on the right: look left first when you cross.'];

  async function render() {
    let cities = [], zones = [];
    try {
      [cities, zones] = await Promise.all([loadJSON('data/cities.json').then(d => d.cities), loadJSON('data/zones.json').then(d => d.zones)]);
    } catch (e) { /* the picker is skipped below */ }
    document.getElementById('page').replaceChildren(el('div', { class: 'wrap', style: { paddingBottom: '72px' } }, [
      el('div', { class: 'page-head' }, [
        el('p', { class: 'kicker', text: 'Geejjiba · Getting around' }),
        el('h1', { text: 'How do I get to…?' }),
        el('p', { text: 'Every journey starts in Finfinnee. Pick a city to see how to get there.' })
      ]),
      cities.length ? picker(cities, zones) : el('p', { class: 'empty', text: 'Cities could not load.' }),
      journey(),
      el('section', { class: 'reveal', style: { marginTop: '64px' } }, [
        el('p', { class: 'kicker', text: 'Finfinnee keessa · In the city' }),
        el('h2', { class: 'section-title', text: 'Moving around Finfinnee' }),
        el('div', { class: 'grid-cards' }, CITY_WAYS.map(([t, d]) => el('div', { class: 'card' }, [el('h3', { text: t }), el('p', { text: d }), WAY_APPS[t] ? O.appStrip(WAY_APPS[t]) : null].filter(Boolean)))),
        el('div', { class: 'tips' }, [el('h3', { text: 'Ride safely' }), el('ul', {}, TIPS.map(t => el('li', { text: t })))])
      ]),
      el('section', { class: 'reveal', style: { marginTop: '64px' } }, [
        el('p', { class: 'kicker', text: 'Imala fagoo · Longer trips' }),
        el('h2', { class: 'section-title', text: 'Across Oromia and beyond' }),
        el('div', { class: 'grid-cards' }, [
          el('div', { class: 'card' }, [el('h3', { text: 'Fly' }), el('p', { text: 'Ethiopian Airlines serves Jimma, Bale Robe and Nekemte (Gudina Tumsa Airport) in Oromia, with newer airports opening across the region.' }),
            el('ul', { class: 'mini' }, OTHER_AIRPORTS.map(([n, d]) => el('li', {}, [el('strong', { text: n }), ' · ' + d]))), O.appStrip(['ethiopian'])]),
          el('div', { class: 'card' }, [el('h3', { text: 'Coach' }), el('p', { text: 'Selam Bus, Sky Bus and Golden Bus link Finfinnee with most cities. Book in the Mengedegna app or at mengedegna.com (telebirr, M-PESA, local banks or PayPal), or at the operator’s office.' }), O.appStrip(['mengedegna', 'guzo'])]),
          el('div', { class: 'card' }, [el('h3', { text: 'Train' }), el('p', { text: 'The Ethio-Djibouti railway leaves Furi-Lebu station every other day for Dire Dawa (overnight) and Djibouti. Book at the station with your passport, or at bookingedr.et with telebirr.' }), O.appStrip(['edr'])]),
          el('div', { class: 'card' }, [el('h3', { text: 'Car with driver' }), el('p', { text: 'Hire through a hotel or licensed tour operator. Self-drive is possible with an International Driving Permit and your home licence.' })])
        ])
      ]),
      el('p', { class: 'note', style: { marginTop: '28px' } }, ['Sources: ',
        el('a', { href: 'https://guide.et/getting-around', text: 'guide.et: getting around' }), ' · ',
        el('a', { href: 'https://guide.et/beyond-addis', text: 'guide.et: beyond Addis' }), ' · ',
        el('a', { href: 'https://corporate.ethiopianairlines.com/Press-release-open-page/ethiopian-airlines-to-inaugurate-three-new-domestic-airports-and-commence-new-passenger-services', text: 'Ethiopian Airlines' }), ' · ',
        el('a', { href: 'https://www.ena.et/web/eng/w/eng_4614443', text: 'ENA: Nekemte flights' }),
        '. Fares and schedules change: check before you travel.'])
    ]));
    O.watchReveals();
  }

  document.addEventListener('DOMContentLoaded', render);
})();
