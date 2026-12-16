/* Home page delights. None of them blocks or delays the page.
 * - The odaa tree grows in on a visitor's first visit (skipped if they prefer reduced motion).
 * - Night sky with stars after dark; a festive touch on holidays (from data/events.json).
 * - Proverb of the day (data/proverbs.json) and "Did you know?" (data/facts.json).
 * - "Play the sound of Oromia": only on a tap, never by itself. Shows only when assets/audio/welcome.mp3 exists. */
(function () {
  'use strict';
  const O = window.Oromia, $ = id => document.getElementById(id);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = O.store;

  /* ---------- The tree grows in, once ---------- */
  const odaa = $('odaa');
  if (odaa && !reduce && !store.get('oromia.grown', false)) {
    odaa.classList.add('grow');
    setTimeout(() => { odaa.classList.remove('grow'); store.set('oromia.grown', true); }, 2600);
  }

  /* ---------- Night and holidays ---------- */
  const hero = $('hero');
  const h = new Date().getHours();
  if (hero && (h >= 20 || h < 5)) hero.classList.add('is-night');

  // Holidays: the same countdown as the hero's 'Next holiday' chip (dates in Ethiopia, leap years handled).
  const now = new Date();
  if (O.nextHoliday) O.nextHoliday().then(n => {
    if (!n || n.days !== 0 || !hero) return;
    hero.classList.add('festive');
  }).catch(() => {});

  /* ---------- Proverb of the day ---------- */
  const dayNo = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  O.loadJSON('data/proverbs.json').then(d => {
    const list = (d.proverbs || []).filter(p => p.om); if (!list.length) { $('proverb-day').classList.add('gone'); return; }
    const p = list[dayNo % list.length];
    $('pd-om').textContent = p.om;
    $('pd-en').textContent = '“' + p.en + '”';
    $('pd-meaning').replaceChildren(p.meaning || '', p.checked ? '' : O.el('span', { class: 'pd-draft', text: ' Draft translation.' }), ' ',
      O.el('a', { href: p.source_url, target: '_blank', rel: 'noopener', text: 'Source: ' + p.source }));
    $('proverb-day').hidden = false;
  }).catch(() => { $('proverb-day').classList.add('gone'); });

  /* ---------- Did you know? ---------- */
  if ($('dyk')) O.loadJSON('data/facts.json').then(d => {
    const facts = d.facts || []; if (!facts.length) return;
    let i = (dayNo + Math.floor(Math.random() * facts.length)) % facts.length;
    const show = () => {
      const f = facts[i];
      $('dyk-text').textContent = f.text;
      $('dyk-more').href = f.more || 'culture';
    };
    show();
    $('dyk-next').addEventListener('click', () => { i = (i + 1) % facts.length; show(); });
    $('dyk').hidden = false;
  }).catch(() => {});

  /* ---------- The sound of Oromia (tap to play) ---------- */
  const btn = $('sound-btn'), SRC = 'assets/audio/welcome.mp3';
  if (!btn) return;
  let audio = null, fadeT = null;
  fetch(SRC, { method: 'HEAD' }).then(r => {
    if (!r.ok) return;
    btn.hidden = false;
    // Phones never let music start by itself, so for someone who had it on last time, offer to resume.
    if (store.get('oromia.sound', false)) $('sound-label').textContent = 'Resume the music';
  }).catch(() => {});
  const label = on => { const cr = $('sound-credit'); if (cr) cr.hidden = !on; btn.setAttribute('aria-pressed', String(on)); $('sound-label').textContent = on ? 'Pause the music' : 'Play the sound of Oromia'; btn.classList.toggle('on', on); };
  // Fade in a fixed number of steps. iPhones ignore audio.volume (it always reads 1), so the fade must
  // finish on a count, not on reaching the target volume, or pause would never happen.
  const fade = (to, done) => {
    clearInterval(fadeT);
    const from = audio.volume, steps = 12;
    let i = 0;
    fadeT = setInterval(() => {
      i++;
      try { audio.volume = Math.max(0, Math.min(1, from + (to - from) * i / steps)); } catch (e) {}
      if (i >= steps) { clearInterval(fadeT); if (done) done(); }
    }, 50);
  };
  const play = () => {
    if (!audio) { audio = new Audio(SRC); audio.loop = true; audio.preload = 'auto'; }
    audio.volume = 0;
    audio.play().then(() => { fade(0.6); label(true); store.set('oromia.sound', true); }).catch(() => label(false));
  };
  const pause = (remember) => {
    if (!audio) return;
    fade(0, () => audio.pause()); label(false);
    if (remember) store.set('oromia.sound', false);
  };
  btn.addEventListener('click', () => { if (audio && !audio.paused && btn.classList.contains('on')) pause(true); else play(); });
  // Quiet when the tab is hidden; resume when they come back, if it was playing.
  let wasOn = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { wasOn = btn.classList.contains('on'); if (wasOn) pause(false); }
    else if (wasOn) play();
  });
  // Pause if a song starts in the music teaser or player.
  window.addEventListener('oromia:song-play', () => pause(false));
})();
