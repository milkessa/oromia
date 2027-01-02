/* Qubee: tap a letter to learn its sound; two small games built only from words used elsewhere on the site. */
(function () {
  const O = window.Oromia;
  const { el } = O;

  // Sounds described in plain English. Example words come from the site's phrasebook, place names and sources.
  const LETTERS = [
    ['a', 'As in "father". Doubled (aa) it is held longer.', 'akkam · abbaa'],
    ['b', 'As in English.', 'buna (coffee) · bishaan (water)'],
    ['c', 'A "ch" made with a short catch in the throat (an ejective). Not like English c.', 'Caamsaa (a month)'],
    ['ch', 'Like "ch" in "church".', 'Irreecha'],
    ['d', 'As in English.', 'Adaamaa'],
    ['dh', 'A "d" with the tongue curled back and the air drawn in, so it has a small catch.', 'dhiifama (sorry) · kudhan (ten)'],
    ['e', 'As in "bed". Doubled (ee) it is held longer.', 'eeyyee (yes)'],
    ['f', 'As in English.', 'Finfinnee · afur (four)'],
    ['g', 'Always hard, as in "go".', 'Gadaa · galatoomi'],
    ['h', 'As in English.', 'hara (lake)'],
    ['i', 'As in "machine". Doubled (ii) it is held longer.', 'dhiifama'],
    ['j', 'As in "jam".', 'Jimmaa · jaha (six)'],
    ['k', 'As in English.', 'kudhan (ten) · akkam'],
    ['l', 'As in English.', 'lama (two) · lakki (no)'],
    ['m', 'As in English.', 'maaloo (please)'],
    ['n', 'As in English.', 'nagaa (peace)'],
    ['ny', 'Like "ny" in "canyon".', 'nyaata (food)'],
    ['o', 'As in "or". Doubled (oo) it is held longer.', 'Oromoo · odaa'],
    ['ph', 'A "p" with a short catch in the throat (an ejective). Less common.', ''],
    ['q', 'A "k" made deep with a catch in the throat (an ejective).', 'Qubee · Naqamtee'],
    ['r', 'Rolled or tapped.', 'Irreecha · torba (seven)'],
    ['s', 'As in "sun".', 'sadii (three) · sagal (nine)'],
    ['sh', 'As in "shoe".', 'shan (five) · Shaashamannee'],
    ['t', 'As in English.', 'tokko (one) · torba (seven)'],
    ['u', 'As in "rule". Doubled (uu) it is held longer.', 'buna · Qubee'],
    ['w', 'As in English.', 'Waaqa'],
    ['x', 'A "t" with a short catch in the throat (an ejective). Not like English x.', 'Waxabajjii (a month)'],
    ['y', 'As in "yes".', 'eeyyee (yes)'],
    ["'", 'Hudhaa: a glottal stop, the catch in the middle of "uh-oh".', "Waa'ee (about)"]
  ];

  const PAIRS = [
    { a: 'hara', am: 'lake', b: 'haaraa', bm: 'new', note: 'A doubled vowel is held longer, and it changes the word.' },
    { a: 'badaa', am: 'bad', b: 'baddaa', bm: 'highland', note: 'A doubled consonant is said with more weight, and it changes the word too.' }
  ];

  const WORDS = [['buna', 'coffee'], ['bishaan', 'water'], ['nagaa', 'peace'], ['shan', 'five'], ['torba', 'seven'], ['Gadaa', 'the Gadaa system'], ['Qubee', 'the alphabet'], ['odaa', 'sycamore tree'], ['lama', 'two'], ['tokko', 'one']];

  let selected = 0;
  // Recordings by a native speaker: put assets/audio/qubee-<letter>.mp3 (e.g. qubee-dh.mp3, qubee-glottal.mp3) and list the letter here.
  const AUDIO = [];
  const audioFor = l => AUDIO.includes(l) ? 'assets/audio/qubee-' + (l === "'" ? 'glottal' : l) + '.mp3' : null;

  function letterPanel() {
    const [l, sound, ex] = LETTERS[selected];
    return el('div', { class: 'letter-panel', 'aria-live': 'polite' }, [
      el('p', { class: 'letter-big', text: l === "'" ? "'" : l.charAt(0).toUpperCase() + l.slice(1) + ' ' + l }),
      el('p', { class: 'lead', style: { margin: 0 } }, [sound, ' ', O.audioButton(audioFor(l), l)]),
      ex ? el('p', { style: { margin: '10px 0 0' } }, [el('span', { class: 'note', text: 'In words: ' }), el('strong', { text: ex })]) : null
    ]);
  }

  function renderAlphabet() {
    const grid = el('div', { class: 'letter-grid', role: 'group', 'aria-label': 'Qubee letters' }, LETTERS.map(([l], i) => el('button', {
      class: 'letter' + (['c', 'x', 'q', 'dh', 'ph', "'"].includes(l) ? ' special' : ''), 'aria-pressed': String(i === selected),
      onclick: () => { selected = i; document.getElementById('alphabet').replaceWith(renderAlphabet()); }
    }, [l])));
    return el('section', { id: 'alphabet', class: 'alphabet' }, [grid, letterPanel()]);
  }

  /* Game 1: same letters, different words */
  let pairStep = 0, pairScore = 0;
  function pairGame() {
    const box = el('div', { class: 'game', id: 'pair-game' });
    const paint = (feedback) => {
      if (pairStep >= PAIRS.length * 2) {
        box.replaceChildren(el('p', { class: 'q', text: O.tf('{n} of {t} right', { n: pairScore, t: PAIRS.length * 2 }) }), el('p', { text: 'Every doubled letter counts in Qubee.' }),
          el('button', { class: 'btn btn-red', onclick: () => { pairStep = 0; pairScore = 0; paint(); } }, ['Play again']));
        return;
      }
      const p = PAIRS[Math.floor(pairStep / 2)];
      const askFirst = pairStep % 2 === 0;
      const meaning = askFirst ? p.am : p.bm, right = askFirst ? p.a : p.b;
      const opts = pairStep % 3 === 0 ? [p.b, p.a] : [p.a, p.b];
      box.replaceChildren(...[
        el('p', { class: 'note', text: 'Which word means…' }),
        el('p', { class: 'q' }, ['“', el('span', { text: meaning }), '”']),
        el('div', { class: 'row' }, opts.map(o => el('button', { class: 'opt-big', lang: 'om', onclick: () => {
          const ok = o === right; if (ok) pairScore++;
          pairStep++;
          paint((ok ? O.tf('Yes!') : O.tf('Not quite: it is {word}.', { word: right })) + ' ' + O.tf(p.note));
        } }, [o]))),
        feedback ? el('p', { class: 'feedback', text: feedback }) : null
      ].filter(Boolean));
    };
    paint();
    return box;
  }

  /* Game 2: build the word from its letters */
  let wordIdx = 0;
  function buildGame() {
    const box = el('div', { class: 'game', id: 'build-game' });
    const paint = () => {
      const [word, meaning] = WORDS[wordIdx % WORDS.length];
      const letters = word.toLowerCase().split('');
      const shuffled = letters.map((ch, i) => ({ ch, i, k: (i * 7 + wordIdx * 3) % 11 })).sort((a, b) => a.k - b.k);
      let built = '';
      const used = new Set();
      const out = el('p', { class: 'built', lang: 'om', text: '_'.repeat(letters.length) });
      const tiles = el('div', { class: 'row' }, shuffled.map(t => {
        const b = el('button', { class: 'tile', lang: 'om', onclick: () => {
          if (used.has(t.i)) return;
          used.add(t.i); b.disabled = true; built += t.ch;
          out.textContent = built + '_'.repeat(letters.length - built.length);
          if (built.length === letters.length) {
            const ok = built === word.toLowerCase();
            const m = O.tf(meaning);
            msg.textContent = ok ? 'Baay’ee gaarii! ' + O.tf('{word} means {meaning}.', { word, meaning: m }) : O.tf('Close: the word is {word} ({meaning}).', { word, meaning: m });
            msg.className = 'feedback ' + (ok ? 'ok' : 'no');
          }
        } }, [t.ch]);
        return b;
      }));
      const msg = el('p', { class: 'feedback' });
      box.replaceChildren(
        el('p', { class: 'note', text: 'Spell the word for…' }),
        el('p', { class: 'q' }, ['“', el('span', { text: meaning }), '”']),
        out, tiles, msg,
        el('div', { class: 'row' }, [
          el('button', { class: 'btn btn-line', onclick: paint }, ['Start again']),
          el('button', { class: 'btn btn-red', onclick: () => { wordIdx++; paint(); } }, ['Next word'])
        ])
      );
    };
    paint();
    return box;
  }

  function render() {
    document.getElementById('page').replaceChildren(el('div', { class: 'wrap', style: { paddingBottom: '72px' } }, [
      el('div', { class: 'page-head' }, [
        el('p', { class: 'kicker', text: 'Qubee · The alphabet' }),
        el('h1', { text: 'Learn to read Afaan Oromoo' }),
        el('p', { text: 'Afaan Oromoo, spoken by more than 40 million people, is written in Qubee, the Latin alphabet adopted in 1991. Most letters sound as you expect. The highlighted ones are the special sounds. Tap any letter.' })
      ]),
      renderAlphabet(),
      el('div', { class: 'games' }, [
        el('section', {}, [el('h2', { class: 'section-title', style: { fontSize: '30px' }, text: 'One letter, new word' }), pairGame()]),
        el('section', {}, [el('h2', { class: 'section-title', style: { fontSize: '30px' }, text: 'Build the word' }), buildGame()])
      ]),
      el('p', { class: 'note', style: { marginTop: '28px' } }, [
        'Sounds and examples: ', el('a', { href: 'https://en.wikipedia.org/wiki/Oromo_language', text: 'Oromo language (Wikipedia)' }),
        '. ', 'More words: ', el('a', { href: 'words', text: 'the phrasebook' }), '.'
      ])
    ]));
  }

  document.addEventListener('DOMContentLoaded', render);
})();
