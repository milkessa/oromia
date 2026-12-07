/* Music: Oromo artists with links to listen. Search links until the team confirms each artist's official channels. */
(function () {
  const O = window.Oromia;
  const { el } = O;
  const q = s => encodeURIComponent(s);

  function artist(a, i) {
    const links = a.links && a.links.length
      ? a.links.map(l => el('a', { class: 'btn btn-line', href: l.url, target: '_blank', rel: 'noopener', text: l.label }))
      : [
          el('a', { class: 'btn btn-line', href: 'https://www.youtube.com/results?search_query=' + q(a.name), target: '_blank', rel: 'noopener', text: 'YouTube' }),
          el('a', { class: 'btn btn-line', href: 'https://open.spotify.com/search/' + q(a.name), target: '_blank', rel: 'noopener', text: 'Spotify' })
        ];
    return el('article', { class: 'artist', style: '--i:' + i }, [
      el('div', { class: 'disc', 'aria-hidden': 'true' }, [el('span', { text: a.name.split(' ').map(w => w[0]).join('').slice(0, 2) })]),
      el('div', { class: 'artist-body' }, [
        el('h3', { text: a.name }),
        a.note ? el('p', { text: a.note }) : null,
        el('div', { class: 'row' }, links.concat(a.wiki ? [el('a', { class: 'note', href: 'https://en.wikipedia.org/wiki/' + q(a.wiki.replace(/ /g, '_')), target: '_blank', rel: 'noopener', text: 'About' })] : []))
      ])
    ]);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const data = await O.loadJSON('data/music.json');
    document.getElementById('page').replaceChildren(
      el('div', { class: 'wrap' }, [el('div', { class: 'page-head' }, [
        el('p', { class: 'kicker', text: 'Muuziqaa · Music' }),
        el('h1', { text: 'The sound of Oromia' }),
        el('p', { text: 'From the voices that carried the language through hard decades to the singers filling stadiums today. Press play and keep exploring: the music follows you down the page.' })
      ])]),
      el('section', { class: 'section deep', id: 'player' }, [el('div', { class: 'wrap' }, [
        el('p', { class: 'kicker', text: 'Dhaggeeffadhu · Listen now' }),
        el('h2', { class: 'section-title', text: 'Oromo music player' }),
        el('div', { id: 'music-player' }),
        el('p', { class: 'note', style: { marginTop: '14px' }, text: 'Songs play from YouTube, so the artists keep their views and their rights. Have a song we should add? Use the Tell us link below.' })
      ])]),
      el('section', { class: 'section' }, [el('div', { class: 'wrap' }, [
        el('div', { class: 'artists' }, data.artists.map(artist)),
        el('p', { class: 'note', style: { marginTop: '18px' } }, ['Links open a search until each artist’s official channel is confirmed. Know an official channel, or an artist we should add? ', el('a', { href: 'contribute.html?type=music', text: 'Tell us' }), '.'])
      ])]),
      el('section', { class: 'section deep' }, [el('div', { class: 'wrap reveal' }, [
        el('p', { class: 'kicker', text: 'Sirba · Songs and dance' }),
        el('h2', { class: 'section-title', text: 'Listen for these' }),
        el('div', { class: 'grid-cards' }, [
          el('div', { class: 'card' }, [el('h3', { text: 'Weddings and Irreecha' }), el('p', { text: 'Call-and-response singing, clapping and dance circles. Each Oromo region has its own steps and rhythms.' })]),
          el('div', { class: 'card' }, [el('h3', { text: 'Learn with songs' }), el('p', { text: 'Pick a song, find the lyrics, and listen for words from the phrasebook. It is one of the quickest ways children pick up Afaan Oromoo.' }), el('a', { class: 'note', href: 'words.html', text: 'Phrasebook' })])
        ])
      ])])
    );
    O.watchReveals();
    window.OromiaPlayer.mount(document.getElementById('music-player'));
  });
})();
