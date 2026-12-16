# Daily log

Newest first. Written by the daily caretaker run.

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
