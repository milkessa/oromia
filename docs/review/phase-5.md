# Phase 5: the interactive home page comes back

Branch: `review-phase-5`. **Not merged, not deployed** until the owner approves.

## Why

After Phase 3 the owner found the home page too plain: "many interactive features are gone". On 18 December the owner chose to bring back compact versions of these on the home page, each with a link to its full page:
- the mood picker and the trip planner;
- the season wheel and the Gadaa simulator;
- Did-you-know facts and the menu on the odaa tree.

Videos and music were not chosen and stay on their own pages.

## What the home page now has

1. **Greeting and search**, as before.
2. **The odaa tree with its menu.**
   - On a laptop, seven labels sit on the branches: Map, Cities, Plan a trip, Culture, Learn Afaan Oromoo, Directory, Holidays.
   - On a phone, they're a sliding row under the tree.
   - Tapping one shows a card with a line about it and a "go" button.
   - The menu takes the place of the six "Start here" tiles.
3. **Did you know?** A fact from `data/facts.json`, with "Another one".
4. **Need help now?** The emergency numbers, unchanged.
5. **What are you in the mood for?**
   - Six moods: Wildlife; Lakes and craters; Mountains and hikes; History and faith; Hot springs and caves; City life.
   - Each shows one place card (with a Wikimedia photo where there is one), "Explore" and "Next idea".
   - "Surprise me" picks at random.
   - Places come from `data/places.json` and `data/cities.json`.
6. **How long do you have?**
   - One day, a weekend, a week or two weeks.
   - The plan shows where you stay and a few highlights. It avoids zones under travel advisories and links to the full day-by-day plan.
   - It uses `data/circuits.json` and `data/zones.json`, the same logic as before Phase 3.
7. **The four Oromo seasons:** the same wheel as on Holidays (`seasons.js`).
8. **Gadaa:** "Pass power on: +8 years" and "Play the cycle" turn the five-class wheel, with a link to Culture.
9. **Discover Oromia, Learn a few words, My Oromiyaa**, as before.

The Festivals mood and its video button from the old picker were left out to keep the page compact.

New script: `assets/js/home-play.js` (tree menu, moods, trip, Gadaa). The moods, trip and Gadaa parts load their data only when you scroll near them, and their space is reserved so nothing jumps. All colours use the design tokens, so dark mode works.

## Measurements

**Page height at 360–390 px:**

| Language | Height |
|---|---|
| English | 5,261 px |
| Afaan Oromoo | 5,595 px |
| Amharic | 5,118 px |
| Arabic | 5,115 px |
| Chinese | 5,013 px |
| French | 5,641 px |

The agreed range was about 5,000–6,000 px.

**Slow 3G, 360 px, first load of the home page:**

| | Live site | Phase 5 |
|---|---|---|
| Data | 92 KB | 103 KB |
| Requests | 13 | 16 |
| Main content visible | 2.25 s | 2.52 s |
| Layout shift | 0 | 0 |

The extra cost is the two scripts for the interactive parts and the Did-you-know facts.

## Tests

| Test | Result |
|---|---|
| Every interactive part clicked, plus the season wheel with the keyboard (`logs/home-interactions.txt`) | all work, no script errors |
| 26 pages × 4 widths | no errors, no sideways scrolling |
| Contrast on 33 pages, light and dark | 0 failures |
| Accessibility check | only the known hidden file field on My Oromiyaa |
| Offline, search, emergency numbers, existing features | pass |

**Two bugs found and fixed during testing:**
- On phones the picture of the sky lay over the tree menu and blocked taps.
- The menu card stuck out past the right edge.

**Translations:** about 40 new strings were drafted in the five other languages, and all are waiting for native review. Place names and summaries are in English in the data, so they're marked as English and read correctly on Arabic pages.
