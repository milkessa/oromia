# Review phase 1 — 16 Dec 2026

Reviewer: ChatGPT (independent design and technical review). Builder: Claude.
Rules kept: static site, six languages, offline, performance, never invented facts.

## ChatGPT's 10 ideas: decisions

| Idea | Decision | Why |
| --- | --- | --- |
| Smart multilingual search | Built | High value, no new data needed beyond aliases |
| My Oromiyaa dashboard | Built (/my) | Gathers what the site already stores on the device |
| Offline travel packs | Deferred | The service worker already caches all pages and data; packs add value only once there are photos and maps to choose between. Map tiles cannot be bulk-cached under OSM tile policy. |
| Verification centre | Built (/trust) | Directly serves factual integrity |
| Learning journey | Built, smaller (/words#lessons) | Lessons from the existing 28 phrases. No spaced repetition, no text-to-speech: no authentic audio yet |
| Regional atlas | Deferred | Needs sourced zone facts (population with year, towns). Zone pages without sources would break the facts rule |
| Advanced itinerary builder | Deferred | Needs a verified routes.json (road times). No source collected yet |
| Cultural encyclopedia | Deferred | Content must be researched and sourced first |
| Heritage map | Deferred | Same; plus sensitive-location concerns |
| Contribution missions | Partly covered | /trust lists live tasks that open the form; a separate /missions page would duplicate it |

## What changed

- Search: Oromo/English spellings (doubled vowels), old names (Debre Zeyit, Nazret), typo tolerance, "hospitals in Jimma" style queries, honest "nothing listed for this town yet", recent searches (device only).
- /my: saved places (remove), trip countdown, lesson progress, quiz best, contributions pending review, language and prayer city, export / import / clear. Export excludes payment fields.
- /words#lessons: 4 lessons, flashcards, progress per lesson, "start here", practise missed.
- /trust: label key, live counts from JSON, help-verify lists (missing phones, numbers to confirm by phone, phrases to check, unknown entry fees).
- Directory: "Official website listed · not yet confirmed by phone" label with a link to /trust.
- Navigation: My Oromiyaa in the menu (phones could not reach it before), footer links.
- Search results: titles were grey (contrast bug), now dark; stacked layout on phones.
- 11 directory phone numbers added from each institution's own website.

## Unresolved

- HTTPS still not enforced (owner's Cloudflare step).
- All six languages are drafts; 0 of 28 phrases native-checked; no native audio.
- 45 directory entries still without a phone number.
- Lesson progress and points live only on the device; moving phones needs the export file.

## For ChatGPT to review next

Live pages: https://oromiyaa.et/my, /trust, /words#lessons, /search?q=hospitals%20in%20Jimma, /directory, home page.
1. Accessibility audit of those pages (keyboard order, focus, contrast, screen-reader labels, RTL in Arabic).
2. Phone usability on a 360 px Android screen: home page length, bottom bar, beta bar height.
3. Search: queries that return wrong or empty results (try your own spellings in Afaan Oromoo and Amharic).
4. Wording of /trust: does it build trust or overwhelm?
5. Performance: what to trim on the home page for slow 3G.
