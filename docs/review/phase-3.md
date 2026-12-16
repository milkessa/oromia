# Phase 3 review: design system and a shorter home page

Branch: `review-phase-3` (built on `review-phase-2`). **Not merged, not deployed.** Everything below waits for your approval.

Screenshots: `docs/review/phase-3/screenshots/`. Test logs: `docs/review/phase-3/logs/`. The scripts that built and checked this: `docs/review/phase-3/tools/`.

## 1. What was asked, and what was done

| Request | Result |
|---|---|
| One design system: forest green, warm ivory, neutral surfaces, restrained terracotta | Done. One token block at the top of `app.css` (colour, type, spacing, radius, shadow). All older variable names now point at these tokens. |
| Consistent typography, spacing, accessible components | Done for the shared parts: buttons, pills, fields, cards, badges, header, tab bar, footer, dialogs, search palette, emergency cards. One typeface (Plus Jakarta Sans, with Noto Sans Ethiopic). |
| Complete system-aware dark mode | Done. Follows the phone or computer setting. 0 contrast failures on 33 pages, light and dark (log below). |
| Home page about 3,200 px at 360 px | Done: **2,911 px** in English (was 11,916 px). Longest language, French: 3,166 px. |
| Remove campaign, trip planner, season wheel, Gadaa simulator, media, install promotion from home | Done. Each still lives on its own page (section 4). |
| Home as a gateway to discovery, practical information, language learning and My Oromiyaa | Done (section 3). |
| My Oromiyaa easy to reach (your condition for keeping Plan in the tab bar) | Now in the phone header on every page, one tap away, plus a panel on the home page. Before, phones reached it only through the More menu. |
| Optimise the Odaa artwork further (your condition for keeping it) | Done (section 5). |
| No new dependencies, nothing invented | No libraries added. No new facts, numbers or places. New text is site wording only, and every translation is marked as a draft. |

## 2. The design system

**Colours** (light / dark):

| Token | Light | Dark | Use |
|---|---|---|---|
| Page | #FBF8F1 warm ivory | #101512 | background |
| Surface | #FFFFFF | #171E19 | cards, fields |
| Surface 2 | #F4EFE5 | #1E2620 | quiet panels |
| Text | #1B211C | #ECEAE3 | body text |
| Muted | #5A625B | #A2A79F | secondary text |
| Brand | #1F5A3D forest green | #86C9A0 | main buttons, links, active tabs |
| Accent | #B4532F terracotta | #E99472 | small labels and highlights only |
| Danger | #B3261E | #F28B82 | emergency and SOS only |
| Inverse | #1B3326 | #1C2B22 | deep forest panels (city hero, place frame, video stage) |

Emergency red is kept apart from the terracotta accent, so red always means "help".

**What was removed:**
- 5 competing colour blocks became 1.
- Three typefaces (Inter, Bricolage Grotesque, Plus Jakarta Sans) became one.
- Per-page accent colours (blue on Map, orange on Holidays, red on Cities and Music) are gone. The site uses one accent.
- 502 selectors that matched nothing on any page, script or the artwork.

**Stylesheet before and after:**

| | Before (phase 2) | After |
|---|---|---|
| Size | 213.5 KB (40.7 KB gzipped) | 181.3 KB (32.6 KB gzipped) |
| Rules | 2,127 | 1,863 |
| Colour blocks (`:root`) | 5 | 1, plus its dark version |
| Hard-coded colours | 374 (173 different) | 195 (114 different) |
| Dark mode | none | complete |

**Honest limit.** This is a consolidation, not a rewrite from scratch. The page layouts from earlier versions are still in the file. Their colours now come from the tokens, and the shared components are restyled once at the end of the file. About 120 hard-coded colours remain outside the artwork. Most are deliberate dark gradient panels (campaign card, proverb card, the Irreecha hero) that read well in both modes. The file also still carries about 340 `!important` flags from those older layers. Rewriting the layouts rule by rule would touch every page at once, so I'd suggest it as a separate phase with its own review.

## 3. The new home page

