# Phase 6: Eessa haa deemnu? (community events)

Branch: `review-phase-6`. **Not merged, not deployed.** It waits for the owner's approval.

New page: `/eessa`, "Eessa haa deemnu? · Where shall we go?". People find community events, tell friends they're going, and send their own events for the team to check.

## What's on the page

| Part | What it does |
|---|---|
| What's on | Upcoming events, soonest first. Filters: when (any time, today, this weekend, next 7 or 30 days), kind (11 kinds, from coffee to diaspora meetups), town (the 9 cities, other towns, online) and "Free only". Past events hide by themselves; weekly and monthly events show their next date. |
| Each event | Date in the Gregorian and Ethiopian calendars; time in clock time **and Ethiopian time** ("18:00 · 12:00 Ethiopian time, evening"), plus the visitor's own time when they're outside Ethiopia; place, price or Free, languages spoken, who it's for, organiser. |
| I'm going | Marks the event and adds it to "My plans" at the top of the page and on My Oromiyaa. Kept on this device only. |
| Invite friends | The phone's share sheet on phones; on computers, WhatsApp, Telegram, Facebook and "Copy invitation", with a link that opens that event (`/eessa#e=<id>`). |
| Add to calendar | Google Calendar, or an .ics file for phones and Outlook (weekly and monthly events repeat). |
| Join the group chat | Shown when the organiser gives a Telegram, WhatsApp or Facebook group link, so people can meet before the day. |
| Report this listing | Opens the Contribute form with the event filled in. |
| Big days coming up | The next four holidays from the Holidays list, each with "Plan a meetup for it", which fills in the form. |
| Add your event | Name, kind, who it's for, date, how often, start and end, online or town and exact place, map link, free or price, description, languages, group link, organiser, optional public contact (shown only if ticked), and a phone or Telegram **for the team only**. A rules box must be ticked. |
| Meeting new people safely | Meet in public, tell someone, never pay a stranger in advance, trust your feeling; the emergency numbers from the shared list. |

## How events get published

1. The form sends to the same private Google Form as Contribute, with the type "Event (Eessa haa deemnu)". The details arrive as labelled lines (id, title, type, date…) and end with a `PRIVATE, do not publish` line holding the organiser's phone or Telegram.
2. The team checks the event, then adds it in the editor under **"Eessa haa deemnu? (community events)"**, which writes `data/meetups.json`.
3. Until then, the sender sees it under "My plans" as "Sent for review".

Nothing a visitor types goes live by itself. The list starts **empty**: no sample or invented events. The page says "No community events listed yet. Be the first…".

**Rules used for checking (my choice, easy to change):** open to the public, legal and peaceful, true details; **no political campaign events and no requests for money**, since the site never publishes payment details.

## Also changed

- Menu: "Eessa haa deemnu?" in More and in the Explore group, in all six languages.
- Holidays page: a link to the new page under the heading.
- My Oromiyaa: a "My plans" card.
- Editor (`admin/config.yml`): new collection for `data/meetups.json`.
- Sitemap: `/eessa`.
- Translations: 137 draft strings in each of om, am, ar, zh, fr (native review still needed). People's own event text is never machine-swapped (`.ugc`).
- Version: oromia-v77.

## Tests

| Test | Result |
|---|---|
| Click test with sample events (test only, `phase-6/eessa_t.py`): filters, weekly repeat, Ethiopian time, I'm going and reload, My Oromiyaa, WhatsApp link, Google Calendar time in UTC, .ics with repeat, group link, deep link, form checks, form sent with the private line, holiday prefill, empty state, no sideways scroll in en/om/ar, light and dark | 26 of 26 pass |
| Page sweep, 27 pages × 4 widths | no errors |
| Accessibility check | only the 2 known items on My Oromiyaa |
| Contrast, all pages, light and dark | 0 failures |
| Keyboard walk | found the description box and the last fields hiding behind the phone tab bar; fixed and rechecked at 360 and 1280 px |
| Earlier tests (lessons, offline, emergency numbers, home, search) | pass |
| Speed, slow 3G | 83 KB, 14 requests, first paint 2.3 s, no layout shift |

Found and fixed during testing: Arabic pages showed times backwards ("20:00–18:00"); Oromo pages showed holiday names twice; the phone tab bar covered form fields.

**Limits:** tested in Chrome's engine only. Dates on Afaan Oromoo pages use English month names, because phones don't have Oromo date formats and the site's Oromo month names already mean the Ethiopian months.

Screenshots: `phase-6/screenshots/` (phone light, dark, Afaan Oromoo, Arabic dark; sample events).
