/* City page, filled from data/cities.json by ?c=<id>. */
(function () {
  const O = window.Oromia;
  const { el, loadJSON, weather, describeWeather, fmtDate, saveButton } = O;
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function weatherCard(c) {
    const box = el('div', { class: 'side-card' }, [el('h3', { text: 'WEATHER NOW' }), el('p', { class: 'note', text: 'Loading…' })]);
    weather(c.lat, c.lon).then(w => {
      const now = describeWeather(w.current.weather_code);
      const nowRow = el('div', { class: 'wx-now' }, [
        el('span', { html: now.svg(44) }),
        el('span', { class: 'temp', text: Math.round(w.current.temperature_2m) + '°C' }),
        el('span', { text: now.text })
      ]);
      const days = w.daily.time.map((d, i) => {
        const k = describeWeather(w.daily.weather_code[i]);
        return el('div', {}, [
          el('span', { text: i === 0 ? 'Today' : DAYS[new Date(d + 'T00:00:00').getDay()] }),
          el('span', { html: k.svg(26), style: { display: 'block', margin: '6px 0' } }),
          el('b', { text: Math.round(w.daily.temperature_2m_max[i]) + '°' }),
          el('span', { class: 'note', text: Math.round(w.daily.temperature_2m_min[i]) + '°' }),
          w.daily.precipitation_probability_max ? el('span', { class: 'note', style: { display: 'block' }, text: (w.daily.precipitation_probability_max[i] ?? 0) + '% rain' }) : null
        ]);
      });
      box.replaceChildren(el('h3', { text: 'WEATHER NOW' }), nowRow, el('div', { class: 'forecast' }, days),
        el('p', { class: 'note', style: { margin: '10px 0 0' } }, ['Forecast: ', el('a', { href: 'https://open-meteo.com/', text: 'Open-Meteo' })]));
    }).catch(() => box.replaceChildren(el('h3', { text: 'WEATHER' }), el('p', { class: 'note', text: 'Weather is unavailable right now.' })));
    return box;
  }

  function render(c, places, zones, dir) {
    document.title = c.name + ' (' + c.alt + ') · oromiyaa.et';
    const zone = zones.zones.find(z => z.id === c.zone);
    const entries = dir.entries.filter(e => e.city === c.dir);
    const placeList = (c.places || []).map(id => places.find(p => p.id === id)).filter(Boolean);

    const hero = el('section', { class: 'city-hero', style: { background: c.color } }, [
      el('p', { class: 'kicker', style: { color: 'rgba(255,255,255,.85)' }, text: c.featured ? 'Magaalaa guddoo · Main city' : 'Magaalaa · City' }),
      el('h1', { text: c.name }),
      el('p', { class: 'alt', text: c.alt + (c.km ? ' · about ' + c.km + ' km from Finfinnee by road' : '') + (c.elevation ? ' · ' + c.elevation : '') }),
      el('span', { class: 'role', text: c.role }),
      el('div', { class: 'row', style: { marginTop: '22px' } }, [
        saveButton('city', c.id, c.name),
        el('a', { class: 'btn btn-paper', href: 'directory.html?city=' + encodeURIComponent(c.dir), text: 'Addresses in ' + c.name }),
        zone ? el('a', { class: 'btn btn-line', style: { color: '#fff', borderColor: 'rgba(255,255,255,.5)' }, href: 'map.html#' + zone.id, text: 'On the map' }) : null
      ])
    ]);
    hero.insertAdjacentHTML('afterbegin', c.featured ? window.OromiaArt.skyline : window.OromiaArt.hills);
    hero.querySelector('.save-btn').style.cssText = 'color:#fff;border-color:rgba(255,255,255,.5)';
    window.Oromia.heroPhoto(hero, c);

    // Neighbourhood picker
    let areaBox = null;
    if (c.areas && c.areas.length) {
      const note = el('p', { class: 'area-note', text: c.areas[0][1] });
      const buttons = c.areas.map(([name, line], i) => el('button', {
        class: 'area', 'aria-pressed': String(i === 0),
        onclick: e => { buttons.forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); note.textContent = line; }
      }, [name]));
      areaBox = el('section', { class: 'reveal' }, [el('h2', { text: 'Neighbourhoods' }), el('div', { class: 'areas' }, buttons), note]);
    }

    const main = el('div', { class: 'city-main' }, [
      el('section', {}, [el('h2', { text: 'About ' + c.name }), el('p', { text: c.summary })]),
      c.highlights && c.highlights.length ? el('section', { class: 'reveal' }, [
        el('h2', { text: 'Don’t miss' }),
        el('div', { class: 'highlights' }, c.highlights.map(([n, l, id]) => id
          ? el('a', { class: 'highlight is-link', href: 'place.html?p=' + id }, [el('strong', { text: n }), el('span', { text: l }), el('span', { class: 'hl-more', text: 'See the place →' })])
          : el('div', { class: 'highlight' }, [el('strong', { text: n }), el('span', { text: l })])))
      ]) : null,
      areaBox,
      placeList.length ? el('section', { class: 'reveal' }, [
        el('h2', { text: 'Places nearby' }),
        el('div', { class: 'grid-cards' }, placeList.map(p => el('a', { class: 'card', href: 'place.html?p=' + p.id }, [
          el('span', { class: 'meta', text: p.type || '' }), el('h3', { text: p.name, style: { fontSize: '20px' } }), p.summary ? el('p', { text: p.summary }) : null
        ])))
      ]) : null,
      c.getThere && c.getThere.length ? el('section', { class: 'reveal' }, [
        el('h2', { text: 'Getting there' }),
        el('ul', { style: { margin: 0, paddingLeft: '20px', color: 'var(--text-soft)', fontSize: '17px', lineHeight: 1.7 } }, c.getThere.map(s => el('li', { text: s }))),
        el('p', { class: 'note', style: { margin: '18px 0 0' }, text: 'Apps that help:' }),
        window.Oromia.appStrip(c.featured ? ['ride', 'feres', 'yango', 'ethiopian', 'maps'] : ['mengedegna', 'ethiopian', 'ride', 'maps'])
      ]) : null,
      el('section', { class: 'reveal' }, [
        el('h2', { text: 'Important addresses' }),
        entries.length
          ? el('div', { class: 'saved-list' }, entries.slice(0, 8).map(e => el('div', { class: 'saved-item' }, [
              el('span', {}, [el('strong', { text: e.name }), el('br'), el('span', { class: 'note', text: e.address || 'Address to confirm' })]),
              e.phone ? el('a', { class: 'btn btn-red', href: 'tel:' + e.phone.replace(/\s/g, ''), text: 'Call' }) : el('span', { class: 'note', text: 'Number to confirm' })
            ])))
          : el('p', { text: 'Addresses for ' + c.name + ' are being added.' }),
        el('a', { href: 'directory.html?city=' + encodeURIComponent(c.dir), text: 'See all addresses in ' + c.name + ' →', style: { display: 'inline-block', marginTop: '12px', fontWeight: 600 } })
      ])
    ]);

    const safety = el('div', { class: 'side-card' }, [
      el('h3', { text: 'SAFETY' }),
      el('p', { style: { margin: 0, lineHeight: 1.55 } }, [
        c.featured
          ? 'Finfinnee is generally calm for visitors. The countrywide travel advisory still applies; take normal city care at night.'
          : zone
            ? (zone.advisory
              ? zone.name + ' zone is on the do-not-travel list (' + fmtDate(zones.advisory.issued) + '). Ask locally about roads and conditions before you go.'
              : zone.name + ' is not on the do-not-travel list (' + fmtDate(zones.advisory.issued) + '). Ask locally before you go.')
            : 'Ask locally before you go.'
      ]),
      el('a', { href: 'map.html' + (zone ? '#' + zone.id : ''), text: 'Zone status →', style: { display: 'inline-block', marginTop: '10px' } })
    ]);

    let prayer = null;
    if (window.PrayerTimes) {
      const hanafi = !!(O.store.get('oromia.prayer', {}).hanafi);
      const now = new Date();
      const next = window.PrayerTimes.next(now, c.lat, c.lon, hanafi);
      prayer = el('div', { class: 'side-card' }, [
        el('h3', { text: 'PRAYER TIMES TODAY' }),
        el('p', { style: { margin: '0 0 10px', fontWeight: 600 }, text: 'Next: ' + next.name + ' at ' + next.clock }),
        el('div', { class: 'prayer-list' }, window.PrayerTimes.forDay(now, c.lat, c.lon, hanafi).map(p =>
          el('div', { class: p.key === next.key ? 'now' : '' }, [el('span', { text: p.name }), el('b', { text: p.clock })]))),
        el('p', { class: 'note', style: { margin: '10px 0 0' } }, ['Muslim World League method. ', el('a', { href: 'tools.html#prayer', text: 'Settings' })])
      ]);
    }

    const side = el('aside', { class: 'city-side' }, [
      weatherCard(c),
      prayer,
      safety,
      el('div', { class: 'side-card' }, [
        el('h3', { text: 'PLAN FROM HERE' }),
        el('p', { style: { margin: '0 0 12px' }, text: 'Build a day-by-day trip that starts in ' + c.name + '.' }),
        el('a', { class: 'btn btn-red', href: 'plan.html?from=' + c.id, text: 'Plan a trip' })
      ]),
      el('div', { class: 'side-card' }, [
        el('h3', { text: 'EMERGENCY' }),
        el('div', { class: 'row' }, [el('a', { class: 'btn btn-red', href: 'tel:991', text: 'Police 991' }), el('a', { class: 'btn btn-red', href: 'tel:907', text: 'Ambulance 907' })])
      ])
    ]);

    document.getElementById('city').replaceChildren(
      el('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' }, [el('a', { href: 'cities.html', text: 'Cities' }), '/', el('span', { text: c.name })]),
      hero,
      el('div', { class: 'city-grid' }, [main, side])
    );
    O.watchReveals();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const id = new URLSearchParams(location.search).get('c') || 'finfinnee';
    try {
      const [ci, pl, zn, dr] = await Promise.all(['cities', 'places', 'zones', 'directory'].map(f => loadJSON('data/' + f + '.json')));
      const c = ci.cities.find(x => x.id === id);
      if (!c) {
        document.getElementById('city').replaceChildren(el('p', { class: 'empty', style: { marginTop: '32px' } }, ['We don’t have that city yet. ', el('a', { href: 'cities.html', text: 'See all cities' })]));
        return;
      }
      render(c, pl.places, zn, dr);
    } catch (e) {
      document.getElementById('city').replaceChildren(el('p', { class: 'empty', text: 'This page could not load. ' + e.message }));
    }
  });
})();
