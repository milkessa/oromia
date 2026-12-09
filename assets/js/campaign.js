/* "Help us build it" panel on the home page for the first months (settings: data/campaign.json).
 * Shows between 'start' and 'end' (Ethiopia dates). "Not now" hides it for good on that device.
 * "Share the link" opens the phone's share sheet, or copies the link where there is none. */
(function () {
  'use strict';
  const O = window.Oromia; if (!O) return;
  const sec = document.getElementById('campaign'); if (!sec) return;
  const KEY = 'oromia.camp.closed';
  if (O.store.get(KEY, false)) return;
  O.loadJSON('data/campaign.json').then(cfg => {
    const et = O.ethiopian.now(), pad = n => String(n).padStart(2, '0'), today = et.y + '-' + pad(et.m) + '-' + pad(et.d);
    if ((cfg.start && today < cfg.start) || (cfg.end && today > cfg.end)) return;
    const logo = document.querySelector('.logo-word');
    const site = logo ? logo.textContent.trim() : 'oromia.et';
    sec.querySelectorAll('.js-site').forEach(n => { n.textContent = site; });
    const url = new URL('./', location.href).href;
    const note = document.getElementById('camp-note');
    const say = t => { note.textContent = t; };
    document.getElementById('camp-share').addEventListener('click', () => {
      const text = cfg.share_text || '';
      if (navigator.share) {
        navigator.share({ title: site, text, url }).then(() => say('Thanks for sharing!')).catch(() => {});
        return;
      }
      const done = () => say('Link copied');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText((text ? text + ' ' : '') + url).then(done, () => say(url));
      else say(url);
    });
    document.getElementById('camp-x').addEventListener('click', () => { O.store.set(KEY, true); sec.hidden = true; });
    sec.hidden = false;
  }).catch(() => {});
})();
