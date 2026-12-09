/* Place page: one page template filled from data/places.json, chosen by ?p=<id>.
 * Photos: the lead photo and a gallery of every freely licensed photo in the place's Wikipedia article
 * (Wikimedia Commons), each credited with its author and licence. */
(function () {
  const { el, loadJSON } = window.Oromia;
  let cur = null; // the place being shown, so each gap can ask for exactly what is missing
  const todo = (text, field) => el('span', { class: 'todo-wrap' }, [el('span', { class: 'todo', text: text || 'to be confirmed' }), ' ', window.Oromia.tellUs({ type: 'place', item: cur ? cur.name : '', missing: field || '' }, 'Tell us')]);
  const fmt = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const CITY = { finfinnee: 'Finfinnee', bishoftu: 'Bishoftu', adama: 'Adama', jimma: 'Jimma', robe: 'Robe', nekemte: 'Nekemte', ambo: 'Ambo', shashamane: 'Shashamane', sheger: 'Sheger' };

  /* ---------- Gallery: free photos from the Wikipedia article ---------- */
  const strip = html => { const t = document.createElement('div'); t.innerHTML = html || ''; return (t.textContent || '').trim().replace(/\s+/g, ' '); };
  async function galleryPhotos(title) {
    const key = 'oromia.gallery.' + title, hit = window.Oromia.store.get(key, null);
    if (hit && Date.now() - hit.at < 7 * 864e5) return hit.v;
    const url = 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({
      action: 'query', format: 'json', origin: '*', generator: 'images', titles: title, gimlimit: '40',
      prop: 'imageinfo', iiprop: 'url|extmetadata|mime|size', iiurlwidth: '960'
    });
    const data = await (await fetch(url)).json();
    const pages = Object.values((data.query && data.query.pages) || {});
    const v = pages.map(pg => ({ name: pg.title || '', i: (pg.imageinfo || [])[0] })).filter(x => x.i
      && /image\/jpe?g/.test(x.i.mime || '') && (x.i.width || 0) >= 600
      && /commons\.wikimedia\.org/.test(x.i.descriptionurl || '')
      && !/map|logo|flag|locator|coat of arms|seal|icon|diagram|chart|signature/i.test(x.name))
      .slice(0, 12).map(x => {
        const m = x.i.extmetadata || {};
        return { src: x.i.thumburl || x.i.url, full: x.i.url, link: x.i.descriptionurl, alt: strip(m.ImageDescription && m.ImageDescription.value).slice(0, 140) || x.name.replace(/^File:|\.\w+$/g, ''),
          credit: strip(m.Artist && m.Artist.value).slice(0, 80) || 'Wikimedia Commons', licence: (m.LicenseShortName && m.LicenseShortName.value) || '' };
      });
    window.Oromia.store.set(key, { at: Date.now(), v });
    return v;
  }
  function gallery(p) {
    const box = el('section', { class: 'place-gallery', hidden: true }, [el('h2', { text: 'Photos' }), el('div', { class: 'pg-grid' })]);
    if (!p.wiki) return box;
    const dlg = el('dialog', { class: 'pg-dialog', 'aria-label': 'Photo' });
    galleryPhotos(p.wiki).then(list => {
      if (!list || list.length < 2) return;
      const grid = box.querySelector('.pg-grid');
      const open = i => {
        const ph = list[i];
        dlg.replaceChildren(
          el('img', { src: ph.full, alt: ph.alt }),
          el('p', { class: 'pg-cap' }, [ph.alt + ' · Photo: ', el('a', { href: ph.link, target: '_blank', rel: 'noopener', text: ph.credit }), ph.licence ? ' · ' + ph.licence : '']),
          el('div', { class: 'pg-nav' }, [
            el('button', { type: 'button', class: 'btn btn-line', text: '← Previous', onclick: () => open((i - 1 + list.length) % list.length) }),
            el('button', { type: 'button', class: 'btn btn-line', text: 'Close', onclick: () => dlg.close() }),
            el('button', { type: 'button', class: 'btn btn-line', text: 'Next →', onclick: () => open((i + 1) % list.length) })
          ]));
        if (!dlg.open) dlg.showModal();
      };
      dlg.addEventListener('keydown', e => { const i = list.findIndex(x => dlg.querySelector('img') && x.full === dlg.querySelector('img').getAttribute('src')); if (e.key === 'ArrowRight') open((i + 1) % list.length); if (e.key === 'ArrowLeft') open((i - 1 + list.length) % list.length); });
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      grid.replaceChildren(...list.map((ph, i) => el('figure', { class: 'pg-item' }, [
        el('button', { type: 'button', class: 'pg-open', 'aria-label': 'Open photo: ' + ph.alt, onclick: () => open(i) }, [el('img', { src: ph.src, alt: ph.alt, loading: 'lazy', decoding: 'async' })]),
        el('figcaption', {}, [el('a', { href: ph.link, target: '_blank', rel: 'noopener', text: ph.credit }), ph.licence ? ' · ' + ph.licence : ''])
      ])));
      box.append(dlg, el('p', { class: 'note', text: 'Photos from Wikimedia Commons, used under their free licences. Have a better photo? Share it on the Contribute page.' }));
      box.hidden = false;
    }).catch(() => {});
    return box;
  }

  function render(p, zone, all, advisory) {
    cur = p;
    document.title = p.name + ' · oromiyaa.et';
    const byId = id => all.find(x => x.id === id);
    const safe = zone && !zone.advisory;
    const main = document.getElementById('place');
    const cityName = p.city ? CITY[p.city] || p.city : '';

    const tour = p.tour ? el('section', {}, [
      el('h2', { text: 'Look around first' }),
      el('div', { class: 'tour' }, [
        el('p', { class: 'display', text: '360° tour from Visit Oromia', style: { margin: 0, fontSize: '22px', fontWeight: 700, color: 'var(--text)' } }),
        p.tourStops ? el('p', { text: p.tourStops.join(' · '), style: { margin: 0, fontSize: '14px', color: 'var(--muted)' } }) : null,
        el('div', { class: 'row' }, [el('button', { class: 'btn btn-red', type: 'button', onclick: ev => { const frame = el('iframe', { src: p.tour, title: '360° tour of ' + p.name, loading: 'lazy', allow: 'fullscreen; xr-spatial-tracking', style: { width: '100%', height: '420px', border: 0, borderRadius: '14px' } }); ev.target.closest('.tour').append(frame); ev.target.remove(); }, text: 'Open the 360° tour' })])
      ])
    ]) : null;

    const heroBox = el('div', { class: 'place-hero' }, [el('p', { class: 'photo-wait', style: { margin: 0, fontSize: '13px' } }, ['No photo yet. ', window.Oromia.tellUs({ type: 'photo', item: p.name, missing: 'a photo' }, 'Share yours')])]);
    window.Oromia.heroPhoto(heroBox, p).then(ok => { if (ok) { const w = heroBox.querySelector('.photo-wait'); if (w) w.remove(); } });

    // on wide screens the grid fills itself; on phones (two columns) an odd short fact would leave a gap, so the last one spans
    const evenFacts = dl => { const short = [...dl.children].filter(d => !d.classList.contains('fact-long')); if (short.length % 2) short[short.length - 1].classList.add('fact-fill'); return dl; };
    const fact = (label, value, field) => el('div', { class: value && value.length > 26 ? 'fact-long' : '' }, [el('dt', { text: label }), el('dd', {}, [value || todo('', field)])]);
    const list = (items, ordered) => el(ordered ? 'ol' : 'ul', { class: ordered ? 'steps-list' : 'see-list' }, items.map(s => el('li', { text: s })));
    const maps = p.lat && p.lon ? el('div', { class: 'row map-links' }, [
      el('a', { class: 'btn btn-line', href: 'https://www.openstreetmap.org/?mlat=' + p.lat + '&mlon=' + p.lon + '#map=14/' + p.lat + '/' + p.lon, target: '_blank', rel: 'noopener', text: 'Open in OpenStreetMap' }),
      el('a', { class: 'btn btn-line', href: 'https://www.google.com/maps/search/?api=1&query=' + p.lat + ',' + p.lon, target: '_blank', rel: 'noopener', text: 'Open in Google Maps' })
    ]) : null;
    const sources = (p.sources && p.sources.length ? p.sources : p.source ? [{ label: 'Visit Oromia', url: p.source }] : []);

    main.replaceChildren(
      el('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' }, [
        el('a', { href: 'map.html', text: 'Map' }), '/',
        zone ? el('a', { href: 'map.html#' + zone.id, text: zone.name }) : p.city ? el('a', { href: 'city.html?c=' + p.city, text: cityName }) : 'Oromia', '/',
        el('span', { text: p.name })
      ]),
      heroBox,
      el('div', { class: 'place-title' }, [
        el('div', { style: { flex: '1 1 560px' } }, [
          el('p', { class: 'kicker', 'data-nobi': '', text: (zone ? zone.name : cityName) + (p.type ? ' · ' + p.type : '') }),
          el('h1', { text: p.name }),
          p.summary ? el('p', { class: 'place-lede', text: p.summary }) : null
        ]),
        el('div', { class: 'row' }, [
          window.Oromia.saveButton('place', p.id, p.name),
          el('a', { class: 'btn btn-red', href: zone ? 'map.html#' + zone.id : p.city ? 'city.html?c=' + p.city : 'map.html', text: zone ? 'See on the map' : 'More in ' + (cityName || 'Oromia') })
        ])
      ]),
      evenFacts(el('dl', { class: 'facts' }, [
        p.city === 'finfinnee' ? fact('Where', p.address, 'address') : fact('From Finfinnee', p.distance, 'distance from Finfinnee'),
        fact('Opening hours', p.hours, 'opening hours'),
        fact('Entry fee', p.fee, 'entry fee'),
        fact('Time to allow', p.time_needed, 'time to allow'),
        fact('Best season', p.season, 'best season')
      ])),
      el('div', { class: 'place-body' }, [
        el('div', { class: 'place-main' }, [
          el('section', {}, [el('h2', { text: 'About' }),
            ...(p.about && p.about.length ? p.about.map(t => el('p', { text: t })) : [el('p', {}, [p.summary || todo('A local writer is preparing this description.', 'a description')])])]),
          p.see && p.see.length ? el('section', {}, [el('h2', { text: 'What to see and do' }), list(p.see)]) : null,
          gallery(p),
          tour,
          el('section', {}, [el('h2', { text: 'Getting there' }),
            p.address && p.city !== 'finfinnee' ? el('p', { class: 'address-line' }, [el('strong', { text: 'Where: ' }), p.address]) : null,
            p.getThere && p.getThere.length ? list(p.getThere, true) : el('p', {}, [todo('Routes, travel times and road status are being checked.', 'how to get there')]),
            maps]),
          p.tips && p.tips.length ? el('section', {}, [el('h2', { text: 'Good to know' }), list(p.tips)]) : null,
          el('section', {}, [el('h2', { text: 'Where to stay' }),
            p.stay && p.stay.length ? el('ul', {}, p.stay.map(s => el('li', {}, [el('a', { href: 'directory.html?q=' + encodeURIComponent(s), text: s })])))
              : el('p', {}, [p.city ? el('a', { href: 'directory.html?cat=hotel&q=' + encodeURIComponent(cityName), text: 'Hotels in ' + cityName + ' →' }) : todo('Lodges and hotels nearby are being listed.', 'where to stay')])])
        ]),
        el('aside', { class: 'place-side' }, [
          el('div', { class: 'side-card' }, [
            el('h3', { text: 'Safety' }),
            el('p', { style: { margin: 0, fontSize: '15px', lineHeight: 1.55 } }, zone ? [
              zone.name + (safe ? ' is not on the do-not-travel list ' : ' is on the do-not-travel list ') + '(' + fmt(advisory.issued) + '). ',
              'Ask locally about the road before you leave.'
            ] : ['Finfinnee is not part of the zone advisory list. Usual big-city care: keep valuables out of sight in crowded places.']),
            zone ? el('a', { href: 'map.html#' + zone.id, text: 'Zone status →', style: { display: 'inline-block', marginTop: '10px' } }) : null
          ]),
          el('div', { class: 'side-card' }, [
            el('h3', { text: 'Say it in Afaan Oromoo' }),
            ...[{ om: 'Akkam?', en: 'Hello, how are you?' }, { om: 'Galatoomi.', en: 'Thank you.' }].concat(p.phrases || [])
              .map(x => el('p', { style: { margin: '0 0 6px' } }, [el('strong', { lang: 'om', text: x.om }), ' ', el('span', { text: x.en })]))
          ]),
          p.nearby && p.nearby.length ? el('div', { class: 'side-card' }, [
            el('h3', { text: 'Nearby' }),
            el('ul', { style: { margin: 0, paddingInlineStart: '18px' } }, p.nearby.filter(byId).map(id => el('li', {}, [el('a', { href: 'place.html?p=' + id, text: byId(id).name })])))
          ]) : null,
          sources.length ? el('div', { class: 'side-card sources-card' }, [el('h3', { text: 'Sources' }),
            el('ul', { style: { margin: 0, paddingInlineStart: '18px' } }, sources.map(s => el('li', {}, [el('a', { href: s.url, target: '_blank', rel: 'noopener', text: s.label })]))),
            el('p', { class: 'note', style: { margin: '8px 0 0' } }, [window.Oromia.tellUs({ type: 'place', item: p.name }, 'Something changed? Tell us')])]) : null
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
