/* Tools: today's Ethiopian date, Ethiopian clock, date converter, birr converter. */
(function () {
  const O = window.Oromia;
  const { ethiopian, store } = O;
  const G_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const fmtE = ([y, m, d]) => d + ' ' + ethiopian.monthName(m) + ' ' + y;
  const fmtG = ([y, m, d]) => d + ' ' + G_MONTHS[m - 1] + ' ' + y;

  function renderToday() {
    const now = new Date();
    const e = ethiopian.fromGregorian(now.getFullYear(), now.getMonth() + 1, now.getDate());
    document.getElementById('today-et').textContent = fmtE(e);
    document.getElementById('today-g').textContent = fmtG([now.getFullYear(), now.getMonth() + 1, now.getDate()]) + ' in the Gregorian calendar';
    tick();
  }

  function tick() {
    const t = ethiopian.time(new Date());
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

  document.addEventListener('DOMContentLoaded', async () => {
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
