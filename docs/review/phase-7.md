# Phase 7: events go live without review

Branch: `review-phase-7`. Asked by the owner on 20 Dec 2026: "No review".

## How it works now
- Events have their own Google Form, made by `scripts/eessa-form.gs` (run once at script.google.com).
- The page sends each event straight to that form, and reads the form's answers sheet back from its **published "Public" tab** (CSV). An event shows on the sender's phone at once and for everyone else within about 5 minutes, which is how often Google refreshes published sheets.
- The "Public" tab leaves out the organiser's private phone or Telegram. Only that tab is published; the answers tab stays private.
- Each such event says **"Added by the community. Not checked by the team."**
- **To take an event down:** type `yes` in the "Hide" column (U) of the answers sheet. It disappears within about 5 minutes.
- Events the team adds in /admin (data/meetups.json) still show, without the label.

## Safeguards kept without review
- The page checks every row before showing it: a real date, a place or "online", a known kind and audience, length limits.
- Map links only from Google Maps or OpenStreetMap; group links only from Telegram, WhatsApp or Facebook. Anything else is dropped, so a listing can't link to an unknown site.
- The rules box (public, legal, peaceful, no political campaigns, no money requests), safety tips and "Report this listing" stay.

## Switching it on
Two settings in /admin → Contribute settings: "Events form link" and "Events sheet (published CSV link)". While either is empty, the page uses the reviewed flow, so this can go live before the form exists.

## Tests
`phase-6/instant_t.py` (15 checks: sheet parsing with quotes and new lines, US dates and PM times, bad rows and links dropped, label, deep links, posting in the right order, own event shown at once, no duplicate after refresh, sheet unreachable) and `phase-6/eessa_t.py` (26 checks, reviewed mode). All pass. Version oromia-v78.
