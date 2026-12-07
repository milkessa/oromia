/* Place page: one page template filled from data/places.json, chosen by ?p=<id>. */
(function () {
  const { el, loadJSON } = window.Oromia;
  let cur = null; // the place being shown, so each gap can ask for exactly what is missing
  const todo = (text, field) => el('span', { class: 'todo-wrap' }, [el('span', { class: 'todo', text: text || 'to be confirmed' }), ' ', window.Oromia.tellUs({ type: 'place', item: cur ? cur.name : '', missing: field || '' }, 'Tell us')]);
  const fmt = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  function render(p, zone, all, advisory) {
    cur = p;
    document.title = p.name + ' · oromiyaa.et';
    const byId = id => all.find(x => x.id === id);
    const safe = zone && !zone.advisory;
    const main = document.getElementById('place');

    const tour = p.tour ? el('section', {}, [
      el('h2', { text: 'Look around first' }),
      el('div', { class: 'tour' }, [
        el('p', { class: 'display', text: '360° tour from Visit Oromia', style: { margin: 0, fontSize: '22px', fontWeight: 700, color: 'var(--text)' } }),
        p.tourStops ? el('p', { text: p.tourStops.join(' · '), style: { margin: 0, fontSize: '14px', color: 'var(--muted)' } }) : null,
        el('div', { class: 'row' }, [el('button', { class: 'btn btn-red', type: 'button', onclick: ev => { const frame = el('iframe', { src: p.tour, title: '360° tour of ' + p.name, class: 'tour-frame', allow: 'fullscreen; xr-spatial-tracking; gyroscope; accelerometer', loading: 'lazy' }); ev.currentTarget.closest('.tour').append(frame); ev.currentTarget.remove(); } }, ['Open the tour here']), el('a', { class: 'btn btn-paper', href: p.tour, target: '_blank', rel: 'noopener', text: 'Open full screen' })])
      ])
    ]) : null;

    const heroBox = el('div', { class: 'place-hero' }, [el('p', { class: 'photo-wait', style: { margin: 0, fontSize: '13px' } }, ['No photo yet. ', window.Oromia.tellUs({ type: 'photo', item: p.name, missing: 'a photo' }, 'Share yours')])]);
    window.Oromia.heroPhoto(heroBox, p).then(ok => { if (ok) { const w = heroBox.querySelector('.photo-wait'); if (w) w.remove(); } });
    main.replaceChildren(
      el('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' }, [
        el('a', { href: 'map.html', text: 'Map' }), '/',
        zone ? el('a', { href: 'map.html#' + zone.id, text: zone.name }) : 'Oromia', '/',
        el('span', { text: p.name })
      ]),
      heroBox,
      el('div', { class: 'place-title' }, [
        el('div', { style: { flex: '1 1 560px' } }, [
          el('p', { class: 'kicker', 'data-nobi': '', text: (zone ? zone.name + ' · ' : '') + (p.type || '') }),
          el('h1', { text: p.name })
        ]),
        el('div', { class: 'row' }, [
          window.Oromia.saveButton('place', p.id, p.name),
          el('a', { class: 'btn btn-red', href: 'map.html#' + (zone ? zone.id : ''), text: 'See on the map' })
        ])
      ]),
      el('dl', { class: 'facts' }, [
        el('div', {}, [el('dt', { text: 'From Finfinnee' }), el('dd', {}, [p.distance || todo('', 'distance from Finfinnee')])]),
        el('div', {}, [el('dt', { text: 'Entry fee' }), el('dd', {}, [p.fee || todo('', 'entry fee')])]),
        el('div', {}, [el('dt', { text: 'Best season' }), el('dd', {}, [p.season || todo('', 'best season')])]),
        el('div', {}, [el('dt', { text: 'Safety' }), el('dd', { text: zone ? (safe ? 'Check locally' : 'Advisory') : '—', style: { color: safe ? '#0F7A4F' : '#084A2F' } })])
      ]),
      el('div', { class: 'place-body' }, [
        el('div', { class: 'place-main' }, [
          el('section', {}, [el('h2', { text: 'Why go' }), el('p', {}, [p.summary || todo('A local writer is preparing this description.', 'a description')])]),
          tour,
          el('section', {}, [el('h2', { text: 'Getting there' }),
            p.getThere && p.getThere.length ? el('ol', {}, p.getThere.map(s => el('li', { text: s }))) : el('p', {}, [todo('Routes, travel times and road status are being added.', 'how to get there')])]),
          el('section', {}, [el('h2', { text: 'Where to stay' }),
            p.stay && p.stay.length ? el('ul', {}, p.stay.map(s => el('li', {}, [el('a', { href: 'directory.html?q=' + encodeURIComponent(s), text: s })]))) : el('p', {}, [todo('Places to stay are being added.')])])
        ]),
        el('aside', { class: 'place-side' }, [
          el('div', { class: 'side-card', style: safe ? { borderColor: '#1C8F5F' } : { borderColor: '#0F7A4F' } }, [
            el('h3', { text: 'SAFETY' }),
            el('p', { style: { margin: 0, fontSize: '15px', lineHeight: 1.55 } }, [
              zone ? zone.name + (safe ? ' is not on the do-not-travel list ' : ' is on the do-not-travel list ') + '(' + fmt(advisory.issued) + '). ' : '',
              'Ask locally about the road before you leave.'
            ]),
            el('a', { href: 'map.html#' + (zone ? zone.id : ''), text: 'Zone status →', style: { display: 'inline-block', marginTop: '10px' } })
          ]),
          el('div', { class: 'side-card' }, [
            el('h3', { text: 'SAY IT IN AFAAN OROMOO' }),
            el('p', { style: { margin: '0 0 6px' } }, [el('strong', { text: 'Akkam?' }), ' Hello, how are you?']),
            el('p', { style: { margin: 0 } }, [el('strong', { text: 'Galatoomi.' }), ' Thank you.'])
          ]),
          p.nearby && p.nearby.length ? el('div', { class: 'side-card' }, [
            el('h3', { text: 'NEARBY' }),
            el('ul', { style: { margin: 0, paddingLeft: '18px' } }, p.nearby.filter(byId).map(id => el('li', {}, [el('a', { href: 'place.html?p=' + id, text: byId(id).name })])))
          ]) : null,
          p.source ? el('p', { style: { margin: 0, fontSize: '13px', color: 'var(--muted)' } }, ['Source: ', el('a', { href: p.source, text: 'Visit Oromia' })]) : null
        ])
      ])
    );
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const id = new URLSearchParams(location.search).get('p') || 'wanchi-dandi';
    try {
      const [pl, zn] = await Promise.all([loadJSON('data/places.json'), loadJSON('data/zones.json')]);
      const p = pl.places.find(x => x.id === id);
      if (!p) {
        document.getElementById('place').replaceChildren(el('p', { class: 'empty', style: { marginTop: '32px' } },
          ['We don’t have a page for that place yet. ', el('a', { href: 'map.html', text: 'Browse the map' })]));
        return;
      }
      render(p, zn.zones.find(z => z.id === p.zone), pl.places, zn.advisory);
    } catch (e) {
      document.getElementById('place').replaceChildren(el('p', { class: 'empty', text: 'This page could not load. ' + e.message }));
    }
  });
})();
