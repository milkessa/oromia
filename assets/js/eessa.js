/* Eessa haa deemnu? ("Where shall we go?"): community events people add themselves.
 * Listings come from data/meetups.json, which the team fills after checking each event sent from the form here
 * (it goes to the same private Google Form as Contribute). Nothing a visitor types is published automatically.
 * Social parts work without accounts: "I'm going" and the events you sent are kept on this device only;
 * sharing, calendar files and group-chat links let people bring their friends. */
(function () {
  const O = window.Oromia;
  const { el, store, loadJSON, ethiopian } = O;
  const T = s => O.tf(s);
  const TYPES = [
    ['coffee', 'Coffee and conversation'], ['music', 'Music and dance'], ['sport', 'Sport and football'],
    ['outdoors', 'Hikes and outdoors'], ['culture', 'Culture and heritage'], ['faith', 'Faith and holidays'],
    ['learning', 'Learning and study'], ['volunteer', 'Volunteering'], ['business', 'Business and networking'],
    ['family', 'Family and children'], ['diaspora', 'Diaspora meetups']
  ];
  const WHEN = [['all', 'Any time'], ['today', 'Today'], ['weekend', 'This weekend'], ['week', 'Next 7 days'], ['month', 'Next 30 days']];
  const AUDIENCE = ['Everyone', 'Women only', 'Young people', 'Students', 'Families'];
  const LANGS = ['Afaan Oromoo', 'Amharic', 'English'];
  const typeLabel = id => (TYPES.find(t => t[0] === id) || [, 'Event'])[1];
  const safeUrl = u => /^https:\/\/[^\s"'<>]+$/i.test(u || '') ? u : '';
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const parse = s => { const d = new Date((s || '') + 'T00:00:00'); return isNaN(d) ? null : d; };

  let events = [], cities = [], cfg = {}, holidays = null;
  let when = 'all', kind = '', where = '', freeOnly = false;
  const going = () => store.get('oromia.going', {});
  // Instant mode: events go to their own Google Form, and the page reads that form's published "Public" tab.
  // Without those two settings, the page falls back to the reviewed flow through the Contribute form.
  const instant = () => !!(cfg.events_csv && O.googleForm(cfg.events_form_link));
  const sentEvents = () => store.get('oromia.myEvents', []);

  /* ---------------------------------------------------------- events people added (published sheet) */
  function csvRows(text) {
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  const GROUP_HOSTS = /^(t\.me|telegram\.me|chat\.whatsapp\.com|wa\.me|(www\.|m\.)?facebook\.com|fb\.me)$/i;
  const MAP_HOSTS = /^(maps\.app\.goo\.gl|goo\.gl|(www\.)?google\.[a-z.]+|maps\.google\.[a-z.]+|(www\.)?openstreetmap\.org|osm\.org)$/i;
  const hostOk = (u, re) => { try { const x = new URL(u); return x.protocol === 'https:' && re.test(x.hostname); } catch (e) { return false; } };
  const yes = v => /^(yes|true|1)$/i.test((v || '').trim());
  const cut = (v, n) => (v || '').trim().slice(0, n);
  function normDate(v) {
    v = (v || '').trim(); let m;
    if ((m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
    if ((m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return m[3] + '-' + pad(m[1]) + '-' + pad(m[2]);
    return '';
  }
  function normTime(v) {
    const m = (v || '').trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?$/); if (!m) return '';
    let h = +m[1]; if (m[3]) h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0);
    return h < 24 ? pad(h) + ':' + m[2] : '';
  }
  const eventId = e => 'c' + hash(e.title + '|' + e.date + '|' + (e.organiser || '').trim());
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  // Columns of the "Public" tab: Sent, Title, Kind, Date, Repeat, Start, End, Online, City, Venue, Map link, Free, Price,
  // About, Languages, Audience, Group chat link, Organiser, Public contact (the private contact is never in it).
  function fromRow(r) {
    const [sent, title, type, date, repeat, start, end, online, city, venue, map, free, price, about, languages, audience, group, organiser, contact] = r;
    const e = { title: cut(title, 100), type: TYPES.some(t => t[0] === (type || '').trim()) ? type.trim() : '', date: normDate(date),
      repeat: /^(weekly|monthly)$/.test((repeat || '').trim()) ? repeat.trim() : 'once', start: normTime(start), end: normTime(end),
      online: yes(online), city: cut(city, 60), venue: cut(venue, 140), free: yes(free), price: cut(price, 60), about: cut(about, 1200),
      languages: cut(languages, 80), audience: AUDIENCE.includes((audience || '').trim()) ? audience.trim() : 'Everyone',
      map: hostOk(map, MAP_HOSTS) ? map.trim() : '', group: hostOk(group, GROUP_HOSTS) ? group.trim() : '',
      organiser: cut(organiser, 80), contact: cut(contact, 80), community: true };
    if (!e.title || !e.date || (!e.online && !e.venue)) return null;
    e.id = eventId(e);
    return e;
  }
  async function loadCommunity() {
    if (!instant()) return [];
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
      const res = await fetch(cfg.events_csv, { cache: 'no-store', signal: ctl.signal }); clearTimeout(t);
      if (!res.ok) return [];
      return csvRows(await res.text()).slice(1).filter(r => r.length > 3).map(fromRow).filter(Boolean);
    } catch (e) { return []; }
  }
  // Your own events show on your phone at once; others see them when Google refreshes the published sheet (about 5 minutes).
  function withMine(list) {
    const have = new Set(list.map(e => e.title + '|' + e.date));
    return list.concat(sentEvents().filter(s => s.event && !have.has(s.event.title + '|' + s.event.date)).map(s => ({ ...s.event, justAdded: true })));
  }

  /* ---------------------------------------------------------- dates and times */
  // The next date an event happens on, today or later: once, every week, or every month on the same day.
  function nextDate(e) {
    const start = parse(e.date); if (!start) return null;
    const t0 = today(), until = parse(e.until);
    let d = new Date(start);
    if (d < t0 && e.repeat === 'weekly') { d = new Date(t0); d.setDate(d.getDate() + ((start.getDay() - d.getDay() + 7) % 7)); }
    if (d < t0 && e.repeat === 'monthly') {
      d = new Date(t0.getFullYear(), t0.getMonth(), start.getDate());
      if (d < t0) d = new Date(t0.getFullYear(), t0.getMonth() + 1, start.getDate());
    }
    if (d < t0 || (until && d > until)) return null;
    return d;
  }
  // Ethiopian time counts hours from 6 in the morning: 07:00 is 1, 18:00 is 12.
  function ethTime(hm) {
    const [h, m] = (hm || '').split(':').map(Number); if (isNaN(h)) return '';
    const eh = (h + 6) % 12 || 12;
    const part = h >= 6 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'afternoon' : h >= 18 ? 'evening' : 'night';
    return O.tf('{t} Ethiopian time, ' + part, { t: eh + ':' + pad(m || 0) });
  }
  // Events are in Ethiopian local time (UTC+3, no daylight saving). For visitors elsewhere, also show their own time.
  function yourTime(d, hm) {
    if (new Date().getTimezoneOffset() === -180 || !hm) return '';
    const [h, m] = hm.split(':').map(Number);
    const u = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), h - 3, m || 0));
    return O.tf('Your time: {t}', { t: u.toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' }) });
  }
  function etDate(d) {
    const [y, m, day] = ethiopian.fromGregorian(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return day + ' ' + ethiopian.monthName(m) + ' ' + y;
  }
  // A browser without Afaan Oromoo dates would show US-style English, so it gets the site's day-month English format instead (as on /events).
  const hasOm = (() => { try { return Intl.DateTimeFormat.supportedLocalesOf('om').length > 0; } catch (e) { return false; } })();
  const loc = () => O.lang === 'om' ? (hasOm ? 'om-ET' : 'en-GB') : (O.lang === 'en' ? 'en-GB' : O.lang);
  const dayName = d => d.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' });

  /* ---------------------------------------------------------- calendar and sharing */
  const stamp = (d, hm, addH) => {
    const [h, m] = (hm || '09:00').split(':').map(Number);
    const u = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), h - 3 + (addH || 0), m || 0));
    return u.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  };
  const place = e => e.online ? 'Online' : [e.venue, cityName(e.city)].filter(Boolean).join(', ');
  const link = e => 'https://oromiyaa.et/eessa#e=' + encodeURIComponent(e.id);
  function calTimes(e, d) { return [stamp(d, e.start), e.end ? stamp(d, e.end) : stamp(d, e.start, 2)]; }
  function googleCal(e, d) {
    const [a, b] = calTimes(e, d);
    const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: a + '/' + b, details: (e.about || '') + '\n\n' + link(e), location: place(e) });
    return 'https://calendar.google.com/calendar/render?' + q.toString();
  }
  function icsFile(e, d) {
    const [a, b] = calTimes(e, d);
    const esc = s => String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
    const rule = e.repeat === 'weekly' ? 'RRULE:FREQ=WEEKLY' : e.repeat === 'monthly' ? 'RRULE:FREQ=MONTHLY' : '';
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//oromiyaa.et//Eessa haa deemnu//EN', 'BEGIN:VEVENT',
      'UID:' + e.id + '@oromiyaa.et', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z'),
      'DTSTART:' + a, 'DTEND:' + b, rule, 'SUMMARY:' + esc(e.title), 'LOCATION:' + esc(place(e)),
      'DESCRIPTION:' + esc((e.about || '') + '\n' + link(e)), 'URL:' + link(e), 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean);
    return URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  }
  const inviteText = (e, d) => O.tf('Eessa haa deemnu? {title}, {when} · {where}. Come with me!', { title: e.title, when: dayName(d) + (e.start ? ' ' + e.start : ''), where: place(e) });

  function sharePanel(e, d) {
    const text = inviteText(e, d), url = link(e);
    const status = el('span', { class: 'note', role: 'status' });
    return el('div', { class: 'eessa-share', hidden: true }, [
      el('a', { class: 'pill', href: 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), target: '_blank', rel: 'noopener', text: 'WhatsApp' }),
      el('a', { class: 'pill', href: 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text), target: '_blank', rel: 'noopener', text: 'Telegram' }),
      el('a', { class: 'pill', href: 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url), target: '_blank', rel: 'noopener', text: 'Facebook' }),
      el('button', { class: 'pill', type: 'button', onclick: () => {
        (navigator.clipboard ? navigator.clipboard.writeText(text + ' ' + url) : Promise.reject()).then(() => { status.textContent = T('Copied. Paste it to your friends.'); }, () => { status.textContent = url; });
      } }, [T('Copy invitation')]),
      status
    ]);
  }

  /* ---------------------------------------------------------- one event */
  const cityName = id => { const c = cities.find(x => x.id === id); return c ? c.name : (id || ''); };
  function toggleGoing(e, d) {
    const g = going();
    if (g[e.id]) delete g[e.id]; else g[e.id] = { title: e.title, date: iso(d), start: e.start || '', where: place(e) };
    store.set('oromia.going', g);
    draw();
  }

  function card(e) {
    const d = e._next, isGoing = !!going()[e.id];
    const share = sharePanel(e, d);
    const meta = [
      el('li', {}, [el('strong', { text: dayName(d) }), el('span', { class: 'eessa-et', text: etDate(d) })]),
      e.start ? el('li', {}, [el('strong', { dir: 'ltr', class: 'eessa-time', text: e.start + (e.end ? '–' + e.end : '') }), el('span', { class: 'eessa-et', dir: 'auto', text: [ethTime(e.start), yourTime(d, e.start)].filter(Boolean).join(' · ') })]) : null,
      el('li', {}, [el('strong', { class: 'ugc', dir: 'auto', text: e.online ? T('Online') : (e.venue || '') }), e.online ? null : el('span', { text: cityName(e.city) })]),
      el('li', {}, [el('strong', { class: e.free ? 'eessa-free' : 'ugc', text: e.free ? T('Free') : (e.price || T('Price to be confirmed')) })])
    ];
    const tags = [typeLabel(e.type), e.repeat === 'weekly' ? 'Every week' : e.repeat === 'monthly' ? 'Every month' : '', e.audience && e.audience !== 'Everyone' ? e.audience : '', e.languages || '']
      .filter(Boolean);
    const cal = el('details', { class: 'eessa-cal' }, [
      el('summary', { class: 'btn btn-line' }, [T('Add to calendar')]),
      el('div', { class: 'eessa-cal-menu' }, [
        el('a', { class: 'pill', href: googleCal(e, d), target: '_blank', rel: 'noopener', text: 'Google Calendar' }),
        el('a', { class: 'pill', href: '#', download: (e.id || 'event') + '.ics', text: T('Phone or Outlook (.ics)'),
          onclick: ev => { ev.currentTarget.href = icsFile(e, d); } })
      ])
    ]);
    const shareBtn = el('button', { class: 'btn btn-line', type: 'button', 'aria-expanded': 'false', onclick: ev => {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: e.title, text: inviteText(e, d), url: link(e) }).catch(() => {}); return; }
      share.hidden = !share.hidden; ev.currentTarget.setAttribute('aria-expanded', String(!share.hidden));
    } }, [T('Invite friends')]);
    return el('article', { class: 'eessa-card' + (isGoing ? ' is-going' : ''), id: 'e-' + e.id, 'aria-labelledby': 'e-' + e.id + '-h' }, [
      el('div', { class: 'eessa-date', 'aria-hidden': 'true' }, [
        el('span', { text: d.toLocaleDateString(loc(), { month: 'short' }) }), el('b', { text: String(d.getDate()) }), el('span', { text: d.toLocaleDateString(loc(), { weekday: 'short' }) })
      ]),
      el('div', { class: 'eessa-body' }, [
        el('p', { class: 'eessa-tags' }, tags.map(t => el('span', { text: T(t) }))),
        el('h3', { id: 'e-' + e.id + '-h', class: 'ugc', dir: 'auto', text: e.title }),
        e.community ? el('p', { class: 'eessa-unchecked', text: e.justAdded ? T('Just added by you. Others will see it within a few minutes.') : T('Added by the community. Not checked by the team.') }) : null,
        el('ul', { class: 'eessa-meta', role: 'list' }, meta.filter(Boolean)),
        e.about ? el('p', { class: 'eessa-about ugc', dir: 'auto', text: e.about }) : null,
        e.organiser ? el('p', { class: 'note' }, [T('Organised by') + ' ', el('span', { class: 'ugc', dir: 'auto', text: e.organiser }),
          e.contact ? ' · ' : null, e.contact ? el('span', { class: 'ugc', dir: 'ltr', text: e.contact }) : null]) : null,
        el('div', { class: 'eessa-actions' }, [
          el('button', { class: 'btn ' + (isGoing ? 'btn-red' : 'btn-line'), type: 'button', 'aria-pressed': String(isGoing), onclick: () => toggleGoing(e, d) },
            [isGoing ? T('I’m going ✓') : T('I’m going')]),
          shareBtn, cal,
          safeUrl(e.group) ? el('a', { class: 'btn btn-line', href: e.group, target: '_blank', rel: 'noopener nofollow', text: T('Join the group chat') }) : null,
          safeUrl(e.map) ? el('a', { class: 'btn btn-line', href: e.map, target: '_blank', rel: 'noopener nofollow', text: T('Map') }) : null
        ]),
        share,
        el('a', { class: 'eessa-report', href: O.tellHref({ type: 'error', item: 'Event: ' + e.title + ' (' + e.id + ')' }), text: T('Report this listing') })
      ])
    ]);
  }

  /* ---------------------------------------------------------- the list */
  function inWhen(d) {
    const t0 = today(), diff = Math.round((d - t0) / 864e5);
    if (when === 'today') return diff === 0;
    if (when === 'week') return diff < 7;
    if (when === 'month') return diff < 30;
    if (when === 'weekend') { const dow = t0.getDay(), toSat = dow === 0 ? -1 : 6 - dow; return diff >= Math.max(0, toSat) && diff <= toSat + 1; }
    return true;
  }
  const upcoming = () => events.map(e => ({ ...e, _next: nextDate(e) })).filter(e => e._next).sort((a, b) => a._next - b._next || (a.start || '').localeCompare(b.start || ''));

  function drawFilters() {
    document.getElementById('f-when').replaceChildren(...WHEN.map(([id, label]) => el('button', { type: 'button', class: 'pill', 'aria-pressed': String(when === id), onclick: () => { when = id; drawFilters(); drawList(); } }, [T(label)])));
    const ft = document.getElementById('f-type'), fc = document.getElementById('f-city');
    ft.replaceChildren(el('option', { value: '', text: T('All kinds') }), ...TYPES.map(([id, l]) => el('option', { value: id, selected: id === kind ? true : null, text: T(l) })));
    fc.replaceChildren(el('option', { value: '', text: T('Everywhere') }), ...cities.map(c => el('option', { value: c.id, selected: c.id === where ? true : null, text: c.name })),
      el('option', { value: 'other', selected: where === 'other' ? true : null, text: T('Other towns') }), el('option', { value: 'online', selected: where === 'online' ? true : null, text: T('Online') }));
  }

  function drawList() {
    const all = upcoming();
    const list = all.filter(e => inWhen(e._next) && (!kind || e.type === kind) && (!freeOnly || e.free) &&
      (!where || (where === 'online' ? e.online : where === 'other' ? !e.online && !cities.some(c => c.id === e.city) : e.city === where)));
    const box = document.getElementById('list'), count = document.getElementById('f-count');
    count.textContent = all.length ? O.tf(list.length === 1 ? '{n} event' : '{n} events', { n: list.length }) : '';
    if (list.length) { box.replaceChildren(...list.map(card)); return; }
    box.replaceChildren(el('div', { class: 'empty eessa-empty' }, all.length
      ? [el('p', { text: T('Nothing matches these filters yet.') }), el('button', { class: 'btn btn-line', type: 'button', onclick: () => { when = 'all'; kind = ''; where = ''; freeOnly = false; document.getElementById('f-free').checked = false; drawFilters(); drawList(); } }, [T('Show everything')])]
      : [el('p', { class: 'eessa-empty-h', text: T('No community events listed yet.') }),
        el('p', { text: T('Be the first: a coffee meetup, a football match, a hike, a study group. Add it and invite your friends.') }),
        el('a', { class: 'btn btn-red', href: '#add', text: T('Add your event') })]));
  }

  function drawMine() {
    const g = going(), t0 = today();
    const plans = Object.entries(g).filter(([, v]) => parse(v.date) >= t0).sort((a, b) => a[1].date.localeCompare(b[1].date));
    const sent = sentEvents().filter(s => !parse(s.date) || parse(s.date) >= t0);
    const live = new Set(events.map(e => e.id));
    const sec = document.getElementById('mine'), lnk = document.getElementById('mine-link');
    sec.hidden = lnk.hidden = !(plans.length || sent.length);
    lnk.textContent = T('My plans') + ' (' + (plans.length + sent.length) + ')';
    document.getElementById('mine-list').replaceChildren(
      ...plans.map(([id, v]) => el('a', { class: 'eessa-plan', href: '#e=' + encodeURIComponent(id) }, [
        el('span', { class: 'eessa-plan-tag', text: T('Going') }), el('strong', { class: 'ugc', dir: 'auto', text: v.title }),
        el('span', { dir: 'auto', text: dayName(parse(v.date)) + (v.start ? ' · ' + v.start : '') + (live.has(id) ? '' : ' · ' + T('no longer listed')) })])),
      ...sent.map(s => el(s.event ? 'a' : 'div', { class: 'eessa-plan is-sent', href: s.event ? '#e=' + encodeURIComponent(s.event.id) : null }, [
        el('span', { class: 'eessa-plan-tag', text: s.event ? T('Added by you') : T('Sent for review') }), el('strong', { class: 'ugc', dir: 'auto', text: s.title }),
        el('span', { text: (parse(s.date) ? dayName(parse(s.date)) : '') + (s.event ? '' : ' · ' + T('The team checks it before it goes up.')) })])));
  }

  /* ---------------------------------------------------------- big days (from the holidays list) */
  function newYearDay(y) { return ((y + 1) % 4 === 0 && ((y + 1) % 100 !== 0 || (y + 1) % 400 === 0)) ? 12 : 11; }
  function bigDays(data) {
    const t0 = today(), out = [];
    [t0.getFullYear(), t0.getFullYear() + 1].forEach(y => data.fixed.forEach(e => {
      let d;
      if (e.id === 'timket') { const [gy, gm, gd] = ethiopian.toGregorian(y - 8, 5, 11); d = new Date(gy, gm - 1, gd); }
      else d = new Date(y, e.month - 1, e.id === 'newyear' ? newYearDay(y) : e.id === 'meskel' ? newYearDay(y) + 16 : e.day);
      if (d >= t0) out.push({ ...e, d });
    }));
    (data.dated || []).filter(e => e.date).forEach(e => { const d = parse(e.date); if (d && d >= t0) out.push({ ...e, d }); });
    return out.sort((a, b) => a.d - b.d).slice(0, 4);
  }
  function drawDays() {
    if (!holidays) return;
    document.getElementById('days').replaceChildren(...bigDays(holidays).map(h => el('li', { class: 'eessa-day' }, [
      el('strong', { text: h.name }), h.om && O.lang !== 'om' ? el('span', { lang: 'om', text: h.om }) : null,
      el('span', { class: 'note', text: dayName(h.d) + ' · ' + etDate(h.d) }),
      el('a', { class: 'linkish', href: '#add', 'data-date': iso(h.d), onclick: ev => { prefill = { date: ev.currentTarget.dataset.date, type: h.type === 'Holiday' ? 'faith' : 'culture', title: h.name }; drawForm(); } }, [T('Plan a meetup for it')])
    ])));
  }

  /* ---------------------------------------------------------- add your event */
  let prefill = null;
  function drawForm() {
    const p = prefill || {};
    // A field with a hint also tells screen readers about it (aria-describedby).
    const f = (id, label, input, hint) => (hint && input.setAttribute('aria-describedby', id + '-hint'), el('div', { class: 'eessa-field' }, [el('label', { for: id, class: 'age-label', text: T(label) }), input, hint ? el('small', { class: 'note', id: id + '-hint', text: T(hint) }) : null]));
    const inp = (id, attrs) => el('input', Object.assign({ id, class: 'select' }, attrs));
    const title = inp('a-title', { maxlength: '100', required: true, value: p.title ? p.title + ' meetup' : '', placeholder: T('e.g. Saturday coffee and Afaan Oromoo practice') });
    const type = el('select', { id: 'a-type', class: 'select', required: true }, [el('option', { value: '', text: T('Choose…') }), ...TYPES.map(([id, l]) => el('option', { value: id, selected: p.type === id ? true : null, text: T(l) }))]);
    const date = inp('a-date', { type: 'date', required: true, min: iso(today()), value: p.date || '' });
    const repeat = el('select', { id: 'a-repeat', class: 'select' }, [['once', 'Just once'], ['weekly', 'Every week'], ['monthly', 'Every month']].map(([v, l]) => el('option', { value: v, text: T(l) })));
    const start = inp('a-start', { type: 'time', required: true, 'aria-describedby': 'a-start-hint' });
    const end = inp('a-end', { type: 'time' });
    const online = el('input', { type: 'checkbox', id: 'a-online' });
    const city = el('select', { id: 'a-city', class: 'select' }, [el('option', { value: '', text: T('Choose…') }), ...cities.map(c => el('option', { value: c.id, text: c.name })), el('option', { value: 'other', text: T('Another town') })]);
    const town = inp('a-town', { placeholder: T('Town name') }); town.hidden = true;
    const venue = inp('a-venue', { maxlength: '140', placeholder: T('e.g. the café, the stadium gate, the church square') });
    const map = inp('a-map', { type: 'url', inputmode: 'url', placeholder: 'https://maps…' });
    const free = el('input', { type: 'checkbox', id: 'a-free', checked: true });
    const price = inp('a-price', { placeholder: T('e.g. 200 birr at the door') }); price.hidden = true;
    const about = el('textarea', { id: 'a-about', class: 'select', rows: '5', maxlength: '1200', required: true, placeholder: T('What will happen, who it’s for, what to bring.') });
    const langs = el('div', { class: 'pill-group', role: 'group', 'aria-label': T('Languages spoken') }, LANGS.map(l => el('button', { type: 'button', class: 'pill', 'aria-pressed': 'false', onclick: ev => { const b = ev.currentTarget; b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); } }, [T(l)])));
    const audience = el('select', { id: 'a-aud', class: 'select' }, AUDIENCE.map(a => el('option', { value: a, text: T(a) })));
    const group = inp('a-group', { type: 'url', inputmode: 'url', placeholder: 'https://t.me/… · https://chat.whatsapp.com/…' });
    const org = inp('a-org', { required: true, autocomplete: 'name', maxlength: '80' });
    const pub = inp('a-pub', { maxlength: '80', placeholder: T('Optional: a phone, Telegram or page people can use') });
    const showPub = el('input', { type: 'checkbox', id: 'a-showpub' });
    const priv = inp('a-priv', { required: true, maxlength: '80', autocomplete: 'tel', 'aria-describedby': 'a-priv-hint' });
    const agree = el('input', { type: 'checkbox', id: 'a-agree', required: true });
    const msg = el('p', { class: 'eessa-msg', role: 'status', 'aria-live': 'polite' });

    const placeBox = el('div', { class: 'two' }, [f('a-city', 'Town or city', city), el('div', { class: 'eessa-field' }, [el('label', { for: 'a-town', class: 'age-label', text: T('Town name'), hidden: true }), town])]);
    const venueBox = f('a-venue', 'Where exactly', venue, 'A place people can find. Use a public place.');
    online.addEventListener('change', () => { placeBox.hidden = venueBox.hidden = online.checked; });
    city.addEventListener('change', () => { town.hidden = town.previousSibling.hidden = city.value !== 'other'; });
    free.addEventListener('change', () => { price.hidden = free.checked; });

    const collect = () => ({
      title: title.value.trim(), type: type.value, date: date.value, repeat: repeat.value, start: start.value, end: end.value,
      online: online.checked, city: online.checked ? '' : (city.value === 'other' ? town.value.trim() : city.value), venue: online.checked ? '' : venue.value.trim(),
      map: map.value.trim(), free: free.checked, price: free.checked ? '' : price.value.trim(), about: about.value.trim(),
      languages: [...langs.querySelectorAll('[aria-pressed="true"]')].map(b => LANGS[[...langs.children].indexOf(b)]).join(', '),
      audience: audience.value, group: group.value.trim(), organiser: org.value.trim(), contact: showPub.checked ? pub.value.trim() : '',
      private_contact: priv.value.trim()
    });
    const problem = o => {
      if (!o.title) return [title, 'Give your event a name.'];
      if (!o.type) return [type, 'Choose what kind of event it is.'];
      if (!o.date) return [date, 'Choose the date.'];
      if (parse(o.date) < today()) return [date, 'The date has already passed.'];
      if (!o.start) return [start, 'Add the start time.'];
      if (!o.online && !o.city) return [city, 'Choose the town or city, or tick “Online”.'];
      if (!o.online && !o.venue) return [venue, 'Say where exactly people should go.'];
      if (!o.free && !o.price) return [price, 'Add the price, or tick “Free”.'];
      if (o.about.length < 30) return [about, 'Tell people a little more about it (at least a sentence or two).'];
      if (o.map && !hostOk(o.map, MAP_HOSTS)) return [map, 'Use a Google Maps or OpenStreetMap link that starts with https://'];
      if (o.group && !hostOk(o.group, GROUP_HOSTS)) return [group, 'Use a Telegram, WhatsApp or Facebook group link that starts with https://'];
      if (!o.organiser) return [org, 'Add the organiser’s name.'];
      if (!o.private_contact) return [priv, 'Add a phone number or Telegram name so the team can check with you.'];
      if (!agree.checked) return [agree, 'Please confirm the event follows the rules.'];
      return null;
    };
    const slug = o => (o.title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'event') + '-' + o.date;
    const details = o => [
      'NEW COMMUNITY EVENT for /eessa (check it, then add it to data/meetups.json)',
      'id: ' + slug(o), 'title: ' + o.title, 'type: ' + o.type, 'date: ' + o.date, 'repeat: ' + o.repeat, 'start: ' + o.start, 'end: ' + (o.end || '-'),
      'online: ' + (o.online ? 'yes' : 'no'), 'city: ' + (o.city || '-'), 'venue: ' + (o.venue || '-'), 'map: ' + (o.map || '-'),
      'free: ' + (o.free ? 'yes' : 'no'), 'price: ' + (o.price || '-'), 'languages: ' + (o.languages || '-'), 'audience: ' + o.audience,
      'group: ' + (o.group || '-'), 'organiser: ' + o.organiser, 'contact (public): ' + (o.contact || '-'),
      'about: ' + o.about, '', 'PRIVATE, do not publish: ' + o.private_contact
    ].join('\n');

    const form = el('form', { class: 'contrib eessa-form', novalidate: true }, [
      f('a-title', 'Name of the event', title),
      el('div', { class: 'two' }, [f('a-type', 'Kind of event', type), f('a-aud', 'Who it’s for', audience)]),
      el('div', { class: 'two' }, [f('a-date', 'Date', date), f('a-repeat', 'How often', repeat)]),
      el('div', { class: 'two' }, [f('a-start', 'Starts', start, 'Clock time as on a phone, e.g. 18:00 (12 in Ethiopian time).'), f('a-end', 'Ends (optional)', end)]),
      el('label', { class: 'check-line', for: 'a-online' }, [online, el('span', { text: T('It’s online') })]),
      placeBox, venueBox,
      f('a-map', 'Map link (optional)', map),
      el('div', { class: 'two' }, [el('label', { class: 'check-line', for: 'a-free' }, [free, el('span', { text: T('Free') })]), el('div', {}, [el('label', { class: 'sr-only', for: 'a-price', text: T('Price') }), price])]),
      f('a-about', 'About it', about),
      el('div', { class: 'eessa-field' }, [el('span', { class: 'age-label', text: T('Languages spoken') }), langs]),
      f('a-group', 'Group chat link (optional)', group, 'A Telegram, WhatsApp or Facebook group where people can ask and meet each other before the day.'),
      el('div', { class: 'two' }, [f('a-org', 'Organiser', org), f('a-pub', 'Public contact (optional)', pub)]),
      el('label', { class: 'check-line', for: 'a-showpub' }, [showPub, el('span', { text: T('Show this contact on the page') })]),
      f('a-priv', 'Your phone or Telegram, for the team only', priv, 'Never shown on the site. The team may call to check the details.'),
      el('label', { class: 'check-line eessa-agree', for: 'a-agree' }, [agree, el('span', { text: T('It’s open to the public, legal and peaceful, and the details are true. It isn’t a political campaign or a request for money.') })]),
      el('div', { class: 'row' }, [el('button', { class: 'btn btn-red', type: 'submit', text: instant() ? T('Add it to the page') : T('Send for review') })]),
      msg
    ]);
    // Tall boxes: the browser scrolls only far enough for the first line, which leaves them behind the phone tab bar.
    form.addEventListener('focusin', ev => requestAnimationFrame(() => {
      const t = ev.target, bar = document.querySelector('.tabbar'), r = t.getBoundingClientRect();
      const limit = bar && getComputedStyle(bar).display !== 'none' ? Math.min(innerHeight, bar.getBoundingClientRect().top) : innerHeight;
      if (r.bottom > limit - 8) window.scrollBy({ top: r.bottom - limit + 24, behavior: 'auto' });
    }));
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      const o = collect(), bad = problem(o);
      form.querySelectorAll('[aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
      if (bad) { msg.textContent = T(bad[1]); bad[0].setAttribute('aria-invalid', 'true'); if (!bad[0].hidden) bad[0].focus(); return; }
      const now = instant();
      const google = now ? O.googleForm(cfg.events_form_link) : O.googleForm(cfg.google_prefilled_link);
      const mine = now ? { ...o, private_contact: undefined, community: true, id: eventId(o) } : null;
      const remember = () => {
        store.set('oromia.myEvents', sentEvents().concat([{ title: o.title, date: o.date, sent: iso(new Date()), event: mine || undefined }]).slice(-20));
        if (mine) { events = withMine(events); drawList(); }
        drawMine();
      };
      if (!google) {
        (navigator.clipboard ? navigator.clipboard.writeText(details(o)) : Promise.reject()).then(() => { msg.textContent = T('Sending isn’t set up yet. The details are copied: paste them to the team.'); }, () => { msg.textContent = T('Sending isn’t set up yet.'); });
        return;
      }
      // Order matches the Contribute form: Type, Subject, Details, Name, Credit me, Reward, Phone for reward, Page, Language.
      // Instant: the order of the questions in scripts/eessa-form.gs. Reviewed: the Contribute form's order.
      const values = now
        ? [o.title, o.type, o.date, o.repeat, o.start, o.end, o.online ? 'yes' : 'no', o.city, o.venue, o.map, o.free ? 'yes' : 'no', o.price, o.about, o.languages, o.audience, o.group, o.organiser, o.contact, o.private_contact]
        : ['Event (Eessa haa deemnu)', o.title + ' · ' + o.date, details(o), o.organiser, 'no', 'no', '', 'eessa', O.lang];
      google(values).then(ok => {
        if (!ok) { msg.textContent = T('It didn’t send. Check your connection and try again.'); return; }
        remember(); prefill = null;
        form.replaceChildren(el('div', { class: 'eessa-sent' }, [
          el('p', { class: 'eessa-empty-h', text: now ? T('Galatoomi! Your event is on the page.') : T('Galatoomi! Your event was sent.') }),
          el('p', { text: now ? T('You can see it now. Others will see it within a few minutes. Share it with “Invite friends”.') : T('The team checks every event before it goes up, usually within a few days. It will appear under “My plans” on this phone until then.') }),
          now ? el('a', { class: 'btn btn-red', href: '#e=' + encodeURIComponent(mine.id), text: T('See your event') }) : null,
          el('button', { class: 'btn btn-line', type: 'button', onclick: drawForm }, [T('Add another event')])
        ]));
        form.querySelector('.eessa-sent').setAttribute('tabindex', '-1'); form.querySelector('.eessa-sent').focus();
      });
    });
    document.getElementById('add-form').replaceChildren(form);
  }

  /* ---------------------------------------------------------- start */
  function draw() { drawFilters(); drawList(); drawMine(); drawDays(); }
  function openFromHash() {
    const m = location.hash.match(/^#e=(.+)$/); if (!m) return;
    const id = decodeURIComponent(m[1]);
    if (!events.some(e => e.id === id)) return;
    when = 'all'; kind = ''; where = ''; freeOnly = false; draw();
    const n = document.getElementById('e-' + id); if (!n) return;
    n.classList.add('is-target'); n.scrollIntoView({ block: 'start', behavior: O.reduceMotion ? 'auto' : 'smooth' });
  }
  document.addEventListener('DOMContentLoaded', async () => {
    document.getElementById('f-type').addEventListener('change', ev => { kind = ev.target.value; drawList(); });
    document.getElementById('f-city').addEventListener('change', ev => { where = ev.target.value; drawList(); });
    document.getElementById('f-free').addEventListener('change', ev => { freeOnly = ev.target.checked; drawList(); });
    const [m, c, h, k] = await Promise.all([loadJSON('data/meetups.json'), loadJSON('data/cities.json'), loadJSON('data/events.json'), loadJSON('data/contribute.json')].map(p => p.catch(() => null)));
    events = (m && m.events || []).filter(e => e && e.id && e.title); cities = c && c.cities || []; holidays = h; cfg = k || {};
    document.getElementById('add-lede').textContent = instant()
      ? T('It goes on the page as soon as you send it, for everyone to see. It’s free.')
      : T('Tell us about it and the team will check it before it goes up, usually within a few days. It’s free.');
    draw(); drawForm();
    const extra = await loadCommunity();
    events = withMine(events.concat(extra));
    if (extra.length || instant()) { drawList(); drawMine(); openFromHash(); }
    if (!m) document.getElementById('list').replaceChildren(el('p', { class: 'note', text: T('The events could not load. Check your connection.') }));
    openFromHash();
  });
  window.addEventListener('hashchange', openFromHash);
  O.onLang(() => { draw(); drawForm(); });
})();
