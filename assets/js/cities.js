/* Cities list: Finfinnee featured, then every other city with live weather. */
(function () {
  const { el, loadJSON, weather, describeWeather } = window.Oromia;

  async function fillWeather(node, c) {
    try {
      const w = await weather(c.lat, c.lon);
      const d = describeWeather(w.current.weather_code);
      node.classList.remove('loading');
      node.innerHTML = d.svg(20) + ' ' + Math.round(w.current.temperature_2m) + '° · ' + d.text;
    } catch (e) {
      node.textContent = '';
    }
  }

  function capitalCard(c) {
    const wx = el('span', { class: 'wx loading', style: { color: '#fff' }, text: 'Weather…' });
    const card = el('a', { class: 'capital', href: 'city.html?c=' + c.id }, [
      el('div', { style: { flex: '1 1 420px' } }, [
        el('span', { class: 'label', text: c.role }),
        el('h2', { text: c.name }),
        el('p', { class: 'alt', text: c.alt + ' · ' + c.elevation })
      ]),
      el('div', { style: { flex: '1 1 340px', display: 'flex', flexDirection: 'column', gap: '16px' } }, [
        el('p', { class: 'sum', text: c.summary }),
        el('div', { class: 'row' }, [wx, el('span', { class: 'btn btn-paper', text: 'Explore Finfinnee →' })])
      ])
    ]);
    card.insertAdjacentHTML('afterbegin', window.OromiaArt.skyline);
    fillWeather(wx, c);
    return card;
  }

  function cityCard(c, i) {
    const wx = el('span', { class: 'wx loading', text: 'Weather…' });
    const card = el('a', { class: 'card city-card reveal', href: 'city.html?c=' + c.id, style: { transitionDelay: (i % 4) * 60 + 'ms' } }, [
      el('span', { class: 'swatch', style: { background: c.color } }),
      el('span', { class: 'km', text: c.km ? 'About ' + c.km + ' km from Finfinnee' : 'Around Finfinnee' }),
      el('h3', { text: c.name }),
      el('span', { class: 'meta', text: c.alt }),
      el('p', { text: c.role }),
      el('div', { style: { marginTop: 'auto' } }, [wx])
    ]);
    fillWeather(wx, c);
    return card;
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const { cities } = await loadJSON('data/cities.json');
      const cap = cities.find(c => c.featured);
      document.getElementById('capital').replaceChildren(capitalCard(cap));
      document.getElementById('city-grid').replaceChildren(...cities.filter(c => !c.featured).map(cityCard));
      window.Oromia.watchReveals();
    } catch (e) {
      document.getElementById('city-grid').replaceChildren(el('p', { class: 'empty', text: 'Cities could not load. ' + e.message }));
    }
  });
})();
