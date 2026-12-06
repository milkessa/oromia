# oromia.et — Little Oromia

All of Oromia in one place: places to visit, the four seasons, Gadaa and culture, Afaan Oromoo, a map of every zone, and a directory of important addresses in Finfinnee and across the region. Built with the Visit Oromia team.

The site is plain HTML, CSS and JavaScript. There is no build step: GitHub Pages serves the files as they are, so anyone on the team can edit content straight on GitHub.

## Pages

| Page | File | What it does |
| --- | --- | --- |
| Home | `index.html` | Greeting and sky by time of day, odaa tree menu, Finfinnee and the main cities, seasons, landscapes, numbers, Gadaa wheel, word cards, next holiday |
| Cities | `cities.html` | Finfinnee featured, then every main city with live weather |
| City | `city.html?c=<id>` | Weather and 5-day forecast, highlights, neighbourhoods, nearby places, addresses, safety |
| Map | `map.html` | Every zone, filterable by travel advisory, with its places |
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
| Getting around | `travel.html` | "How do I get to…?" for every city; ride apps, minibuses, light rail, coaches, train, flights |
| Get ready | `ready.html` | Checklists for visitors and diaspora, saved on the device |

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
- **`data/phrases.json`** — the phrasebook. Set `checked` to true once a native speaker has confirmed a phrase.

Keep the commas and quotation marks exactly as in the other entries. If a page stops loading after an edit, the file usually has a missing comma; paste it into [jsonlint.com](https://jsonlint.com) to find it.

## Publishing with GitHub Pages

1. On GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute the site is live at **https://milkessa.github.io/oromia/**.

When the oromia.et domain is registered, add it under **Settings → Pages → Custom domain**.

## Running it on your computer

The pages load their data with `fetch`, so open them through a small local server rather than double-clicking the file:

```
cd oromia
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Offline app

`sw.js` saves the pages and data on a visitor's phone, so the directory and emergency numbers work without signal. When you change a page, style or script, bump `VERSION` at the top of `sw.js` so visitors get the new copy.

## What's next

See the plan: a real zone map with boundaries, the trip planner, culture pages (Gadaa, Irreecha), the diaspora guide, and full Afaan Oromoo and Amharic translations.
