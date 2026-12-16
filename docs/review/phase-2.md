# Review phase 2 — 16 Dec 2026 (branch `review-phase-2`, not deployed)

Auditor: ChatGPT. Builder: Claude. Nothing here is live until the owner approves the merge into `main`.

## How it was measured
Chrome (Playwright) at 360 px, 4× CPU slowdown, "slow 4G" (150 ms, 1.6 Mbps) and "slow 3G" (400 ms, 400 kbps), gzip on, service worker off.
Lighthouse is not installed in this workspace, so there is no Lighthouse score; these are the same metrics measured directly.
Google Fonts and the weather API are blocked in this workspace, so real-world numbers will be a little higher.

| Page | Data downloaded (KB) before → after | Layout shift (CLS) before → after | First/largest paint, slow 3G (ms) before → after |
| --- | --- | --- | --- |
| Home | 240 → 127 | 0.177 → 0 | 2848 → 2936 |
| Search | 181 → 108 | 0.228 → 0.017 | 2304 → 2488 |
| Phrasebook | 155 → 75 | 0.388 → 0 | 2256 → 2360 |
| My Oromiyaa | 160 → 81 | 0.073 → 0 | 2292 → 2384 |
| How we check | 241 → 174 | 0.415 → 0.008 | 2208 → 2356 |
| Directory | 159 → 79 | 0.420 → 0 | 2264 → 2304 |

Offline install: 86 files, 628 KB compressed → 14 files, 129 KB.
First paint is about 0.1 s slower: the stylesheet grew by ~2 KB compressed and is render-blocking. The 206 KB stylesheet (39 KB compressed) is the next performance target.

## Findings

| # | Finding | Status | Evidence |
| --- | --- | --- | --- |
| 1a | One search engine for the search box and page | Fixed | `assets/js/search-core.js` used by `palette.js` and `search.js`; Fuse.js removed |
| 1b | Verified Oromo/Amharic/alternative names | Fixed | `data/aliases.json`, every name with a source link (Wikipedia; Amharic ጅማ via am.dbpedia). Robe's Amharic name not added: no source found |
| 1c | Exact and alias matches before fuzzy | Fixed | Tiers: exact/alias → prefix → text → doubled-letter/Ge'ez-variant → typo; typo-only results are hidden when a real match exists, and labelled "close spellings" otherwise |
| 1d | Don't strip repeated letters indiscriminately | Fixed | Doubled-letter folding is only a fallback tier, never stored |
| 1e | Local vs national vs guides | Fixed | Results come in groups: "In Jimmaa", "National lines, work everywhere", "Guides" |
| 1f | Wrong categories, counts, load errors | Fixed | Count = what is shown; "No banks in Adaamaa are listed yet." instead of unrelated results; one plain error message |
| — | The 11 test queries | Pass | All return the right town and category in English, Afaan Oromoo and Amharic; nothing invented (see test log) |
| 2a | Flashcard focus | Fixed | Focus moves to the phrase, then the meaning, then the next card; quiz answers announced |
| 2b | Accessible tabs | Fixed | One shared behaviour for every tablist: roving tabindex, arrows (reversed in RTL), Home/End, tabpanel labelling |
| 2c | Unexpected autofocus | Fixed | Search page no longer grabs focus on load; focus only moves on the visitor's own action |
| 2d | Search dialog | Fixed | Focus returns to the opener; "Full search page" reachable by keyboard; load errors shown |
| 2e | Labels for every control | Partially fixed | New and changed controls labelled; placeholders and aria-labels now translated. Older pages not fully audited |
| 2f | Input contrast and focus | Fixed | Field borders 3:1+ (#737D75); one blue focus ring with white halo |
| 2g | 44 px targets | Fixed | Buttons, pills, tabs, close buttons, links styled as buttons |
| 2h | Confirm destructive actions | Fixed | Real modal dialog for "Clear everything" and "Start all lessons over" |
| 2i | Arabic RTL | Partially fixed | New pages checked in Arabic; counts, group names, kinds, placeholders translated; search inputs use dir=auto. Older pages not re-checked |
| 2j | Screen-reader tests in om/am/ar | Not done | No phone or screen reader in this workspace. Needs a TalkBack check by a person |
| 3a | Shorter home page | Partially fixed | Below-the-fold data now loads on scroll. The page is still ~11,600 px tall at 360 px: needs a content decision (phase 3) |
| 3b | Bottom bar: Home, Explore, Map, My, More | Disputed | Plan is a core visitor task; My Oromiyaa is now in More and in the header on larger screens. Revisit with analytics |
| 3c | Beta banner | Fixed | Removed; a quiet "Beta · Send feedback" button in the footer |
| 3d | Automatic feedback pop-up | Fixed | Removed; the card opens only when asked |
| 3e | Emergency info reachable | Kept | SOS in header, emergency card works offline |
| 3f | Overflow and overlaps | Fixed | 26 pages × 360/390/768/1280: no sideways scroll, no script errors |
| 4a | Three statuses | Fixed | Verified (needs `verified_how` + date) / Source available / Awaiting verification, in the directory and on /trust |
| 4b | A link or date is not verification | Fixed | Four entries with a date but no method were moved back to Source available / Awaiting |
| 4c | Per-language translation stats | Fixed | Counted from each language file (om 573+, am 638+, ar/zh 667+, fr 655+ lines) |
| 4d | Missions separate from trust | Fixed | Open tasks moved to Contribute (#tasks) |
| 4e | Cash-out not available | Fixed | Said plainly on /trust and on the tasks list |
| 5a | Lighter service-worker install | Fixed | 14 essential files; the rest saved when visited |
| 5b | Optional offline downloads | Fixed | Four packs in My Oromiyaa with size, date, update and remove |
| 5c | Split translations | Fixed | `data/i18n/<lang>.json`; English visitors download none |
| 5d | Simplify the Odaa SVG | Disputed | Measured: its texture filter costs ~4 ms of a ~35 ms repaint at 4× slowdown; removing it flattens the art. Leaves now also stop on data saver and low-memory phones |
| 5e | Lazy loading | Fixed | Home loads 6 data files at start instead of 13; weather in one request only when the cities strip is near |
| 5f | Wrong fallback (HTML for JSON/JS) | Fixed | Data and scripts fail as errors; pages fall back to an offline page |
| 5g | Each data file once | Fixed | Repeated loads of the same file share one request |
| 5h | Lighthouse 90+, LCP, INP | Not measured | Tool unavailable here; CLS now ≤ 0.02 on all six pages |
| 6 | Export allowlist, import validation | Fixed | Only listed keys, each type-checked; payment and sent-contribution records never exported |
| 7 | Design refinement, dark mode | Deferred to phase 3 | Needs a design direction first; the stylesheet has several layered colour themes to consolidate |
| 8 | Deferred features | Agreed | Offline packs reconsidered and built (5b) |

## Found during this phase
- **Emergency numbers disagree between official sources.** Police: 991 (Australia, Spain) vs 911 (UK, Czech Republic). Ambulance 907 (UK: Addis Ababa ambulance). Fire 939 (Czech) vs 991 (Australia). The directory and emergency card now say so and link sources. Someone should phone each number to confirm.

## Still to do (phase 3)
1. Design direction and stylesheet consolidation (one colour system, dark mode).
2. Home page: cut repetition at 360 px.
3. Full accessibility pass on the older pages, plus a TalkBack test by a person.
4. Lighthouse run from a machine that has it.
5. Native-speaker review of all translations and phrases.
