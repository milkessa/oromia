/* Oromo music player. Songs play through YouTube's own player (kept visible, as YouTube requires),
 * driven by our controls: play/pause, next/previous, shuffle, repeat, seek, a track list and a mini bar.
 * Data: data/songs.json. If YouTube can't load, each song still opens on YouTube. */
(function () {
  const O = window.Oromia;
  const { el } = O;
  let songs = [], order = [], idx = 0, yt = null, ready = false, timer = 0, shuffle = false, repeat = false, playing = false;
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const cur = () => songs[order[idx]];
  const ICON = {
    play: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z" fill="currentColor"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5v14l11-7z" fill="currentColor"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 7h3c3 0 5 10 9 10h4M3 17h3c1.6 0 2.8-1.5 3.8-3.4M13 9.4C14 8 15 7 17 7h2M17 4l3 3-3 3M17 14l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 11V9a3 3 0 0 1 3-3h12M16 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  const $ = id => document.getElementById(id);

  function loadAPI() {
    return new Promise((res, rej) => {
      if (window.YT && window.YT.Player) return res();
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) prev(); res(); };
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = rej;
      document.head.append(s);
      setTimeout(() => rej(new Error('timeout')), 12000);
    });
  }

  function ui() {
    const seek = el('input', { type: 'range', id: 'mp-seek', min: '0', max: '1000', value: '0', 'aria-label': 'Seek' });
    seek.addEventListener('input', () => { setFill(seek); if (ready && yt.getDuration) yt.seekTo(yt.getDuration() * seek.value / 1000, true); });
    const btn = (id, label, html, fn, cls) => el('button', { id, class: 'mp-btn' + (cls ? ' ' + cls : ''), type: 'button', 'aria-label': label, html, onclick: fn });
    return el('div', { class: 'mp' }, [
      el('div', { class: 'mp-deck' }, [
        el('div', { class: 'mp-screen' }, [el('div', { id: 'mp-yt' }), el('div', { class: 'mp-fallback', id: 'mp-fallback', hidden: true })]),
        el('div', { class: 'mp-side' }, [
          el('div', { class: 'mp-now' }, [
            el('p', { class: 'mp-label' }, [el('span', { class: 'mp-eq', id: 'mp-eq', 'aria-hidden': 'true' }, [el('i'), el('i'), el('i')]), 'Now playing']),
            el('h2', { class: 'mp-title', id: 'mp-title' }),
            el('p', { class: 'mp-artist', id: 'mp-artist' }),
            el('p', { class: 'mp-note', id: 'mp-note' })
          ]),
          el('div', { class: 'mp-progress' }, [seek, el('div', { class: 'mp-times' }, [el('span', { id: 'mp-t', text: '0:00' }), el('span', { id: 'mp-d', text: '0:00' })])]),
          el('div', { class: 'mp-controls' }, [
            btn('mp-shuffle', 'Shuffle', ICON.shuffle, () => { shuffle = !shuffle; reorder(); paint(); }, 'ghost'),
            btn('mp-prev', 'Previous song', ICON.prev, () => go(-1)),
            btn('mp-play', 'Play', ICON.play, toggle, 'big'),
            btn('mp-next', 'Next song', ICON.next, () => go(1)),
            btn('mp-repeat', 'Repeat this song', ICON.repeat, () => { repeat = !repeat; paint(); }, 'ghost')
          ])
        ])
      ]),
      el('ol', { class: 'mp-list', id: 'mp-list', 'aria-label': 'Songs' })
    ]);
  }
  function setFill(r) { r.style.setProperty('--fill', (r.value / 10) + '%'); }

  function reorder() {
    const id = cur() && cur().id;
    order = songs.map((_, i) => i);
    if (shuffle) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    idx = Math.max(0, order.findIndex(i => songs[i].id === id));
  }

  function paint() {
    const s = cur(); if (!s) return;
    $('mp-title').textContent = s.title;
    $('mp-artist').textContent = s.artist + (s.year ? ' · ' + s.year : '');
    document.querySelector('.mp-deck').classList.toggle('is-playing', playing);
    $('mp-note').textContent = s.note || '';
    $('mp-play').innerHTML = playing ? ICON.pause : ICON.play;
    $('mp-play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    $('mp-shuffle').setAttribute('aria-pressed', String(shuffle));
    $('mp-repeat').setAttribute('aria-pressed', String(repeat));
    $('mp-eq').classList.toggle('on', playing);
    $('mp-list').replaceChildren(...order.map((i, n) => {
      const t = songs[i];
      return el('li', { class: n === idx ? 'now' : '' }, [el('button', { type: 'button', onclick: () => { idx = n; load(true); }, 'aria-current': n === idx ? 'true' : null }, [
        el('span', { class: 'mp-n' }, [n === idx && playing ? el('span', { class: 'mp-eq on', 'aria-hidden': 'true' }, [el('i'), el('i'), el('i')]) : String(n + 1).padStart(2, '0')]),
        el('span', { class: 'mp-li' }, [el('strong', { text: t.title }), el('small', { text: t.artist })]),
        el('span', { class: 'mp-yr', text: t.year ? String(t.year) : '' })
      ])]);
    }));
    const mini = $('mp-mini');
    if (mini) {
      mini.querySelector('.mini-title').textContent = s.title + ' · ' + s.artist;
      mini.querySelector('.mini-play').innerHTML = playing ? ICON.pause : ICON.play;
      mini.querySelector('.mini-play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    }
    const u = new URL(location.href); u.searchParams.set('play', s.id); history.replaceState(null, '', u);
  }

  function load(autoplay) {
    const s = cur();
    if (ready) { autoplay ? yt.loadVideoById(s.id) : yt.cueVideoById(s.id); }
    else showFallback(s, autoplay);
    paint();
  }
  function go(d) { idx = (idx + d + order.length) % order.length; load(true); }
  function toggle() {
    if (!ready) { const s = cur(); window.open('https://www.youtube.com/watch?v=' + s.id, '_blank', 'noopener'); return; }
    playing ? yt.pauseVideo() : yt.playVideo();
  }
  function showFallback(s, autoplay) {
    const f = $('mp-fallback'); f.hidden = false;
    f.replaceChildren(autoplay
      ? el('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + s.id + '?autoplay=1&rel=0', title: s.title, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true })
      : el('button', { class: 'stage-poster', 'aria-label': 'Play ' + s.title, onclick: () => showFallback(s, true) }, [el('img', { src: 'https://i.ytimg.com/vi/' + s.id + '/hqdefault.jpg', alt: '' }), el('span', { class: 'big-play', 'aria-hidden': 'true', html: ICON.play })]));
  }

  function tick() {
    if (!ready || !yt.getDuration) return;
    const d = yt.getDuration() || 0, t = yt.getCurrentTime() || 0;
    $('mp-t').textContent = fmt(t); $('mp-d').textContent = fmt(d);
    if (document.activeElement !== $('mp-seek')) { $('mp-seek').value = d ? String(Math.round(t / d * 1000)) : '0'; setFill($('mp-seek')); }
    const bar = document.querySelector('#mp-mini .mini-bar span'); if (bar) bar.style.width = (d ? t / d * 100 : 0) + '%';
  }

  function miniBar() {
    const bar = el('div', { class: 'mp-mini', id: 'mp-mini', hidden: true, role: 'region', 'aria-label': 'Now playing' }, [
      el('div', { class: 'mini-bar', 'aria-hidden': 'true' }, [el('span')]),
      el('button', { class: 'mini-play mp-btn', type: 'button', onclick: toggle, html: ICON.play, 'aria-label': 'Play' }),
      el('button', { class: 'mp-btn', type: 'button', onclick: () => go(1), html: ICON.next, 'aria-label': 'Next song' }),
      el('a', { class: 'mini-title', href: '#player' }),
    ]);
    document.body.append(bar);
    // Show the mini bar while music plays and the main player is off screen.
    const io = new IntersectionObserver(([e]) => { bar.hidden = e.isIntersecting || !playing; }, { threshold: .15 });
    io.observe(document.querySelector('.mp-deck'));
    miniBar.io = io;
  }

  window.OromiaPlayer = {
    async mount(host) {
      try { songs = (await O.loadJSON('data/songs.json')).songs; } catch (e) { host.replaceChildren(el('p', { class: 'empty', text: 'Songs could not load.' })); return; }
      host.replaceChildren(ui());
      order = songs.map((_, i) => i);
      const want = new URLSearchParams(location.search).get('play');
      const w = songs.findIndex(s => s.id === want); if (w >= 0) idx = w;
      miniBar();
      paint();
      try {
        await loadAPI();
        yt = new YT.Player('mp-yt', {
          videoId: cur().id, width: '100%', height: '100%',
          playerVars: { rel: 0, modestbranding: 1, playsinline: 1, origin: location.origin },
          host: 'https://www.youtube-nocookie.com',
          events: {
            onReady: () => { ready = true; yt.setVolume(O.store.get('oromia.vol', 90)); clearInterval(timer); timer = setInterval(tick, 500); if (want) yt.playVideo(); },
            onStateChange: e => {
              playing = e.data === YT.PlayerState.PLAYING;
              const mini = $('mp-mini'); if (mini && !playing && e.data !== YT.PlayerState.BUFFERING) { /* keep showing paused state */ }
              if (e.data === YT.PlayerState.ENDED) { if (repeat) { yt.seekTo(0); yt.playVideo(); } else go(1); }
              paint();
              const deckVisible = document.querySelector('.mp-deck').getBoundingClientRect();
              if (mini) mini.hidden = !(playing || e.data === YT.PlayerState.PAUSED) || (deckVisible.bottom > 0 && deckVisible.top < innerHeight);
            },
            onError: () => go(1)
          }
        });
      } catch (e) {
        showFallback(cur(), false);
        document.querySelectorAll('.mp-progress').forEach(n => { n.hidden = true; });
      }
    }
  };
})();
