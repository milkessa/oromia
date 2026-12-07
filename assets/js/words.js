/* Phrasebook with a quiz. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON } = O;
  let groups = [], mode = 'list', quiz = null;
  const best = () => O.store.get('oromia.quizBest', 0);

  function renderModes() {
    document.getElementById('modes').replaceChildren(...[['list', 'Phrasebook'], ['quiz', 'Quiz yourself']].map(([id, label]) =>
      el('button', { class: 'pill', role: 'tab', 'aria-selected': String(mode === id), onclick: () => { mode = id; if (id === 'quiz') newQuiz(); render(); } }, [label])));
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
        !p.audio ? el('a', { class: 'tell-us', href: 'contribute.html?mission=voice&phrase=' + encodeURIComponent(p.om) + '#voice', text: '🎙 Record it' }) : null
      ].filter(Boolean))))
    ])));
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
        el('p', { class: 'q', text: quiz.score + ' of ' + quiz.qs.length }),
        el('p', { text: quiz.score >= 6 ? 'Baay’ee gaarii! Very good.' : 'Keep going: try again and the words will stick.' }),
        el('p', { class: 'score', text: 'Your best: ' + Math.max(best(), quiz.score) }),
        el('button', { class: 'btn btn-red', onclick: () => { newQuiz(); render(); } }, ['Play again'])
      ]);
    }
    const others = quiz.all.filter(x => x !== q).map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
    const opts = quiz.optsFor === quiz.i ? quiz.opts : (quiz.opts = [q, ...others].map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), quiz.optsFor = quiz.i, quiz.opts);
    return el('div', { class: 'quiz' }, [
      el('p', { class: 'note', style: { color: '#6B6A60', margin: 0 }, text: 'Question ' + (quiz.i + 1) + ' of ' + quiz.qs.length + ' · score ' + quiz.score }),
      el('p', { class: 'q', text: q.om }),
      el('p', { style: { margin: '0 0 12px', fontWeight: 600 }, text: 'What does it mean?' }),
      el('div', { class: 'opts' }, opts.map(o => {
        const chosen = quiz.picked !== null;
        const cls = 'opt' + (chosen && o === q ? ' right' : '') + (chosen && o === quiz.picked && o !== q ? ' wrong' : '');
        return el('button', { class: cls, disabled: chosen ? true : null, onclick: () => {
          quiz.picked = o; if (o === q) quiz.score++; render();
          setTimeout(() => { quiz.i++; quiz.picked = null; render(); }, 1100);
        } }, [o.en]);
      }))
    ]);
  }

  function render() {
    renderModes();
    document.getElementById('words-body').replaceChildren(mode === 'list' ? renderList() : renderQuiz());
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      groups = (await loadJSON('data/phrases.json')).groups;
      if (location.hash === '#quiz') { mode = 'quiz'; newQuiz(); }
      render();
    } catch (e) {
      document.getElementById('words-body').replaceChildren(el('p', { class: 'empty', text: 'The phrasebook could not load. ' + e.message }));
    }
  });
  O.onLang(() => { if (groups.length && mode === 'list') render(); });
})();
