/* Tools: today's Ethiopian date, Ethiopian clock, date converter, birr converter. */
(function () {
  const O = window.Oromia;
  const { ethiopian, store } = O;
  const G_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const fmtE = ([y, m, d]) => d + ' ' + ethiopian.monthName(m) + ' ' + y;
  const fmtG = ([y, m, d]) => d + ' ' + G_MONTHS[m - 1] + ' ' + y;

  function renderToday() {
    const n = ethiopian.now();
    document.getElementById('today-et').textContent = fmtE(ethiopian.today());
    document.getElementById('today-g').textContent = fmtG([n.y, n.m, n.d]) + ' in the Gregorian calendar, in Ethiopia now';
    tick();
  }

  function tick() {
    const t = ethiopian.time();
    document.getElementById('et-time').textContent = t.hour + ':' + String(t.minute).padStart(2, '0') + ' ' + O.pick(t.part);
  }

  function fillMonths() {
    const sel = document.getElementById('em');
    const cur = sel.value;
    sel.replaceChildren(...ethiopian.months().map((n, i) => { const o = document.createElement('option'); o.value = i + 1; o.textContent = n; return o; }));
    if (cur) sel.value = cur;
  }

  function convertG() {
    const v = document.getElementById('gdate').value;
    if (!v) return;
    const [y, m, d] = v.split('-').map(Number);
    document.getElementById('g2e').textContent = fmtE(ethiopian.fromGregorian(y, m, d));
  }

  function convertE() {
    const y = Number(document.getElementById('ey').value), m = Number(document.getElementById('em').value), d = Number(document.getElementById('ed').value);
    const out = document.getElementById('e2g');
    const max = m === 13 ? (y % 4 === 3 ? 6 : 5) : 30;
    if (!y || !m || !d || d < 1 || d > max) { out.textContent = m === 13 ? 'Qaammee has ' + max + ' days that year' : 'Pick a day from 1 to 30'; return; }
    out.textContent = fmtG(ethiopian.toGregorian(y, m, d));
  }

  /* Indicative exchange rate from a free, keyless service, cached for 6 hours. */
  let rates = null;
  async function loadRates() {
    const note = document.getElementById('rate-note');
    const cached = store.get('oromia.rates', null);
    if (cached && Date.now() - cached.at < 6 * 3600 * 1000) { rates = cached; return; }
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/ETB');
      const data = await res.json();
      if (data.result !== 'success') throw new Error('no rates');
      rates = { at: Date.now(), updated: data.time_last_update_utc, rates: data.rates };
      store.set('oromia.rates', rates);
    } catch (e) {
      note.textContent = cached ? 'Showing a saved rate; could not refresh right now.' : 'Rates are unavailable right now.';
      if (cached) rates = cached;
    }
  }
  function convertMoney() {
    const out = document.getElementById('to-etb'), note = document.getElementById('rate-note');
    if (!rates) { out.textContent = '—'; return; }
    const cur = document.getElementById('cur').value, amt = Number(document.getElementById('amt').value) || 0;
    const perEtb = rates.rates[cur];
    if (!perEtb) { out.textContent = '—'; return; }
    const etb = amt / perEtb;
    out.textContent = etb.toLocaleString('en-US', { maximumFractionDigits: 0 }) + ' birr';
    note.textContent = '1 ' + cur + ' ≈ ' + (1 / perEtb).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' birr · indicative rate, updated ' + new Date(rates.updated || rates.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' · source: ExchangeRate-API';
  }

  /* Prayer times for any city, with the next prayer counting down */
  let pcities = [];
  function renderPrayer() {
    if (!pcities.length || !window.PrayerTimes) return;
    const c = pcities.find(x => x.id === document.getElementById('pcity').value) || pcities[0];
    const hanafi = document.getElementById('pasr').value === '1';
    O.store.set('oromia.prayer', { city: c.id, hanafi });
    const now = new Date();
    const list = window.PrayerTimes.forDay(now, c.lat, c.lon, hanafi);
    const next = window.PrayerTimes.next(now, c.lat, c.lon, hanafi);
    const h = Math.floor(next.inHours), m = Math.round((next.inHours - h) * 60);
    document.getElementById('pnext').textContent = 'Next: ' + next.name + ' at ' + next.clock + ' · in ' + (h ? h + ' h ' : '') + m + ' min';
    document.getElementById('plist').replaceChildren(...list.map(p => O.el('div', { class: p.key === next.key ? 'now' : '' }, [O.el('span', { text: p.name }), O.el('b', { text: p.clock })])));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    O.loadJSON('data/cities.json').then(({ cities }) => {
      pcities = cities;
      const saved = O.store.get('oromia.prayer', {});
      const sel = document.getElementById('pcity');
      sel.replaceChildren(...cities.map(c => { const o = document.createElement('option'); o.value = c.id; o.textContent = c.name + ' (' + c.alt.split(',')[0] + ')'; return o; }));
      if (saved.city) sel.value = saved.city;
      if (saved.hanafi) document.getElementById('pasr').value = '1';
      renderPrayer();
      setInterval(renderPrayer, 30000);
    }).catch(() => { document.getElementById('pnext').textContent = 'Prayer times could not load.'; });
    ['pcity', 'pasr'].forEach(id => document.getElementById(id).addEventListener('change', renderPrayer));
    fillMonths();
    const now = new Date();
    document.getElementById('gdate').value = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    const e = ethiopian.fromGregorian(now.getFullYear(), now.getMonth() + 1, now.getDate());
    document.getElementById('ey').value = e[0];
    document.getElementById('em').value = e[1];
    document.getElementById('ed').value = e[2];
    renderToday(); convertG(); convertE();
    setInterval(tick, 15000);
    document.getElementById('gdate').addEventListener('input', convertG);
    ['ed', 'em', 'ey'].forEach(id => document.getElementById(id).addEventListener('input', convertE));
    ['amt', 'cur'].forEach(id => document.getElementById(id).addEventListener('input', convertMoney));
    await loadRates();
    convertMoney();
  });
  O.onLang(() => { if (document.getElementById('em')) { fillMonths(); renderToday(); convertG(); } });
})();

/* Emergency: save the numbers to the phone's contacts as a vCard, so they work with no signal or browser. */
(function () {
  const btn = document.getElementById('save-contacts'); if (!btn) return;
  const CONTACTS = [['Police (Ethiopia)', '991'], ['Ambulance (Ethiopia)', '907']];
  btn.addEventListener('click', () => {
    const vcf = CONTACTS.map(([n, tel]) => ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + n, 'N:' + n + ';;;;', 'ORG:Emergency · oromiyaa.et', 'TEL;TYPE=VOICE:' + tel, 'END:VCARD'].join('\r\n')).join('\r\n');
    const url = URL.createObjectURL(new Blob([vcf], { type: 'text/vcard' }));
    const a = document.createElement('a'); a.href = url; a.download = 'oromia-emergency-numbers.vcf'; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    const note = document.getElementById('save-contacts-note'); if (note) note.textContent = 'Downloaded. Open the file to add the numbers to your contacts.';
  });
})();
