# oromiyaa.et — Little Oromia

All of Oromia in one place: places to visit, the four seasons, Gadaa and culture, Afaan Oromoo, a map of every zone, and a directory of important addresses in Finfinnee and across the region.

The site is plain HTML, CSS and JavaScript. There is no build step: GitHub Pages serves the files as they are, so anyone on the team can edit content straight on GitHub.

## Pages

| Page | File | What it does |
| --- | --- | --- |
| Home | `index.html` | Greeting and sky by time of day, odaa tree menu, Finfinnee and the main cities, seasons, landscapes, numbers, Gadaa wheel, word cards, next holiday |
| Cities | `cities.html` | Finfinnee featured, then every main city with live weather |
| City | `city.html?c=<id>` | Weather and 5-day forecast, highlights, neighbourhoods, nearby places, addresses, safety |
| Map | `map.html` | Real OpenStreetMap map with Oromia's zone outlines and pins for cities, places and zone capitals; plus the zone list by travel advisory |
| Plan a trip | `plan.html` | Day-by-day plan from your days and interests; skips advisory zones; share or print; saved list |
| Directory | `directory.html` | Search offices, hotels, hospitals, transport and banks by city and category |
| Events | `events.html` | Holidays and festivals with Ethiopian dates and a countdown |
| Words | `words.html` | Afaan Oromoo phrasebook with English and Amharic, and a quiz |
| Tools | `tools.html` | Ethiopian date and time, date converter, birr converter, emergency numbers |
| Search | `search.html` | One search across everything |
| Place | `place.html?p=<id>` | One template for every place |
| Irreecha | `irreecha.html` | Dates, how the morning unfolds, meaning, etiquette, getting there, safety, a private gratitude list |
| Qubee | `qubee.html` | Tap-a-letter alphabet guide and two word games |
| Culture | `culture.html` | Gadaa life stage by age, food, kitchen and dress, a proverb, the Oromo Cultural Center |
| Getting around | `travel.html` | (now with app download links on every way to travel, and a six-step “journey, app by app”) |
| Getting around (details) | `travel.html` | "How do I get to…?" for every city; ride apps, minibuses, light rail, coaches, train, flights |
| Get ready | `ready.html` | Checklists for visitors and diaspora, saved on the device (`ready.html?mode=diaspora` opens the diaspora list) |
| Coming home | `coming-home.html` | Diaspora guide: find your home zone (status, weather, places), countdown to landing in the Ethiopian calendar, Yellow Card, money, investing, a 7-day language plan for children, Irreecha |
| Apps | `apps.html` | An “I want to…” picker (ride, pay, send money home, food, coach, flight, train, data, maps, translate), a phone home screen that lights up as you tick apps, the emergency numbers as a contact file, and every app to download (mobile money, banks, rides, delivery, travel, phone, messaging, maps, shopping, government) with Google Play and App Store links, a starter pack with progress, search and filters |
| Tours and vlogs | `tours.html` | Tour operator finder (where, how long, budget, sort), trips with prices, compare up to three operators; a film explorer with a map of where each video was made, a player and a places-explored tracker |
| Music | `music.html` | A full music player (play/pause, next, shuffle, repeat, seek, volume, track list, a mini bar that follows you down the page) playing songs from YouTube's official player; plus artists (`data/songs.json`, `data/music.json`) |
| Contribute | `contribute.html` | Most-wanted board worked out from the data, a completeness score, three missions (translator, voice, local guide), an in-browser voice recorder, a suggestion form pre-filled from the page it was opened on, badges, guidelines and a thank-you wall |
| Review translations | `review.html` | Native speakers mark each draft line correct or suggest a fix, then send the whole review |
| About | `about.html` | How we keep it accurate, privacy, credits and licences |
| Not found | `404.html` | Shown by GitHub Pages for any wrong address |

Prayer times on the Tools and city pages are calculated on the device (Muslim World League method), so they work offline.

