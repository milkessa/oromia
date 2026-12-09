/* Irreecha guide: dates, what happens, etiquette, getting there, and a private gratitude list. */
(function () {
  const O = window.Oromia;
  const { el } = O;

  // Update each year once the dates are announced.
  const DATES = [
    { place: 'Hora Finfinnee', where: 'Finfinnee, behind Meskel Square', date: '2026-10-03' },
    { place: 'Hora Arsadi', where: 'Lake Hora, Bishooftuu', date: '2026-10-04' }
  ];
  const NEXT_NOTE = 'Irreecha Birraa 2027 will be in early October. The exact dates are announced each year; we add them here as soon as they are.';

  const MORNING = [
    ['Before sunrise', 'Elders lead blessings and prayers, answered in unison by the crowd: call-and-response chants known as mareeoo.'],
    ['To the water', 'People walk to the lake shore carrying fresh green grass and yellow flowers, the colours of the new season.'],
    ['Thanks at the water', 'Grass is dipped in the water and droplets are sprinkled over oneself and others; grass and flowers are laid on the shore or in the lake.'],
    ['Through the day', 'Songs, dancing and reunions. Many people wear hand-woven clothing in black, red and white.']
  ];

  const DO = [
    'Wear modest, comfortable clothes, good shoes for uneven ground and a hat. Oromo dress is welcome but not expected.',
    'Bring water, a little cash and a charged phone, and agree a pick-up point with your driver in advance.',
    'Leave very early: traffic builds from first light.',
    'Let people reach the water. Join the grass-and-water blessing only if you are invited to.',
    'Ask before taking close portraits, and keep out of the path to the water.'
  ];
  const DONT = [
    'Don’t fly a drone without a permit.',
    'Don’t photograph police, soldiers or any confrontation.',
    'Stay out of chanting, flags and slogans.'
  ];

  const fmt = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  function etDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    const e = O.ethiopian.fromGregorian(y, m, d);
    return e[2] + ' ' + O.ethiopian.monthName(e[1], 'om') + ' ' + e[0];
  }

  function gratitude() {
    const KEY = 'oromia.thanks';
    const list = el('ul', { class: 'thanks-list' });
    const paint = () => {
      const items = O.store.get(KEY, []);
      list.replaceChildren(...(items.length ? items : ['']).map((t, i) => t
        ? el('li', {}, [el('span', { text: t }), el('button', { 'aria-label': 'Remove', onclick: () => { const a = O.store.get(KEY, []); a.splice(i, 1); O.store.set(KEY, a); paint(); } }, ['×'])])
        : el('li', { class: 'note', text: 'Your list is empty. Add the first thing you are thankful for.' })));
    };
    const input = el('input', { type: 'text', maxlength: '140', placeholder: 'I am thankful for…', 'aria-label': 'Something you are thankful for' });
    const form = el('form', { class: 'thanks-form', onsubmit: e => {
      e.preventDefault();
      const v = input.value.trim();
      if (!v) return;
      O.store.set(KEY, [v].concat(O.store.get(KEY, [])).slice(0, 30));
      input.value = '';
      paint();
    } }, [input, el('button', { class: 'btn btn-red', type: 'submit' }, ['Add'])]);
    paint();
    return el('section', { class: 'thanks reveal' }, [
      el('p', { class: 'kicker', text: 'Galata · Thanks' }),
      el('h2', { class: 'section-title', text: 'Irreecha is about giving thanks. What are you thankful for?' }),
      el('p', { class: 'note', text: 'Your list stays on this device only; nobody else can see it.' }),
      form, list
    ]);
  }

  function render() {
    const dateCards = DATES.map(d => el('div', { class: 'date-card' }, [
      el('span', { class: 'note', text: d.where }),
      el('h3', { text: d.place }),
      el('p', { class: 'big-date', text: fmt(d.date) }),
      el('p', { class: 'eth', text: etDate(d.date) + ' (Ethiopian calendar)' })
    ]));

    document.getElementById('page').replaceChildren(
      el('section', { class: 'irreecha-hero' }, [
        el('div', { class: 'wrap' }, [
          el('p', { class: 'kicker', style: { color: '#fff' }, text: 'Ayyaana Oromoo · Oromo festival' }),
          el('h1', { text: 'Irreecha' }),
          el('p', { class: 'lead', style: { color: '#fff', maxWidth: '640px' }, text: 'The Oromo thanksgiving. At the turn from Ganna, the long rains, to Birra, the bright season, hundreds of thousands gather at the water to give thanks for the year that has passed and bless the one to come.' }),
          el('div', { class: 'date-cards' }, dateCards),
          el('p', { style: { margin: '18px 0 0', opacity: .9 }, text: NEXT_NOTE })
        ])
      ]),
      el('div', { class: 'wrap' }, [
        el('section', { class: 'irreecha-block reveal' }, [
          el('p', { class: 'kicker', text: 'Ganama Irreechaa · The morning' }),
          el('h2', { class: 'section-title', text: 'How the day unfolds' }),
          el('ol', { class: 'timeline' }, MORNING.map(([t, d], i) => el('li', { style: { animationDelay: i * 120 + 'ms' } }, [el('strong', { text: t }), el('span', { text: d })])))
        ]),
        el('section', { class: 'irreecha-block reveal' }, [
          el('p', { class: 'kicker', text: 'Hiika · Meaning' }),
          el('h2', { class: 'section-title', text: 'Gratitude, renewal and unity' }),
          el('div', { class: 'grid-cards' }, [
            el('div', { class: 'card' }, [el('h3', { text: 'Water' }), el('p', { text: 'Thanks are given at water: a lake (hora), river or spring. Water is where gratitude is expressed and blessings are shared.' })]),
            el('div', { class: 'card' }, [el('h3', { text: 'Grass and flowers' }), el('p', { text: 'Fresh green grass and yellow flowers stand for new life after the rains.' })]),
            el('div', { class: 'card' }, [el('h3', { text: 'Gadaa' }), el('p', { text: 'Irreecha is part of the Gadaa system, recognised by UNESCO in 2016 as intangible cultural heritage of humanity.' })]),
            el('div', { class: 'card' }, [el('h3', { text: 'Irreecha Tulluu' }), el('p', { text: 'A second Irreecha is held on hilltops at another time of year.' })])
          ])
        ]),
        el('section', { class: 'irreecha-block reveal' }, [
          el('p', { class: 'kicker', text: 'Daawwattootaaf · For visitors' }),
          el('h2', { class: 'section-title', text: 'Taking part respectfully' }),
          el('div', { class: 'dodont' }, [
            el('div', { class: 'do' }, [el('h3', { text: 'Do' }), el('ul', {}, DO.map(t => el('li', { text: t })))]),
            el('div', { class: 'dont' }, [el('h3', { text: 'Please don’t' }), el('ul', {}, DONT.map(t => el('li', { text: t })))])
          ])
        ]),
        el('section', { class: 'irreecha-block reveal' }, [
          el('p', { class: 'kicker', text: 'Karaa · Getting there' }),
          el('h2', { class: 'section-title', text: 'Bishooftuu is about 48 km from Finfinnee' }),
          el('p', { class: 'lead', text: 'Take the Addis–Adama expressway; Lake Hora is about 2 km from it. Book a driver well ahead, leave before dawn, and expect heavy traffic and walking at the end. Hora Finfinnee is in the city, behind Meskel Square, the day before.' }),
          el('div', { class: 'row', style: { marginTop: '16px' } }, [
            el('a', { class: 'btn btn-red', href: 'city.html?c=bishoftu', text: 'Bishooftuu city guide' }),
            el('a', { class: 'btn btn-line', href: 'travel.html', text: 'Getting around' })
          ])
        ]),
        el('section', { class: 'irreecha-block reveal' }, [
          el('div', { class: 'safety-card', style: { cursor: 'default' } }, [
            el('span', { html: '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z" fill="none" stroke="#E9A23B" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v5M12 18v.5" stroke="#E9A23B" stroke-width="2" stroke-linecap="round"/></svg>' }),
            el('span', {}, [
              el('strong', { class: 'display', style: { fontSize: '20px' }, text: 'Crowds and safety' }), el('br'),
              el('span', { style: { color: 'var(--text-soft)' }, text: 'The crowds are among the largest anywhere in Ethiopia. In 2016 a crush at Hora Arsadi took at least 52 lives. Stay aware of how the crowd is moving, keep to the edges with children, and check your government’s travel advice for East Shewa close to the date.' })
            ])
          ])
        ]),
        gratitude(),
        el('p', { class: 'note', style: { padding: '8px 0 64px' } }, ['Sources: ',
          el('a', { href: 'https://www.thereporterethiopia.com/53150/', text: 'The Reporter Ethiopia' }), ' · ',
          el('a', { href: 'https://driveethiopia.com/blog/irreecha-festival-bishoftu/', text: 'Drive Ethiopia' }), ' · ',
          el('a', { href: 'https://en.wikipedia.org/wiki/Gadaa', text: 'Gadaa (Wikipedia)' })])
      ])
    );
    O.watchReveals();
  }

  document.addEventListener('DOMContentLoaded', render);
})();
