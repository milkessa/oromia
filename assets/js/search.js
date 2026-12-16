/* The search page. The matching itself lives in search-core.js, shared with the search box. */
(function () {
  const O = window.Oromia, S = window.OromiaSearch;
  const { el, store } = O;
  let ready = false, lastQuery = '';

  function highlight(text, qwords) {
    const frag = document.createDocumentFragment();
    const ws = qwords.filter(w => w.length > 1);
    if (!ws.length) { frag.append(text); return frag; }
    const re = new RegExp('(' + ws.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
    text.split(re).forEach((part, i) => frag.append(i % 2 ? el('mark', { text: part }) : part));
    return frag;
  }

  /* ---------- Recent searches (this device only) ---------- */
  const recent = () => store.get('oromia.recent', []);
  function remember(q) {
    q = (q || '').trim();
    if (q.length < 2) return;
    store.set('oromia.recent', [q].concat(recent().filter(x => x.toLowerCase() !== q.toLowerCase())).slice(0, 8));
  }

  function chipRow(title, list, action) {
    return el('div', { class: 'recent' }, [
      el('h2', { class: 'recent-head' }, [title, action || null]),
      el('ul', { class: 'recent-chips', role: 'list' }, list.map(q => el('li', {}, [el('a', { class: 'pill', href: 'search?q=' + encodeURIComponent(q), text: q, onclick: e => { e.preventDefault(); run(q, true); } })])))
    ]);
  }

  function showStart() {
    const out = document.getElementById('s-results'), count = document.getElementById('s-count');
    const list = recent();
    count.textContent = O.tf(ready ? 'Search towns, places, addresses, phrases and holidays, in Afaan Oromoo, English or Amharic.' : 'Loading search…');
    out.replaceChildren(
      list.length ? chipRow('Recent searches', list, el('button', { type: 'button', class: 'linkish', text: 'Clear', 'aria-label': 'Clear recent searches', onclick: () => { store.set('oromia.recent', []); showStart(); } })) : '',
      chipRow('Try', ['Hospitals in Jimma', 'Debre Zeyit', 'Irreecha', 'Galatoomi', 'አዳማ ባንክ'])
    );
  }

  function render(q) {
    const out = document.getElementById('s-results'), count = document.getElementById('s-count');
    const r = S.query(q, 40);
    const qwords = q.trim().split(/\s+/);
    let msg;
    if (!r.total) msg = r.note || O.tf('Nothing found. Try another spelling, or the English, Afaan Oromoo or Amharic name.');
    else msg = O.tf(r.total === 1 ? '{n} result' : '{n} results', { n: r.total }) + (r.note ? '. ' + r.note : '');
    count.textContent = msg;
    const kids = [];
    r.groups.forEach(g => {
      if (!g.items.length) return;
      const sec = el('section', { class: 'result-group', 'aria-label': g.label || 'Results' }, [
        g.label ? el('h2', { class: 'result-group-h', text: g.label + ' (' + g.items.length + ')' }) : null,
        el('ul', { class: 'stack result-list', role: 'list' }, g.items.map(x => el('li', {}, [
          el('a', { class: 'result', href: x.href, onclick: () => remember(lastQuery) }, [
            el('span', { class: 'kind', text: S.kindLabel(x.kind) }),
            el('span', { class: 'result-text' }, [el('strong', {}, [highlight(x.title, qwords)]), x.sub ? el('span', {}, [highlight(x.sub, qwords)]) : null])
          ])
        ])))
      ]);
      kids.push(sec);
    });
    if (r.cats.length && !r.incomplete.length && !r.groups.some(g => g.id.startsWith('local') && g.items.length))
      kids.push(el('p', {}, [el('a', { class: 'btn btn-line', href: 'contribute?type=address&page=search#suggest', text: 'Know one? Suggest an address' })]));
    out.replaceChildren(...kids);
  }

  function run(q, fromChip) {
    lastQuery = q;
    const input = document.getElementById('sq');
    if (fromChip) { input.value = q; remember(q); }
    if (!q.trim()) { showStart(); history.replaceState(null, '', location.pathname); return; }
    history.replaceState(null, '', '?q=' + encodeURIComponent(q));
    if (ready) render(q);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const input = document.getElementById('sq');
    const q = new URLSearchParams(location.search).get('q') || '';
    input.value = q;
    showStart();
    let timer = 0;
    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => run(input.value), 120); });
    input.closest('form').addEventListener('submit', e => { e.preventDefault(); remember(input.value); run(input.value); });
    try {
      await S.load();
      ready = true;
      run(input.value);
    } catch (e) {
      document.getElementById('s-count').textContent = e.message;
    }
  });
})();