Live data comes from free services that need no account: weather from [Open-Meteo](https://open-meteo.com/) and indicative exchange rates from [ExchangeRate-API](https://www.exchangerate-api.com/).

## Editing content (no coding needed)

All content lives in the files in `data/`. Edit them on GitHub (open the file, click the pencil icon, then **Commit changes**). The site updates within a minute or two.

- **`data/directory.json`** — addresses. Add a block like the others. Set `"checked"` to the date (YYYY-MM-DD) someone confirmed it by phone or visit. Leave `phone` or `address` empty rather than guessing; the site shows "to confirm".
- **`data/places.json`** — places to visit. Empty fields show "to be confirmed" on the page.
- **`data/zones.json`** — zones and their safety status. Re-check the advisory weekly and update `issued`.
- **`data/cities.json`** — cities. `dir` must match the city name used in `directory.json`.
- **`data/circuits.json`** — the routes the trip planner builds plans from.
- **`data/events.json`** — holidays. Add Irreecha's date each year once it is announced.
- **`data/phrases.json`** — the phrasebook. Set `checked` to true once a native speaker has confirmed a phrase. Add `"audio": "assets/audio/akkam.mp3"` to show a play button (see `assets/audio/README.md`).
- **`data/i18n/om.json, am.json, ar.json, zh.json, fr.json`** — Afaan Oromoo, Amharic, Arabic, Chinese and French for page text, one file per language (a visitor downloads only theirs), keyed by the exact English words on the page. **All of it is a draft written by AI and must be reviewed by native speakers before launch.** Text without an entry stays in English, and a note on every translated page asks readers to help improve it.
- **`data/apps.json`** — the apps: store links, category, who it is for, and `essential: true` for the starter pack. Icons are letter tiles; add an official icon only with the company's permission.
- **`data/operators.json`** — tour operators and their trips (from their SafariBookings profiles; update `checked` when you re-check). Add phone numbers only once confirmed.
- **`data/videos.json`** — films and vlogs: the YouTube id (after `watch?v=`), a place id, and `official: true` for Visit Oromia's own films.
- **`data/songs.json`** — the music player's playlist (YouTube ids). Never put MP3 files of other people's songs on the site; YouTube keeps the licence with the artist.
- **`data/music.json`** — artists. Replace the search links with official channels in `links` once confirmed: `[{"label": "YouTube", "url": "https://..."}]`.
- **Photos** — places and cities with a `wiki` title show that Wikipedia article's lead photo, only when it is freely licensed on Wikimedia Commons, with author and licence. To use a Visit Oromia photo instead, see `assets/photos/README.md`.
- **`data/oromia-zones.geojson`** — zone outlines from geoBoundaries (2016, ODbL). Zones created since 2016 (Buno Bedele, West Guji, East Bale, East Borena, Sheger City) appear as pins only until newer outlines are added.

Keep the commas and quotation marks exactly as in the other entries. If a page stops loading after an edit, the file usually has a missing comma; paste it into [jsonlint.com](https://jsonlint.com) to find it.

## Publishing with GitHub Pages

1. On GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute the site is live at **https://milkessa.github.io/oromia/** (and at **https://oromiyaa.et/** once the domain below is connected).

### The oromiyaa.et domain

The site's name and every address in it already say `oromiyaa.et`, and the `CNAME` file in the root tells GitHub Pages to serve the site there. Connect it in this order:

1. Register `oromiyaa.et` with the `.et` registrar (Ethio telecom or an accredited agent).
2. At the registrar, add DNS records:
   - four `A` records for `oromiyaa.et`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - a `CNAME` record for `www` pointing to `milkessa.github.io`
3. Wait until `oromiyaa.et` answers (DNS can take a few hours), then on GitHub open **Settings → Pages → Custom domain**, check it shows `oromiyaa.et`, and tick **Enforce HTTPS** once it is offered.

Until the DNS works, GitHub may redirect the github.io address to a domain that doesn't answer yet, which is why this change was kept on its own branch until the domain was registered.

### Share previews, search engines and visitor numbers

- Every page has share tags, so links on Telegram, WhatsApp, Facebook and X show a title, description and `assets/img/share.png`.
- `sitemap.xml` and `robots.txt` help search engines. After launch, submit the sitemap in Google Search Console.
- For visitor numbers without cookies or banners, use a privacy-friendly service such as GoatCounter, Plausible or Cloudflare Web Analytics: add their one-line script before `</body>` in each page and mention it on `about.html`.

## Running it on your computer

The pages load their data with `fetch`, so open them through a small local server rather than double-clicking the file:

```
cd oromia
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Offline app

`sw.js` saves the pages and data on a visitor's phone, so the directory and emergency numbers work without signal. When you change a page, style or script, run `python3 scripts/bump-version.py`. It raises `VERSION` in `sw.js` and stamps the same number on every script and style link in the pages (`common.js?v=70`), so a phone never mixes a new page with an old script. Don't edit the numbers by hand.

## What needs the team

- Native-speaker review of `data/i18n/*.json` and `data/phrases.json`.
- Phone numbers, addresses and websites for directory entries (only filled once confirmed).
- Visit Oromia photos, voice recordings, and artists' official channels.
- Registering oromiyaa.et.

## Credits

Map data © OpenStreetMap contributors. Zone outlines: geoBoundaries (ODbL). Map library: Leaflet 1.9.4 (BSD-2-Clause), loaded from cdnjs with a local copy in `assets/vendor/leaflet` as a fallback.

## Contributions (Tally setup, 10 minutes)

Every gap on the site has a small **“Know this? Tell us”** link that opens the Contribute page already filled in with what is missing. To receive suggestions without anyone needing a GitHub account:

1. Create a free account at [tally.so](https://tally.so) and a new form called “oromiyaa.et suggestions”.
2. Add these **hidden fields** (Tally: type `/hidden`): `type`, `item`, `missing`, `page`, `details`, `name`, `listme`, plus for rewards `reward`, `reward_etb`, `pay_method`, `pay_to`. Keep the Tally form's responses private: `pay_to` holds phone or bank numbers.
3. Add visible questions: a **long answer** (“Anything to add?”), a **file upload** (photos and voice recordings), and an optional **email** for follow-up.
4. Turn on email notifications (Settings → Notifications) and, if you like, connect a Google Sheet.
5. Publish, copy the form id (the part after `tally.so/r/`) and paste it into `tally_form` in `data/contribute.json`.

From then on every suggestion opens your Tally form with the hidden fields filled in. Until `tally_form` is set, suggestions open as a pre-filled GitHub issue or can be copied. Add a Telegram group link or an email address to `telegram` / `email` to show those buttons too.

**Reviewing:** check each suggestion, update the right data file, and set `checked` to today's date. If the person ticked “Thank me by name”, add them to `contributors` in `data/contribute.json`: `{ "name": "…", "city": "…", "helped": "Translations" }`.

## Look and feel (v15)

One stylesheet, `assets/css/app.css`. The colours and type are tokens at the top of its "oromiyaa.et app design (v15)" section: white ground, near-black ink, odaa green `#0F7A4F` as the one accent, a warm sun `#E9A23B` used sparingly, and Plus Jakarta Sans (Noto Sans Ethiopic for Ge'ez). The header is a white app bar with one language menu for all six languages; on phones a tab bar (Home, Explore, Map, Plan, More) sits along the bottom and "More" opens the full menu. The home page keeps the odaa tree as its hero, on a light sky that follows the time of day.

## Visitor feedback (beta weeks)

Settings in `data/feedback.json`. Between `start` and `end` the site shows a thin "Beta" bar under the header and, after a visitor's second page (or about 40 seconds), a small card asking "How is it so far?" with three one-tap answers and an optional comment. Each visitor is asked once. The guides' "Was this useful?" votes are sent too. Nothing shows until a destination is set:

- **Google Forms (recommended):** create a form with four short-answer questions, in this order: Rating, Comment, Page, Language. Use **Get pre-filled link**, type any word in each, copy the link and paste it into `google_prefilled_link`. Ratings are then recorded in the background, without the visitor leaving the page, and land in the form's response sheet.
- **Tally:** create a form with hidden fields `rating`, `comment`, `page`, `lang`, `kind` and put its ID in `tally_form`. The form opens pre-filled in a new tab.

Answers are anonymous: no name, email or device details are collected. After `end`, everything switches off by itself.

## Home page delights

- **The odaa tree grows in** on a visitor's first visit (about two seconds, nothing waits for it), then appears finished on later visits. Skipped for people who turn off animations.
- **The sky follows the clock**: morning, afternoon, evening, and a night sky with moon and stars after 8 pm. On a holiday (by the date in Ethiopia) the falling leaves turn to golden petals and the holiday chip lights up.
- **Proverb of the day** from `data/proverbs.json`, one a day in turn. English renderings are drafts until a native speaker ticks `checked`. Sources are credited on the page.
- **Did you know?** from `data/facts.json`, each with a source link and a page to read more.
- **Play the sound of Oromia**: put a music file at `assets/audio/welcome.mp3` and a button appears on the tree. It plays only when tapped (phones block sound that starts by itself), loops softly, pauses when the tab is hidden, and offers "Resume" to people who had it on. Use only music the team has the right to use.

Proverbs and facts can be edited in `/admin`.

## Languages

Six languages: Afaan Oromoo, English and Amharic in the top bar, and Arabic, Chinese and French in the globe menu next to them. Arabic turns the page right-to-left. Interface words (menus, footer) are in `assets/js/common.js` (`STRINGS`, `GROUPS`, `ET_MONTHS`, `TR_NOTE`); page text is in `data/i18n/<lang>.json`. Everything in Arabic, Chinese and French is an AI draft for native-speaker review, like the Afaan Oromoo and Amharic. Translators can check any of the five on `review.html`.

## Contributor rewards in birr

`data/rewards.json` sets what each kind of contribution earns, how people can be paid (telebirr, CBE Birr, bank transfer, airtime top-up) and the rules shown on the Contribute page. While `"sample": true` the page says the amounts are placeholders. When the team agrees real figures, change each `etb`, fill `min_payout`, `pay_within` and `contact`, then set `sample` to `false`.

How a reward request travels: the contributor ticks "Pay me a reward", picks a method and types their number or account. With a Tally form, it goes privately to the team. Without one, the public GitHub note says only that a reward was requested and which method; the number is left out, and the team asks for it on acceptance (or the contributor uses Copy and sends it by Telegram or email). Payouts are made by the team by hand after review. Each browser keeps its own list of what it sent and the estimated amounts; the site itself never stores or pays money.

## Content editor (`/admin`)

A form-based editor for the team, so nobody has to edit JSON on GitHub. It runs on GitHub Pages with no server: [Sveltia CMS](https://github.com/sveltia/sveltia-cms) (free, MIT licence), set up in `admin/config.yml`.

**Give someone access (once per person):**
1. They need a GitHub account, added as a collaborator on `milkessa/oromia` (repo Settings → Collaborators).
2. They create a fine-grained personal access token at github.com/settings/personal-access-tokens: Repository access → Only `milkessa/oromia`; Permissions → Contents: Read and write. Give it an expiry date (90 days is sensible).
3. They open `https://<site>/admin/`, choose **Sign in with Token** and paste it. The token stays in their own browser.

**What they can edit:** directory, places, festivals, tour operators, songs, music artists, travel films, apps, phrasebook, reward amounts and the contribute settings with the thank-you wall. Each Save is a commit on `main`, and the live site updates within a couple of minutes.

**Deliberately not in the editor:** `zones.json` (travel safety: change only with an official source), `cities.json`, `circuits.json` and the translation files in `data/i18n/`. Edit those on GitHub.

If you add a field to a data file, add it to `admin/config.yml` as well, or the editor will not show it. The editor's script is pinned to one version in `admin/index.html`; update the number there to upgrade.

**Rewards payouts** are tracked outside the site, in the team's "oromiyaa.et Rewards Payouts" spreadsheet: one row per contribution, its status, the ETB it earns (worked out from the Rates tab), how and when it was paid, and a Contributors tab with what each person is owed. Keep the Rates tab and `data/rewards.json` in step.

## Navigation, search and guides (v12)

- **Navigation** has four groups (Explore, Plan, Culture, Practical), defined once in `GROUPS` in `assets/js/common.js`. On desktop each opens a small panel; on phones and tablets the menu button opens a drawer with every group. A skip link, keyboard support (Enter, Tab, Escape) and a Finfinnee weather chip are built in.
- **Search palette**: press **Ctrl K** (⌘K on Mac) or **/** on any page, or tap the search button. It finds pages, cities, places, addresses, apps, songs, phrases, holidays and zones, and copes with different spellings. The code (`assets/js/palette.js`) and the fuzzy matcher load only when it is first opened.
- **Essentials**: the ten practical guides listed in `ESSENTIALS` in `common.js`. Each ends with “3 of 10”, previous/next links, “Was this guide useful?” and a report link.
- **Libraries**: [Fuse.js 7.1.0](https://www.fusejs.io/) (Apache-2.0, kept in `assets/vendor/fuse`) for fuzzy search, and Leaflet for maps. Everything else is plain HTML, CSS and JavaScript with no build step; page transitions use the browser's own View Transitions where supported.
