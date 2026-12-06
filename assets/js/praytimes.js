/* Prayer times, calculated on the device so they work offline.
 * Method: Muslim World League (Fajr 18°, Isha 17°). Asr: standard (shadow 1) or Hanafi (shadow 2).
 * Based on the standard astronomical formulas used by PrayTimes.org. Times are for Ethiopia (UTC+3). */
(function (root) {
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
  const dsin = d => Math.sin(rad(d)), dcos = d => Math.cos(rad(d)), dtan = d => Math.tan(rad(d));
  const darcsin = x => deg(Math.asin(x)), darccos = x => deg(Math.acos(x)), darctan2 = (y, x) => deg(Math.atan2(y, x)), darccot = x => deg(Math.atan(1 / x));

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function sunPosition(jd) {
    const D = jd - 2451545.0;
    const g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
    const L = fix(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g), 360);
    const e = 23.439 - 0.00000036 * D;
    const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
    const eqt = q / 15 - fix(RA, 24);
    const decl = darcsin(dsin(e) * dsin(L));
    return { declination: decl, equation: eqt };
  }

  function compute(date, lat, lng, opts) {
    const o = Object.assign({ fajr: 18, isha: 17, asr: 1, tz: 3 }, opts || {});
    const et = new Date(date.getTime() + o.tz * 3600 * 1000); // the calendar day in Ethiopia
    const jDate = julian(et.getUTCFullYear(), et.getUTCMonth() + 1, et.getUTCDate()) - lng / (15 * 24);
    const midDay = t => fix(12 - sunPosition(jDate + t).equation, 24);
    const sunAngleTime = (angle, t, ccw) => {
      const decl = sunPosition(jDate + t).declination, noon = midDay(t);
      const tt = 1 / 15 * darccos((-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat)));
      return noon + (ccw ? -tt : tt);
    };
    const asrTime = (factor, t) => {
      const decl = sunPosition(jDate + t).declination;
      const angle = -darccot(factor + dtan(Math.abs(lat - decl)));
      return sunAngleTime(angle, t);
    };
    // First pass with rough guesses, as in the reference implementation.
    let times = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, isha: 18 };
    const portion = x => { const r = {}; for (const k in x) r[k] = x[k] / 24; return r; };
    for (let i = 0; i < 1; i++) {
      const p = portion(times);
      times = {
        fajr: sunAngleTime(o.fajr, p.fajr, true),
        sunrise: sunAngleTime(0.833, p.sunrise, true),
        dhuhr: midDay(p.dhuhr),
        asr: asrTime(o.asr, p.asr),
        sunset: sunAngleTime(0.833, p.sunset),
        isha: sunAngleTime(o.isha, p.isha)
      };
    }
    const adj = o.tz - lng / 15;
    const out = {};
    for (const k in times) out[k] = times[k] + adj;
    out.maghrib = out.sunset;     // MWL: Maghrib at sunset
    return out;
  }

  function toClock(h) {
    h = fix(h + 0.5 / 60, 24);    // round to the nearest minute
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  }

  const ORDER = [['fajr', 'Fajr'], ['sunrise', 'Sunrise'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']];

  root.PrayerTimes = {
    compute, toClock, ORDER,
    forDay(date, lat, lng, hanafi) {
      const t = compute(date, lat, lng, { asr: hanafi ? 2 : 1 });
      return ORDER.map(([k, name]) => ({ key: k, name, hours: t[k], clock: toClock(t[k]) }));
    },
    // The next prayer from now (Ethiopia time), skipping sunrise.
    next(now, lat, lng, hanafi) {
      const eatHours = ((now.getUTCHours() + 3) % 24) + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
      const today = this.forDay(now, lat, lng, hanafi).filter(p => p.key !== 'sunrise');
      const n = today.find(p => p.hours > eatHours);
      if (n) return { ...n, inHours: n.hours - eatHours };
      const tomorrow = new Date(now.getTime() + 864e5);
      const f = this.forDay(tomorrow, lat, lng, hanafi)[0];
      return { ...f, inHours: f.hours + 24 - eatHours };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
