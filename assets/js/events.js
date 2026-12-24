/* Events: upcoming holidays in date order, the next one with a live countdown. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON, ethiopian } = O;
  // Dates follow the chosen language, as on /eessa (browsers without that language fall back on their own).
  // A browser without Afaan Oromoo dates would show US-style English, so it gets the site's English format instead.
  const hasOm = (() => { try { return Intl.DateTimeFormat.supportedLocalesOf('om').length > 0; } catch (e) { return false; } })();
  const loc = () => O.lang === 'om' ? (hasOm ? 'om-ET' : 'en-GB') : (O.lang === 'en' ? 'en-GB' : O.lang);
  let list = [], undated = [], filter = 'all', timer = null;

  // Ethiopian New Year falls on 12 September in the year before a Gregorian leap year.
  function newYearDay(y) { return ((y + 1) % 4 === 0 && ((y + 1) % 100 !== 0 || (y + 1) % 400 === 0)) ? 12 : 11; }

  function upcoming(data) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const out = [];
    [today.getFullYear(), today.getFullYear() + 1].forEach(y => {
      data.fixed.forEach(e => {
        let d;
        if (e.id === 'timket') {
          // Timket is 11 Tir in the Ethiopian calendar: 19 January, or 20 January in some years.
          const [gy, gm, gd] = ethiopian.toGregorian(y - 8, 5, 11);
          d = new Date(gy, gm - 1, gd);
        } else {
          const day = e.id === 'newyear' ? newYearDay(y) : (e.id === 'meskel' ? newYearDay(y) + 16 : e.day);
          d = new Date(y, e.month - 1, day);
        }
        if (d >= today) out.push({ ...e, date: d });
      });
    });
    data.dated.filter(e => e.date).forEach(e => { const d = new Date(e.date + 'T00:00:00'); if (d >= today) out.push({ ...e, date: d }); });
    out.sort((a, b) => a.date - b.date);
    // Keep the next twelve months only.
    const limit = new Date(today); limit.setFullYear(limit.getFullYear() + 1);
    return out.filter(e => e.date < limit);
  }

  function countdown(e) {
    const box = el('div', { class: 'countdown', 'aria-label': 'Time left' });
    const paint = () => {
      const ms = Math.max(0, e.date - new Date());
      const parts = [[Math.floor(ms / 864e5), 'days'], [Math.floor(ms / 36e5) % 24, 'hours'], [Math.floor(ms / 6e4) % 60, 'min']];
      box.replaceChildren(...parts.map(([n, l]) => el('div', {}, [el('b', { text: String(n) }), el('span', { text: l })])));
    };
    paint();
    clearInterval(timer);
    timer = setInterval(paint, 30000);
    return box;
  }

  function etDate(d) {
    const [y, m, day] = ethiopian.fromGregorian(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return day + ' ' + ethiopian.monthName(m) + ' ' + y;
  }

  function render() {
    const next = list[0];
    if (next) {
      document.getElementById('next').replaceChildren(el('section', { class: 'next-event', style: { background: next.type === 'Oromo festival' ? '#0B5D3B' : '#0F7A4F' } }, [
        el('div', {}, [
          el('p', { class: 'kicker', 'data-nobi': '', style: { color: 'rgba(255,255,255,.85)' } }, [el('span', {}, [el('span', { text: 'Next up:' }), ' ', el('span', { text: next.type })])]),
          el('h2', { text: next.name }),
          el('p', { style: { margin: '10px 0 0', fontSize: '18px', opacity: .95 }, text: next.date.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + etDate(next.date) })
        ]),
        countdown(next)
      ]));
    }
    const types = ['all', ...new Set(list.map(e => e.type))];
    document.getElementById('event-filter').replaceChildren(...types.map(t => el('button', {
      class: 'pill', 'aria-pressed': String(filter === t), onclick: () => { filter = t; render(); }
    }, [t === 'all' ? 'Everything' : t])));
    const shown = list.filter(e => filter === 'all' || e.type === filter);
    document.getElementById('events').replaceChildren(
      ...shown.map((e, i) => el('article', { class: 'event', style: { animationDelay: (i * 40) + 'ms' } }, [
        el('div', { class: 'when' }, [el('b', { text: String(e.date.getDate()) }), el('span', { text: e.date.toLocaleDateString(loc(), { month: 'short' }) + ' ' + e.date.getFullYear() })]),
        el('div', { class: 'info' }, [
          el('h3', { text: e.name }),
          el('span', { class: 'eth', text: (e.om ? e.om + ' · ' : '') + etDate(e.date) }),
          e.about ? el('p', { text: e.about }) : null
        ]),
        el('span', { class: 'note', text: e.type })
      ])),
      ...undated.filter(e => filter === 'all' || e.type === filter).map(e => el('article', { class: 'event' }, [
        el('div', { class: 'when' }, [el('b', { text: '?' }), el('span', { text: 'date tbc' })]),
        el('div', { class: 'info' }, [el('h3', { text: e.name }), el('p', { text: e.about })]),
        el('span', { class: 'note', text: e.type })
      ]))
    );
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const data = await loadJSON('data/events.json');
      list = upcoming(data);
      undated = data.dated.filter(e => !e.date);
      render();
    } catch (e) {
      document.getElementById('events').replaceChildren(el('p', { class: 'empty', text: 'Events could not load. ' + e.message }));
    }
  });
  O.onLang(() => { if (list.length) render(); });

  window.OromiaEvents = { upcoming };
})();