In order:
1. **Greeting**, one line on what the site is, and a search box.
2. **The Odaa tree.**
3. **Start here**: six tiles. Cities and places, Map, Plan a trip, Learn Afaan Oromoo, Directory, Holidays.
4. **Need help now?**:
   - The three emergency numbers, from the same shared, sourced list as everywhere else. Nothing is typed into the page.
   - Links to the advisory map, the directory and tools.
5. **Discover Oromia**: a strip of nine cities, and the next holiday.
6. **Learn a few words**:
   - Phrase for today, marked "waiting for a native speaker's check".
   - Proverb of the day.
   - Start or continue a lesson.
7. **My Oromiyaa**: what it does, or a short summary of saved places, lesson progress and days to your trip.

**Page weight:**
- `index.html` went from 159.5 KB to 9.9 KB.
- The tree moved into its own file, cached once.
- Cities, holiday and lessons load only when you scroll near them.

**Height at 360 px:**

| Language | Height |
|---|---|
| English | 2,911 px |
| Afaan Oromoo | 3,067 px |
| Amharic | 2,813 px |
| Arabic | 2,856 px |
| Chinese | 2,814 px |
| French | 3,166 px |

Before: 11,916 px in English.

## 4. Where the removed home sections went

| Section | Now on |
|---|---|
| Contribution campaign | Contribute page, top. Same data and script, and the "not open yet" wording for cash-out is kept. |
| Interactive trip planner | Plan page (unchanged). The home page links to it. |
| Season wheel | Holidays page, as a static "four Oromo seasons" list (see the note below). |
| Gadaa simulator | Culture page, "Your life in Gadaa" (unchanged). |
| Music and video sections | Music page and Tours page (unchanged). |
| Install promotion | My Oromiyaa, in the offline card: one line, "Add to home screen", or "Installed on this phone". |

**Note on the seasons:** the wheel was a home-page-only widget. I moved its content (the same four seasons, months and "good now" places from the old data, nothing new) to the Holidays page as plain cards rather than rebuilding the wheel there. If you want the spinning wheel itself back on Holidays, that's a small follow-up.

## 5. Artwork optimisation

- **Own cached file:** the tree is now `assets/img/odaa-tree.svg` (137 KB, **18.3 KB gzipped**). It's in the offline core, so it downloads once and is not re-sent with every visit to the home page. The page inlines it, so the grow-in animation still works.
- **Whitespace trimmed:** 142.2 KB down to 139.9 KB.
- **No constant sway on phones:** the canopy used to sway forever. Each frame redraws a shape that has a noise filter on it, which costs battery on phones. Now:
  - Phones: no sway (the one-time grow-in stays).
  - Larger screens: the sway pauses whenever the tree is off screen.
  - "Reduce motion" setting: no animation at all, as before.
- **No jump while loading:** the tree's space is reserved, so nothing moves when it arrives (CLS 0).
- **Dark mode:** the sky is dimmed slightly.

## 6. Performance, before and after

Test setup:
- 360 px phone, 4× slower CPU, slow 4G and slow 3G.
- Service worker off, so every request is counted.
- Gzip on, as GitHub Pages serves it.
- "Before" is `review-phase-2`.

| Page | Network | Transferred KB | Requests | LCP ms | CLS |
|---|---|---|---|---|---|
| home | slow4g | 130 → 93 | 18 → 13 | 952 → 808 | 0 → 0 |
| directory | slow4g | 82 → 74 | 10 → 10 | 804 → 772 | 0 → 0 |
| search | slow4g | 114 → 105 | 18 → 18 | 856 → 832 | 0 → 0 |
| trust | slow4g | 185 → 185 | 16 → 16 | 788 → 764 | 0.008 → 0.008 |
| my | slow4g | 84 → 76 | 11 → 11 | 820 → 788 | 0 → 0 |
| words | slow4g | 77 → 69 | 9 → 9 | 820 → 764 | 0 → 0 |
| events | slow4g | 76 → 68 | 9 → 9 | 788 → 756 | 0 → 0 |
| contribute | slow4g | 196 → 199 | 19 → 21 | 1868 → 1992 | 0.008 → 0.008 |
| home | slow3g | 130 → 93 | 18 → 13 | 2908 → 2256 | 0 → 0 |
| directory | slow3g | 82 → 74 | 10 → 10 | 2404 → 2184 | 0 → 0 |
| search | slow3g | 114 → 105 | 18 → 18 | 2536 → 2380 | 0.017 → 0.017 |
| trust | slow3g | 185 → 185 | 16 → 16 | 2372 → 2152 | 0.008 → 0.008 |
| my | slow3g | 84 → 76 | 11 → 11 | 2384 → 2240 | 0 → 0 |
| words | slow3g | 77 → 69 | 9 → 9 | 2360 → 2208 | 0.008 → 0 |
| events | slow3g | 76 → 68 | 9 → 9 | 2364 → 2176 | 0.119 → 0 |
| contribute | slow3g | 196 → 199 | 19 → 21 | 5884 → 5944 | 0.008 → 0.008 |

