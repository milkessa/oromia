/* Culture: Gadaa life path, food and the kitchen, dress, a proverb, and the Oromo Cultural Center. */
(function () {
  const O = window.Oromia;
  const { el } = O;

  // Grades as listed in the Wikipedia article on Gadaa. Names and ages vary between Oromo branches.
  const GRADES = [
    { name: 'Daballe', from: 0, to: 8, role: 'Childhood, with no responsibilities yet.' },
    { name: 'Junior Gaammee', from: 9, to: 16, role: 'Learning: the years of study.' },
    { name: 'Foollee', from: 17, to: 24, role: 'Training as a young defender.' },
    { name: 'Kuusaa', from: 25, to: 32, role: 'Serving in defence.' },
    { name: 'Raabaa Doorii', from: 33, to: 40, role: 'Warriors, preparing to lead.' },
    { name: 'Gadaa', from: 41, to: 48, role: 'Leading. The Abbaa Gadaa is elected for this eight-year term.' },
    { name: 'Yuuba I', from: 49, to: 56, role: 'Advisers to those in power.' },
    { name: 'Yuuba II and III', from: 57, to: 72, role: 'Keepers of the law.' },
    { name: 'Gadaamoojjii', from: 73, to: 80, role: 'Conducting the rites.' },
    { name: 'Jaarsa', from: 81, to: 120, role: 'Elders, free of duties.' }
  ];

  function lifePath() {
    const saved = O.store.get('oromia.age', 30);
    const slider = el('input', { type: 'range', min: '0', max: '95', value: String(saved), id: 'age', 'aria-label': 'Your age' });
    const ageOut = el('span', { class: 'age-out', text: String(saved) });
    const result = el('div', { class: 'grade-result', 'aria-live': 'polite' });
    const bar = el('div', { class: 'grade-bar' }, GRADES.map(g => el('div', { class: 'grade', style: { flexGrow: Math.min(g.to, 88) - g.from + 1 }, title: g.name }, [el('span', { text: g.name })])));
    const paint = () => {
      const age = Number(slider.value);
      ageOut.textContent = String(age);
      O.store.set('oromia.age', age);
      const idx = GRADES.findIndex(g => age >= g.from && age <= g.to);
      const g = GRADES[idx];
      [...bar.children].forEach((n, i) => n.classList.toggle('on', i === idx));
      const toGadaa = 41 - age;
      result.replaceChildren(
        el('p', { class: 'note', text: 'At ' + age + ' you would be in' }),
        el('p', { class: 'grade-name', text: g.name }),
        el('p', { class: 'lead', style: { margin: 0 }, text: g.role + ' (ages ' + g.from + (g.to > 100 ? '+' : '–' + g.to) + ')' }),
        el('p', { style: { margin: '12px 0 0', color: 'var(--red-dark)', fontWeight: 600 }, text: toGadaa > 0 ? toGadaa + ' years until the Gadaa grade, the years of leadership.' : (age <= 48 ? 'You are in the years of leadership.' : 'Your years of leadership are behind you: now you advise and keep the law.') })
      );
    };
    slider.addEventListener('input', paint);
    paint();
    return el('section', { class: 'section deep' }, [el('div', { class: 'wrap reveal' }, [
      el('p', { class: 'kicker', text: 'Sirna Gadaa · Your life in Gadaa' }),
      el('h2', { class: 'section-title', text: 'Every eight years, a new stage of life.' }),
      el('p', { class: 'lead', style: { maxWidth: '720px' }, text: 'In the Gadaa system, life is lived in eight-year grades, each with its own duties, from childhood to leadership to elderhood. Move the slider to your age.' }),
      el('div', { class: 'life' }, [el('label', { for: 'age', class: 'age-label' }, ['Your age ', ageOut]), slider, bar, result]),
      el('p', { class: 'note', text: 'Grade names, ages and roles as given in the Wikipedia article on Gadaa; they differ between Oromo branches. Siiqqee is the institution through which women take part in Gadaa.' })
    ])]);
  }

  const FOOD = [
    ['Buna qalaa', 'Coffee “slaughtered”: ripe coffee beans dried, then toasted in clarified butter. Served at Gadaa ceremonies, it reflects the long bond between the Oromo and coffee.', 'https://artsandculture.google.com/asset/coffee-as-a-dish-abinet-teshome/CAGFh4y0BR1gZw'],
    ['Anchote', 'A tuber native to Ethiopia, especially Oromia, grown and tended above all by women. Boiled, or cooked with butter and spices; ittoo anchote, a stew, is made for weddings and celebrations.', 'https://www.fondazioneslowfood.com/en/ark-of-taste-slow-food/anchote-2/'],
    ['Marqaa', 'A popular dish, served from a qorii, the wooden food bowl.', 'https://artsandculture.google.com/story/yQUxxFucKpFByg'],
    ['Cukkoo', 'A traditional Oromo snack.', 'https://artsandculture.google.com/story/yQUxxFucKpFByg']
  ];
  const KITCHEN = [['Qorii', 'Wooden bowl for serving food'], ['Okkotee', 'Small clay cooking pot'], ['Qunnaa', 'Straw tray'], ['Sunsuma', 'Three pot stands set around the fire']];
  const DRESS = [['Wandabo', 'A wrap-around skirt, often a woman’s main garment.'], ['Gurda', 'A beaded leather belt, often the most decorated piece.'], ['Qollo', 'A woman’s shoulder cloak.'], ['Siraa', 'A layered leather wrap worn by men.'], ['Kallacha', 'A forehead ornament worn by elders and Abbaa Gadaa.'], ['Hirpha', 'Worn by Guji women.']];

  function flipCards(items) {
    return el('div', { class: 'words' }, items.map(([name, meaning]) => {
      const b = el('button', { class: 'word', 'aria-pressed': 'false', 'aria-label': name + ', tap to reveal' }, [el('span', { class: 'inner' }, [
        el('span', { class: 'face front' }, [el('strong', { text: name }), el('small', { text: 'Tap to reveal' })]),
        el('span', { class: 'face back' }, [el('strong', { text: meaning, style: { fontSize: '18px' } }), el('small', { text: name })])
      ])]);
      b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')));
      return b;
    }));
  }

  function render() {
    document.getElementById('page').replaceChildren(
      el('div', { class: 'wrap' }, [el('div', { class: 'page-head' }, [
        el('p', { class: 'kicker', text: 'Aadaa · Culture' }),
        el('h1', { text: 'The living culture of the Oromo' }),
        el('p', { text: 'Gadaa, Irreecha, buna and Qubee: a few doors into one of Africa’s largest cultures. Afaan Oromoo has more native speakers than any other language in Ethiopia.' }),
        el('div', { class: 'row' }, [
          el('a', { class: 'btn btn-red', href: 'irreecha.html', text: 'Irreecha guide' }),
          el('a', { class: 'btn btn-line', href: 'qubee.html', text: 'Learn Qubee' }),
          el('a', { class: 'btn btn-line', href: 'words.html', text: 'Phrasebook' })
        ])
      ])]),
      lifePath(),
      el('section', { class: 'section' }, [el('div', { class: 'wrap reveal' }, [
        el('p', { class: 'kicker', text: 'Nyaata · Food' }),
        el('h2', { class: 'section-title', text: 'From the Oromo kitchen' }),
        el('div', { class: 'grid-cards' }, FOOD.map(([n, d, src]) => el('div', { class: 'card' }, [el('h3', { text: n }), el('p', { text: d }), el('a', { class: 'note', href: src, text: 'Source' })]))),
        el('h3', { class: 'display', style: { fontSize: '24px', margin: '36px 0 14px' }, text: 'In the kitchen: tap to learn' }),
        flipCards(KITCHEN)
      ])]),
      el('section', { class: 'section light' }, [el('div', { class: 'wrap reveal' }, [
        el('p', { class: 'kicker', text: 'Uffata · Dress' }),
        el('h2', { class: 'section-title', text: 'Leather, beads and meaning' }),
        el('div', { class: 'dress-grid' }, DRESS.map(([n, d]) => el('div', { class: 'dress' }, [el('strong', { text: n }), el('span', { text: d })]))),
        el('p', { class: 'note', style: { color: '#6B6A60', marginTop: '16px' } }, ['Source: ', el('a', { href: 'https://en.wikipedia.org/wiki/Oromo_people', text: 'Oromo people (Wikipedia)', style: { color: '#1F4A28' } })])
      ])]),
      el('section', { class: 'section' }, [el('div', { class: 'wrap reveal' }, [
        el('p', { class: 'kicker', text: 'Mammaaksa · Proverb' }),
        el('blockquote', { class: 'proverb' }, [
          el('p', { class: 'om', text: 'Turina keessatt killen millaan adeemti.' }),
          el('p', { class: 'en', text: 'By persevering, the egg walks on legs.' }),
          el('p', { class: 'note', text: 'Patience brings success: the egg, given time, becomes a chick that walks on its own. ' }, [])
        ]),
        el('p', { class: 'note' }, ['From the collection of George Cotter, via ', el('a', { href: 'https://afriprov.tangaza.ac.ke/?p=222', text: 'African Proverbs, Sayings and Stories' }), '. Know a mammaaksa we should add? ', el('a', { href: 'https://github.com/milkessa/oromia/issues/new?title=Mammaaksa%3A%20', text: 'Send it' }), '.'])
      ])]),
      el('section', { class: 'section deep' }, [el('div', { class: 'wrap reveal' }, [
        el('p', { class: 'kicker', text: 'Giddugala Aadaa Oromoo' }),
        el('h2', { class: 'section-title', text: 'Visit the Oromo Cultural Center in Finfinnee' }),
        el('div', { class: 'grid-cards' }, [
          el('div', { class: 'card' }, [el('h3', { text: 'Where' }), el('p', { text: 'Near Addis Ababa Stadium, in the heart of Finfinnee.' })]),
          el('div', { class: 'card' }, [el('h3', { text: 'The museum' }), el('p', { text: 'Three floors and eight showrooms: paintings, the coffee ceremony, traditional clothing and jewellery, furniture made without nails, horse gear and musical instruments.' })]),
          el('div', { class: 'card' }, [el('h3', { text: 'Also inside' }), el('p', { text: 'A library, and divisions for Oromo history, language, culture and art.' })]),
          el('div', { class: 'card' }, [el('h3', { text: 'When it’s busiest' }), el('p', { text: 'Summer, the end of the school year, Irreecha, and the months after the Ethiopian New Year.' })])
        ]),
        el('p', { class: 'note', style: { marginTop: '16px' } }, ['Opening hours and fees: to be confirmed. Source: ', el('a', { href: 'https://www.thereporterethiopia.com/39329/', text: 'The Reporter Ethiopia' })])
      ])])
    );
    O.watchReveals();
  }

  document.addEventListener('DOMContentLoaded', render);
})();
