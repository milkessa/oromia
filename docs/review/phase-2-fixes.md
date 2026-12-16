# Phase 2 — pre-merge fixes (16 Dec 2026, branch `review-phase-2`)

| # | Request | Status | What changed |
| --- | --- | --- | --- |
| 1 | Emergency subtypes; customer support separate | Fixed | Services carry `subtype` (police, ambulance, fire). "Police in Jimma" returns police lines only. Ethio telecom, Safaricom and M-PESA help moved to a new **Customer support** category and never appear as emergency services. |
| 2 | Contradictory coverage | Fixed | Each service has `coverage`: the ambulance line is "Finfinnee (Addis Ababa)" (its source says so), not "All of Ethiopia". Fire and traffic police say "not confirmed". |
| 3 | One shared emergency dataset | Fixed | `data/emergency.json` is read by the header SOS label, drawer, footer, Tools cards and contact download, city pages, home, Apps page, offline page, directory and search. No phone number is written in page code any more (checked with a search of every .html and .js file). |
| 4 | Strict ranking tiers | Fixed | Entries sort by weakest word tier, then total tier, then kind (tie-break only). |
| 5 | Ambiguous towns, several categories, mixed script, Amharic forms, multi-word categories | Fixed | "hotel in Bale" shows Bale and Roobee and says so; "hospitals and banks in Jimma" gives one group per kind; "Jimma ሆስፒታል" works; Amharic prefixes (በ የ ከ ለ ወደ) and endings (-ኦች/-ዎች, -ኡ, -ው) are understood; "police station", "አየር ማረፊያ" etc. are read as one kind; a near spelling of a kind ("hospitl") is used and named. |
| 6 | Missing data vs empty | Fixed | If a data file fails, the result says which ("addresses") and that results may be missing, instead of "nothing found". Tested by blocking `directory.json`. |
| 7 | Field-level verification, conflicting status | Fixed | Directory entries have `checks.phone` and `checks.address`, each `verified` / `source` / `conflict` / `awaiting` with source, how and date. Emergency numbers list every source and what it says. Police and fire are **Sources disagree**. A website link alone no longer counts as a source. /trust counts each field separately. The editor (admin) has matching fields, and an "Emergency numbers" section. |
| 8 | Cash-out wording | Fixed | Every mention of birr on Contribute, the home campaign and the rules now says cashing in is not open yet ("Earn points now, birr later", "planned value"). The wording switches automatically when `cashout_open` becomes true. |
| 9 | Auditor's negative search tests | Partly | The auditor's own list was not included in the message. I ran 35 queries, including negative cases (category typo, stopwords only, unknown word, ambiguous town, missing data file, service with no local line). Full outputs: `docs/review/logs/phase-2-search-tests.txt`. Please send the auditor's list and I will run it as given. |

Regression checks after the fixes: 26 pages × 4 widths with no script errors or sideways scrolling; keyboard, dialog, export/import, offline-pack and search-dialog tests pass; offline fallback still returns errors (not HTML) for data.

Decisions taken on data, for the owner to confirm:
- The traffic police number 945 had no source. It stays visible but marked **Awaiting verification**, with a note to use the police line. Say if you would rather hide it until sourced.
- Addresses added before 16 Dec have no recorded source, so they now show **Awaiting verification** (17 of 23).
