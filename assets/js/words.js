/* Phrasebook, step-by-step lessons with flashcards, and a quiz. Lesson progress stays on this device. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON } = O;
  let groups = [], mode = 'list', quiz = null, lesson = null, focusNext = null;
  const best = () => O.store.get('oromia.quizBest', 0);

  function renderModes() {
    document.getElementById('modes').replaceChildren(...[['list', 'Phrasebook'], ['lessons', 'Lessons'], ['quiz', 'Quiz yourself']].map(([id, label]) =>
      el('button', { class: 'pill', role: 'tab', 'aria-selected': String(mode === id), onclick: () => { mode = id; lesson = null; if (id === 'quiz') newQuiz(); history.replaceState(null, '', id === 'list' ? location.pathname : '#' + id); render(); } }, [label])));
  }

  function renderList() {
    const other = O.lang === 'am' ? 'am' : 'en';
    return el('div', {}, groups.map(g => el('section', { class: 'phrase-group reveal in' }, [
      el('h2', { text: g.name }),
      el('div', { class: 'phrases' }, g.items.map(p => el('div', { class: 'phrase' }, [
        el('strong', {}, [p.om, ' ', O.audioButton(p.audio, p.om)]),
        el('span', { text: p[other] }),
        other === 'en' && p.am ? el('small', { text: p.am }) : (p.en && other !== 'en' ? el('small', { text: p.en }) : null),
        !p.checked ? O.tellUs({ type: 'translation', item: p.om + ' = ' + p.en, missing: 'native speaker check' }, 'Native speaker? Check it') : null,
        !p.audio ? el('a', { class: 'tell-us', href: 'contribute?mission=voice&phrase=' + encodeURIComponent(p.om) + '#voice', text: '🎙 Record it' }) : null
      ].filter(Boolean))))
    ])));
  }


  /* ---------- Lessons: each phrase group is a lesson, learned with flashcards ---------- */
  const known = () => O.store.get('oromia.lessons', {});
  const knownIn = g => (known()[g.id] || []).filter(om => g.items.some(p => p.om === om));
  function mark(g, om, ok) {
    const all = known(), list = new Set(all[g.id] || []);
    ok ? list.add(om) : list.delete(om);
    all[g.id] = [...list];
    O.store.set('oromia.lessons', all);
  }

  function renderLessons() {
    const total = groups.reduce((s, g) => s + g.items.length, 0);
    const done = groups.reduce((s, g) => s + knownIn(g).length, 0);
    const next = groups.find(g => knownIn(g).length < g.items.length);
    return el('div', { class: 'lessons' }, [
      el('p', { class: 'lesson-total' }, [el('strong', { text: done + ' of ' + total }), ' phrases learned. Your progress stays on this device.']),
      el('ol', { class: 'lesson-list' }, groups.map((g, i) => {
        const k = knownIn(g).length, n = g.items.length, pct = Math.round(k / n * 100);
        return el('li', { class: 'lesson' + (g === next ? ' is-next' : '') + (k === n ? ' is-done' : '') }, [
          el('span', { class: 'lesson-num', text: k === n ? '✓' : String(i + 1) }),
          el('div', { class: 'lesson-body' }, [
            el('strong', { text: g.name }),
            el('span', { class: 'note', text: k + ' of ' + n + ' learned' + (g === next ? ' · start here' : '') }),
            el('div', { class: 'pts-meter', role: 'img', 'aria-label': pct + '% learned' }, [el('span', { style: { width: pct + '%' } })])
          ]),
          el('button', { class: 'btn ' + (g === next ? 'btn-red' : 'btn-line'), type: 'button', onclick: () => startLesson(g) }, [k === n ? 'Practise again' : k ? 'Continue' : 'Start'])
        ]);
      })),
      done ? el('button', { class: 'linkish', type: 'button', onclick: async () => { if (await O.confirm('Start all lessons over?', 'Start over', 'Your progress in every lesson will be cleared on this device.')) { O.store.set('oromia.lessons', {}); render(); } } }, ['Start all lessons over']) : null
    ]);
  }

  function startLesson(g, onlyMissed) {
    const k = knownIn(g);
    let cards = g.items.filter(p => onlyMissed ? !k.includes(p.om) : true);
    if (!onlyMissed) cards = cards.filter(p => !k.includes(p.om)).concat(cards.filter(p => k.includes(p.om)));
    lesson = { g, cards, i: 0, shown: false, right: 0 };
    focusNext = '.quiz .q';
    render();
  }

  function renderCard() {
    const { g, cards, i } = lesson;
    const p = cards[i];
    const back = el('button', { class: 'linkish', type: 'button', onclick: () => { lesson = null; focusNext = '.lesson.is-next .btn, .lesson .btn'; render(); } }, ['← All lessons']);
    if (!p) {
      const missed = g.items.length - knownIn(g).length;
      return el('div', { class: 'quiz flash-done' }, [back,
        el('p', { class: 'kicker', style: { color: 'var(--red-dark)' }, text: g.name }),
        el('p', { class: 'q', tabindex: '-1', text: lesson.right + ' of ' + cards.length + ' known' }),
        el('p', { text: missed ? 'Baay’ee gaarii! ' + missed + ' still to learn in this lesson.' : 'Baay’ee gaarii! You know this whole lesson.' }),
        el('div', { class: 'flash-actions' }, [
          missed ? el('button', { class: 'btn btn-red', type: 'button', onclick: () => startLesson(g, true) }, ['Practise the ones I missed']) : null,
          (() => { const nx = groups.find(x => knownIn(x).length < x.items.length && x !== g); return nx ? el('button', { class: 'btn btn-line', type: 'button', onclick: () => startLesson(nx) }, ['Next lesson: ' + nx.name]) : null; })()
        ].filter(Boolean))
      ]);
    }
    const other = O.lang === 'am' ? 'am' : 'en';
    return el('div', { class: 'quiz flash' }, [back,
      el('p', { class: 'note', style: { margin: '8px 0 0' }, text: g.name + ' · card ' + (i + 1) + ' of ' + cards.length }),
      el('p', { class: 'q', tabindex: '-1', lang: 'om' }, [p.om, ' ', O.audioButton(p.audio, p.om)]),
      lesson.shown
        ? el('div', {}, [
            el('p', { class: 'flash-meaning', tabindex: '-1', text: p[other] || p.en }),
            other === 'en' && p.am ? el('p', { class: 'note', text: p.am }) : null,
            el('p', { style: { margin: '14px 0 10px', fontWeight: 600 }, text: 'Did you know it?' }),
            el('div', { class: 'flash-actions' }, [
              el('button', { class: 'btn btn-red', type: 'button', onclick: () => { mark(g, p.om, true); lesson.right++; lesson.i++; lesson.shown = false; focusNext = '.quiz .q'; render(); } }, ['Yes, I knew it']),
              el('button', { class: 'btn btn-line', type: 'button', onclick: () => { mark(g, p.om, false); lesson.i++; lesson.shown = false; focusNext = '.quiz .q'; render(); } }, ['Not yet'])
            ])
          ].filter(Boolean))
        : el('button', { class: 'btn btn-red', type: 'button', onclick: () => { lesson.shown = true; focusNext = '.flash-meaning'; render(); } }, ['Show the meaning']),
      !p.checked ? el('p', { class: 'note', style: { marginTop: '14px' }, text: 'This phrase is still waiting for a native speaker’s check.' }) : null
    ].filter(Boolean));
  }

  function newQuiz() {
    const all = groups.flatMap(g => g.items);
    const shuffled = all.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    quiz = { qs: shuffled.slice(0, 8), i: 0, score: 0, picked: null, all };
  }

  function renderQuiz() {
    const q = quiz.qs[quiz.i];
    if (!q) {
      if (quiz.score > best()) O.store.set('oromia.quizBest', quiz.score);
      return el('div', { class: 'quiz' }, [
        el('p', { class: 'kicker', style: { color: 'var(--red-dark)' }, text: 'Done' }),
        el('p', { class: 'q', tabindex: '-1', text: quiz.score + ' of ' + quiz.qs.length }),
        el('p', { text: quiz.score >= 6 ? 'Baay’ee gaarii! Very good.' : 'Keep going: try again and the words will stick.' }),
        el('p', { class: 'score', text: 'Your best: ' + Math.max(best(), quiz.score) }),
        el('button', { class: 'btn btn-red', onclick: () => { newQuiz(); render(); } }, ['Play again'])
      ]);
    }
    const others = quiz.all.filter(x => x !== q).map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
    const opts = quiz.optsFor === quiz.i ? quiz.opts : (quiz.opts = [q, ...others].map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), quiz.optsFor = quiz.i, quiz.opts);
    return el('div', { class: 'quiz' }, [
      el('p', { class: 'note', style: { color: 'var(--c-muted)', margin: 0 }, text: 'Question ' + (quiz.i + 1) + ' of ' + quiz.qs.length + ' · score ' + quiz.score }),
      el('p', { class: 'q', tabindex: '-1', lang: 'om', text: q.om }),
      el('p', { style: { margin: '0 0 12px', fontWeight: 600 }, text: 'What does it mean?' }),
      el('div', { class: 'opts' }, opts.map(o => {
        const chosen = quiz.picked !== null;
        const cls = 'opt' + (chosen && o === q ? ' right' : '') + (chosen && o === quiz.picked && o !== q ? ' wrong' : '');
        return el('button', { class: cls, disabled: chosen ? true : null, onclick: () => {
          quiz.picked = o; if (o === q) quiz.score++; focusNext = '.quiz-feedback'; render();
          setTimeout(() => { quiz.i++; quiz.picked = null; focusNext = '.quiz .q'; render(); }, 1800);
        } }, [o.en]);
      })),
      quiz.picked !== null ? el('p', { class: 'quiz-feedback', tabindex: '-1', role: 'status', text: quiz.picked === q ? 'Right: ' + q.om + ' means “' + q.en + '”.' : 'Not quite. ' + q.om + ' means “' + q.en + '”.' }) : null
    ].filter(Boolean));
  }

  function render() {
    renderModes();
    const body = document.getElementById('words-body');
    body.replaceChildren(mode === 'list' ? renderList() : mode === 'lessons' ? (lesson ? renderCard() : renderLessons()) : renderQuiz());
    // Keep keyboard and screen-reader users in place after each step, instead of dropping focus to the page top.
    if (focusNext) { const n = body.querySelector(focusNext); focusNext = null; if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', behavior: O.reduceMotion ? 'auto' : 'smooth' }); } }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      groups = (await loadJSON('data/phrases.json')).groups;
      if (location.hash === '#quiz') { mode = 'quiz'; newQuiz(); }
      if (location.hash === '#lessons') mode = 'lessons';
      render();
    } catch (e) {
      document.getElementById('words-body').replaceChildren(el('p', { class: 'empty', text: 'The phrasebook could not load. ' + e.message }));
    }
  });
  O.onLang(() => { if (groups.length && mode !== 'quiz') render(); });
})();
