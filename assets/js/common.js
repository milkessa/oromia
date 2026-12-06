/* oromia.et: shared behaviour for every page.
 * - Language switch (Afaan Oromoo, English, Amharic), remembered in the browser.
 * - Any element with data-i18n="key" gets its text from STRINGS[lang][key].
 * - Loads JSON data files and registers the offline service worker.
 */
(function () {
  const STRINGS = {
    om: {
      'nav.map': 'Kaartaa', 'nav.visit': 'Daawwannaa', 'nav.directory': 'Teessoo', 'nav.culture': 'Aadaa',
      'cta.map': 'Kaartaa bani', 'footer.tag': 'Oromiyaa xiqqoo. Finfinnee keessatti, garee Visit Oromia waliin hojjetame.',
      'footer.about': "Waa'ee keenya", 'footer.report': 'Dogoggora gabaasi'
    },
    en: {
      'nav.map': 'Map', 'nav.visit': 'Visit', 'nav.directory': 'Directory', 'nav.culture': 'Culture',
      'cta.map': 'Open the map', 'footer.tag': 'Little Oromia, made in Finfinnee with the Visit Oromia team.',
      'footer.about': 'About', 'footer.report': 'Report a change'
    },
    am: {
      'nav.map': 'ካርታ', 'nav.visit': 'ጉብኝት', 'nav.directory': 'አድራሻ', 'nav.culture': 'ባህል',
      'cta.map': 'ካርታውን ክፈት', 'footer.tag': 'ትንሿ ኦሮሚያ፣ በፊንፊኔ ከቪዚት ኦሮሚያ ቡድን ጋር የተሰራ።',
      'footer.about': 'ስለ እኛ', 'footer.report': 'ስህተት ይጠቁሙ'
    }
  };

  const LANGS = ['om', 'en', 'am'];
  const listeners = [];

  function storedLang() {
    try {
      const v = localStorage.getItem('oromia.lang');
      if (LANGS.includes(v)) return v;
    } catch (e) { /* storage blocked: fall through */ }
    const nav = (navigator.language || 'en').slice(0, 2);
    return nav === 'om' ? 'om' : nav === 'am' ? 'am' : 'en';
  }

  let lang = storedLang();

  function t(key) {
    return (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key;
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-lang]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
    });
    listeners.forEach(fn => fn(lang));
  }

  function setLang(next) {
    if (!LANGS.includes(next)) return;
    lang = next;
    try { localStorage.setItem('oromia.lang', next); } catch (e) { /* ignore */ }
    applyLang();
  }

  async function loadJSON(path) {
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) throw new Error('Could not load ' + path + ' (' + res.status + ')');
    return res.json();
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === undefined || v === null || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    });
    (children || []).forEach(c => { if (c != null) node.append(c.nodeType ? c : document.createTextNode(c)); });
    return node;
  }

  function pick(obj) {
    // Picks the current language from {om, en, am}, falling back to English.
    if (obj == null || typeof obj !== 'object') return obj;
    return obj[lang] || obj.en || obj.om || '';
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-lang]');
    if (btn) setLang(btn.dataset.lang);
  });

  document.addEventListener('DOMContentLoaded', () => {
    applyLang();
    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* offline mode unavailable */ });
    });
  }

  window.Oromia = {
    get lang() { return lang; },
    t, setLang, loadJSON, el, pick,
    onLang(fn) { listeners.push(fn); }
  };
})();
