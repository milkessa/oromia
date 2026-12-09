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
    // Phones: the phone's own share menu. Computers: copy the link and show the main apps to share to,
    // because the computer share window is easy to miss or has few apps.
    const text = cfg.share_text || '';
    const targets = document.getElementById('camp-targets');
    const enc = encodeURIComponent, both = enc((text ? text + ' ' : '') + url);
    const showTargets = () => {
      targets.replaceChildren(...[
        ['WhatsApp', 'https://wa.me/?text=' + both],
        ['Telegram', 'https://t.me/share/url?url=' + enc(url) + '&text=' + enc(text)],
        ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url)],
        ['X', 'https://twitter.com/intent/tweet?url=' + enc(url) + '&text=' + enc(text)],
        ['Email', 'mailto:?subject=' + enc(site) + '&body=' + both]
      ].map(([label, href]) => O.el('a', { class: 'camp-target', href, target: href.startsWith('mailto:') ? null : '_blank', rel: 'noopener', text: label })));
      targets.hidden = false;
    };
    const phone = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    document.getElementById('camp-share').addEventListener('click', () => {
      if (phone && navigator.share) {
        navigator.share({ title: site, text, url }).then(() => say('Thanks for sharing!')).catch(() => { say('Share it to:'); showTargets(); });
        return;
      }
      showTargets();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText((text ? text + ' ' : '') + url).then(() => say('Link copied. Paste it anywhere, or share to:'), () => say('Share it to:'));
      else say('Share it to:');
    });
    document.getElementById('camp-x').addEventListener('click', () => { O.store.set(KEY, true); sec.hidden = true; });
    sec.hidden = false;
  }).catch(() => {});
})();
