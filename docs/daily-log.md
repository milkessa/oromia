# Daily log

Newest first. Written by the daily caretaker run.

## 2026-12-20

**Checked:** the new interactive home page (d80d021, merged 19 Dec) and the rest of the site. All 27 pages plus 7 place and 3 city pages at 360 px and 1280 px, light and dark (no JavaScript errors, no horizontal overflow, no missing local images, 288 internal links working, none ending in .html); all data/*.json parse; every editor-managed field is in admin/config.yml; sitemap.xml matches pages, cities and places (60 URLs); six languages render on home, city, place, tools, culture, plan, events and words, Arabic right-to-left; search answers "hospitals in Jimma", "991" and "Bishoftu"; accessibility pass on home, plan, events and culture found nothing; campaign (to 2027-04-08) and feedback (to 2027-02-07) still current.

**Home page height at 360 px:** 5,261 px in English (Afaan Oromoo 5,662, French 5,685, Chinese 4,926). This is above the caretaker's old 3,200 px limit but inside the 5,000–6,000 px range the owner agreed for Phase 5, so nothing was changed.

**Fixed:** nothing needed fixing; no site change today.

**Still open:**
- Travel advisory in `data/zones.json` is still dated 2026-08-27; travel.state.gov could not be opened from this run again, so nothing was changed.
- Irreecha Birraa 2027 and Irreecha Tulluu dates still empty, waiting for announcements.
- Afaan Oromoo labels still in English (see 2026-12-18); about 40 Phase 5 strings in five languages wait for native review.

**Ideas for the owner:**
- Update the caretaker's instructions for the Phase 5 home page: the height limit (now about 5,000–6,000 px) and the tree menu that replaced the six "Start here" tiles. Until then the caretaker treats the Phase 5 layout as the owner's choice.
- Re-check the US and UK travel advice for Ethiopia and update `issued` in `data/zones.json` (oldest open item, almost four months).

## 2026-12-19

**Checked:** all 27 pages plus 7 place and 3 city pages at 360 px and 1280 px, light and dark (no JavaScript errors, no horizontal overflow, no missing local images, 252 internal links working, none ending in .html); home page 2,690 px tall at 360 px; all data/*.json parse; every editor-managed field is in admin/config.yml; sitemap.xml matches pages, cities and places; six languages render on home, city, place, tools, culture, apps and plan, Arabic right-to-left; search answers "hospitals in Jimma", "991" and "Bishoftu"; unknown place and city ids show their "not yet" messages; quick accessibility pass (one h1 per page, no skipped heading levels, names on buttons and links, labels on inputs, no duplicate ids) found nothing; campaign (to 2027-04-08) and feedback (to 2027-02-07) still current.

**Fixed:** nothing needed fixing; no site change today.

**Still open:**
- Travel advisory in `data/zones.json` is still dated 2026-08-27; travel.state.gov could not be opened from this run, so nothing was changed.
- Irreecha Birraa 2027 and Irreecha Tulluu dates still empty, waiting for announcements.
- Afaan Oromoo labels still in English (see 2026-12-18).

**Ideas for the owner:**
- Same as 2026-12-18. The travel advisory re-check is now the oldest open item (almost four months).

## 2026-12-18

**Checked:** all 27 pages plus 7 place and 3 city pages at 360 px and 1280 px, light and dark (no JavaScript errors, no missing local images, 303 internal links working, none ending in .html); home page 2,895 px tall at 360 px; all data/*.json parse; every editor-managed field is in admin/config.yml; sitemap.xml matches pages, cities and places (60 URLs); six languages render, Arabic right-to-left; search answers "hospitals in Jimma", "991" and "Bishoftu"; campaign (to 2027-04-08) and feedback (to 2027-02-07) still current; no event dates newly passed.

**Fixed:** city pages in Afaan Oromoo pushed the page 29 px sideways on phones, because the three emergency buttons in the side card could not fit "Ambulaansii" in a third of the card. The buttons now wrap to two rows when a label does not fit (all languages; in English "Fire and rescue" also no longer breaks onto three lines) (66c4ab4). sw.js v75.

**Still open:**
- Travel advisory in `data/zones.json` is still dated 2026-08-27; travel.state.gov could not be opened from this run, so nothing was changed.
- Irreecha Birraa 2027 and Irreecha Tulluu dates still empty, waiting for announcements.
- In Afaan Oromoo, some labels still show in English: the app categories on /apps (Banks, Messaging, Mobile money, Rides ...), "Apps to download" on /ready and /travel, "City life" and "Wildlife" on /plan, "Oromo festival" on /events, "Voice" on /contribute, and the prayer names (Fajr, Dhuhr ...; these are usually kept as they are).

**Ideas for the owner:**
- Ask a native speaker to supply Afaan Oromoo for the English labels listed above (about 15 short words); I can add them once given, rather than drafting Oromo myself.
- Re-check the US and UK travel advice for Ethiopia and update `issued` in `data/zones.json`.
- `data/feedback.json` is still not in the /admin editor; add it if the team wants to change the beta-feedback dates without GitHub.

## 2026-12-17

**Checked:** the merged phase 4 site. All 27 pages plus 7 place and 3 city pages at 360 px and 1280 px, light and dark (no JavaScript errors, no horizontal overflow, no missing local images, 264 internal links working, none ending in .html); home page 2,755 px tall at 360 px; all data/*.json parse; every editor-managed field is in admin/config.yml (one gap, fixed below); sitemap.xml matches pages, cities and places (60 URLs); six languages render, Arabic right-to-left; search answers "hospitals in Jimma", "991" and "Bishoftu"; campaign (to 2027-04-08) and feedback (to 2027-02-07) still current.

**Fixed:** `admin/config.yml` did not list the "Customer support" category labels in the Directory settings, so a Directory save from /admin would have dropped them (e1b1d0c). sw.js v74.

**Still open:**
- Travel advisory in `data/zones.json` is still dated 2026-08-27; travel.state.gov could not be opened from this run, so nothing was changed.
- Irreecha Birraa 2027 and Irreecha Tulluu dates still empty, waiting for announcements.
- External photos, weather and rates were not checked live (blocked from this run's network).

**Ideas for the owner:**
- Re-check the US and UK travel advice for Ethiopia and update `issued` in `data/zones.json`.
- `data/feedback.json` is still not in the /admin editor; add it if the team wants to change the beta-feedback dates without GitHub.

## 2026-12-16

**Checked:** all 21 pages plus 4 place and 3 city pages at 390 px and 1280 px (no JavaScript errors, no horizontal overflow, no missing local images, 209 internal links all working, none ending in .html); all data/*.json parse; sitemap.xml matches pages, cities and places (58 URLs); six languages render, Arabic right-to-left; quick accessibility pass (alt text, button names, form labels, duplicate ids, text contrast) found nothing; campaign (to 2027-04-08) and feedback (to 2027-02-07) windows still current.

**Fixed:** `admin/config.yml` was missing `google_prefilled_link` for the Contribute settings, so a save from /admin would have dropped the Google Form link (2011ddd). sw.js v63.

**Still open:**
- Travel advisory in `data/zones.json` is dated 2026-08-27 (its note says re-check weekly). This run could not open travel.state.gov, so nothing was changed.
- External photos, weather and rates could not be loaded from this run's network, so they were not checked live.
- Irreecha Birraa 2027 and Irreecha Tulluu dates are still empty, waiting for announcements.

**Ideas for the owner:**
- Re-check the US and UK travel advice for Ethiopia and update `issued` in `data/zones.json` (or ask me to, once those sites are reachable).
- `data/feedback.json` is not in the /admin editor; add it if the team wants to change the beta-feedback dates without GitHub.