**Reading it:**
- **Home on slow 3G:** 29% less data and 22% faster largest paint.
- **Every page:** about 8 KB less, from the smaller stylesheet.
- **Holidays:** layout shift fixed (0.119 → 0). Space is now reserved for the countdown and filters.
- **Contribute:** slightly heavier, because it now carries the campaign (2 more requests, +3 KB). Its slow-3G paint time is unchanged at about 5.9 s. The largest element there is the late-loading task list, not the campaign. That's worth a look in the next phase.

Lighthouse is not available in this sandbox, so these are Playwright measurements using the browser's own performance timings.

## 7. Tests and results

| Test | What | Result | Log |
|---|---|---|---|
| Page sweep | 26 pages × 360/390/768/1280: script errors, sideways scrolling | 0 errors, 0 overflow | `logs/sweep.txt` |
| Contrast | Every visible text on 33 pages, 360 px, light and dark | First run: 181 failures, almost all in the new dark mode. Final: **0** | `logs/contrast-first-run.txt`, `logs/contrast-final.txt` |
| Six languages | Home at 360 px in en, om, am, ar, zh, fr | All load, all under 3,200 px; 52 new strings drafted in each language | screenshots |
| Right-to-left | Arabic pages; Oromo and English text inside them | Direction correct; Oromo "?" and "." now land at the end of the line in Arabic pages | `logs/rtl.txt`, `screenshots/home-arabic-360.png` |
| Keyboard | Tab through home | Logical order: skip link, header, search, tiles, emergency calls. Every stop shows the focus ring. | `logs/home-offline-keyboard.txt` |
| Touch targets | Home links and buttons | None under 44 px | same log |
| Offline | Visit once, go offline | Home works offline (tree, emergency numbers, cities, phrase, holiday). Visited pages work. Unvisited pages show the offline page. Uncached data fails cleanly, never as HTML. Cache v69. | `logs/swtest.txt`, `logs/home-offline-keyboard.txt` |
| Existing features | Lessons, quiz, export/import, clear-all dialog, offline packs, search palette | All pass | `logs/inter.txt` |
| Search (35 queries, plus a blocked-data case) | Phase 2 negative tests | Same results as phase 2 | `logs/neg.txt` |
| Emergency data | Header, footer, cards, directory, trust page | One source everywhere, statuses unchanged | `logs/em.txt` |
| Slow connections | Section 6 | Faster or equal everywhere, except Contribute (explained above) | `logs/perf-*.jsonl`, `logs/perf-table.md` |

## 8. Things I chose not to do, and why

- **No full rewrite of the page layouts.** See section 2. It would touch every page at once and make this review much harder to check.
- **No new dependency** for tokens or a CSS build step. The site stays plain files with no build. The script I used to consolidate is kept under `docs/review/phase-3/tools/` for audit only; the site doesn't use it.
- **No new content** on the home page. Every line points at existing pages or sourced data.

## 9. Still waiting on you

- **Approval to merge** `review-phase-2` and then `review-phase-3` into main, and to deploy. Nothing has been merged or deployed.
- **The auditor's own negative-search test list.** I ran my own 35 queries; I'll run theirs too when I have it.
- **Native-speaker review** of the 52 new strings in each of the five languages. All are drafts and are labelled as drafts on the site.
- **Earlier open items:**
  - Whether to pause the daily upkeep task while the review branches are open.
  - The registrar lock.
  - The Cloudflare HTTPS step.
