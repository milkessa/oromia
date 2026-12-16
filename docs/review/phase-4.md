# Phase 4 review: layouts, accessibility, a faster Contribute page, the season wheel

Branch: `review-phase-4` (built on the live site, `main`). **Not merged, not deployed.** It waits for your approval.

Screenshots: `docs/review/phase-4/screenshots/`. Logs: `docs/review/phase-4/logs/`. The tools that did and checked the work: `docs/review/phase-4/tools/`.

## 1. Summary

| Part | Result |
|---|---|
| Rebuild page layouts | The stylesheet is cleaned and laid out in four labelled sections. It renders every page exactly as before, which was tested on about 62,400 elements. 643 overridden declarations and 141 empty rules are gone, and `!important` flags fell from 368 to 190. |
| Accessibility pass | Problems found by the checks: 18 page issues and 54 keyboard issues before, 0 real ones after. The biggest fix: on phones, the element you tab to no longer hides under the bottom tab bar. |
| Faster Contribute page | On slow 3G the heading shows at **2.4 s instead of 5.9 s**, and the page downloads **100 KB instead of 199 KB** before it's usable. |
| Season wheel | It's back, on the Holidays page. It works with touch, mouse and keyboard, in all six languages and in dark mode. |

## 2. Rebuilding the page layouts

The stylesheet had grown in layers: the first version, a "calm" restyle, the app restyle, then the phase 3 design system on top. Each layer overrode the one before, often with `!important`. Phase 3 made all the colours come from one place, but the old layers were still in the file.

**What changed:**
- **Overridden declarations removed:** 643 declarations that a later rule for the same thing always replaced.
- **Duplicates and empties removed:** rules written twice for the same selector were merged, and 141 rules left empty were deleted.
- **`!important` cut by half:** 368 → 190. A flag stayed only where removing it changed something. Flags on hover, focus, pressed and hidden states, printing and reduced motion were left alone.
- **Readable layout:** one declaration per line, and four labelled sections:
  1. Design tokens.
  2. Page layouts.
  3. Shared components.
  4. Later additions.
- **Editing notes at the top of the file:**
  - Use the tokens.
  - Add new styles at the end.
  - Avoid `!important`.
  - Run the version script after editing.

**How I know nothing changed.** I recorded the computed style of every element (every property, plus `::before` and `::after`) on 33 page views. That was done at phone and laptop width, in light and dark mode, before and after each step, for about 62,400 elements in all. The only differences were things that change by themselves: map tiles still loading, the live countdown and video thumbnails. I confirmed that by running the old stylesheet twice. Details: `logs/stylesheet-equivalence.txt`.

| | Before | After |
|---|---|---|
| Size | 182.1 KB (32.7 KB gzipped) | 173.9 KB (31.0 KB gzipped) |
| Rules | 1,878 | 1,779 (including the new wheel and accessibility rules) |
| `!important` | 368 | 190 |

**Honest limit.** The page-layout section still keeps the order the rules were first written in. Moving rules into page-by-page groups could change which rule wins wherever two rules tie, so I didn't reorder them. The equivalence test makes that safe to do later, one page at a time.

## 3. Accessibility pass

Two new checks ran on every page:
- **Page check** (`tools/a11y.py`): accessible names, form labels, image text, duplicate ids, broken references, heading order, one `h1` per page, landmarks, tap-target size.
- **Keyboard walk** (`tools/focus.py`): 45 Tab presses on each of 30 pages at 360 and 1280 px, 2,668 stops in all. Every stop must show a focus ring and stay visible, not hidden under the header or the tab bar.

| Found | Fix |
|---|---|
| On phones, 50 tab stops landed under the fixed bottom tab bar (WCAG 2.4.11) | The page now scrolls with room for the header and the tab bar |
| Date fields (Tools, Coming home) showed no focus ring | Focus ring added |
| Checkboxes were 16–22 px | Now 24 px, in the brand colour |
| "All cities" link was 22 px tall | Now 44 px |
| Headings skipped a level on Irreecha, Travel and Review | Fixed (h1 → h2) |
| Map and Tours: Leaflet's flag image had no text, and the zone outlines were read out as an unnamed picture | Flag removed from the credit; outlines hidden from screen readers (the zones are listed in text) |
| Map credit links were 15 px tall | Taller tap area |

**Results:**
- Page check: 18 issues before. After, 2 remain, both on the same element: a hidden file field on My Oromiyaa that the "Import" button opens. It's correctly hidden from screen readers.
- Keyboard walk: 54 problems before, 0 real ones after. The checker still flagged the two date fields because of how it times keypresses, but a direct test shows the ring. Logs: `logs/a11y-*.txt` and `logs/focus-*.txt`.
- Contrast: 0 failures on 33 pages, in light and dark (`logs/contrast.txt`).

**Not done:** a test with a real screen reader (TalkBack or VoiceOver). That needs a person with a phone.

## 4. Faster Contribute page

**Cause:**
- The whole page, including its heading, was drawn by script only after 10 files had loaded. Five of those were the complete translation files for five languages (about 280 KB), loaded just to count the draft translations.
- On slow 3G, visitors saw "Loading…" for about 6 seconds.

**Fix:**
- The heading, intro and buttons are now in the page itself, so they show at once.
- The rest is drawn as soon as the small data files arrive.
- The translation count shows "…" and fills in once the page is idle.

| Slow 3G, 360 px | Before | After |
|---|---|---|
| Heading visible | 5.9 s | 2.4 s |
| Data before usable | 199 KB, 21 requests | 100 KB, 16 requests |
| Layout shift | 0.008 | 0 |

Screenshot: `screenshots/contribute-at-3s-slow3g-before-after.png`. It shows the page 3 seconds after opening: before, still "Loading…"; after, the full heading.

## 5. The season wheel

- **Where it lives:** on Holidays, beside the four season cards from phase 3. Tapping a quarter shows that season's card.
- **Uses the original seasons:** same months, text and "good now" places as before. No new facts.
- **The current season:** chosen first and marked "Now", with a dot.
- **Keyboard:** Tab to the wheel; the arrow keys move between seasons, reversed in Arabic; Home and End jump to the first and last season.
- **Screen readers:** it works as tabs, so each season reads as "Bona, Dec – Feb, Now", and its card is the panel.
- **Without JavaScript:** the four cards show as a plain list.
- **Look:** uses the design colours: deep forest quarters, terracotta for the chosen one. In dark mode the quarters are lifted so they stand out from the page.
- **Languages:** month names and "Now" follow the chosen language. "Now" has draft translations in all five other languages.

Screenshots: `screenshots/season-wheel-*.png` (phone in light, French, Arabic in dark; laptop in dark).

## 6. Performance (slow connections, 360 px, 4× slower CPU)

| Page | Network | Transferred KB | Requests | LCP ms | CLS |
|---|---|---|---|---|---|
| home | slow4g | 93 → 92 | 13 → 13 | 788 → 776 | 0 → 0 |
| contribute | slow4g | 199 → 198 | 21 → 21 | 1916 → 800 | 0.008 → 0 |
| events | slow4g | 69 → 70 | 9 → 10 | 744 → 784 | 0 → 0 |
| directory | slow4g | 74 → 73 | 10 → 10 | 752 → 760 | 0 → 0 |
| apps | slow4g | 73 → 72 | 9 → 9 | 1140 → 1168 | 0 → 0 |
| coming-home | slow4g | 89 → 87 | 12 → 12 | 1108 → 1088 | 0 → 0 |
| map | slow4g | 249 → 248 | 95 → 95 | 788 → 776 | 0.068 → 0.068 |
| culture | slow4g | 69 → 67 | 8 → 8 | 800 → 876 | 0 → 0 |
| home | slow3g | 93 → 92 | 13 → 13 | 2296 → 2296 | 0 → 0 |
| contribute | slow3g | 199 → 100 | 21 → 16 | 5904 → 2376 | 0.008 → 0 |
| events | slow3g | 69 → 70 | 9 → 10 | 2164 → 2196 | 0 → 0 |
| directory | slow3g | 74 → 73 | 10 → 10 | 2140 → 2140 | 0 → 0 |
| apps | slow3g | 73 → 72 | 9 → 9 | 3008 → 3000 | 0.008 → 0.008 |
| coming-home | slow3g | 89 → 87 | 12 → 12 | 3124 → 3136 | 0.008 → 0.008 |
| map | slow3g | 121 → 124 | 33 → 33 | 2268 → 2276 | 0.074 → 0.074 |
| culture | slow3g | 69 → 67 | 8 → 8 | 2272 → 2268 | 0 → 0 |

**Reading it:**
- **Contribute:** the big change. On slow 4G its page counts 198 KB because the translation files still arrive once the page is idle; they no longer hold up the page.
- **Holidays:** one more small script (the wheel, about 3 KB).
- **Other pages:** within run-to-run variation, with the stylesheet about 1.7 KB smaller gzipped.
- **Map:** its small layout shift (0.07, under the 0.1 "good" line) was there before; it comes from the map library and is left for later.

## 7. Regression tests

| Test | Result | Log |
|---|---|---|
| 26 pages × 4 widths: script errors, sideways scrolling | none | `logs/sweep.txt` |
| Lessons, quiz, export/import, dialog, offline packs, search palette | pass | `logs/inter.txt` |
| Offline (cache v73) | pass | `logs/swtest.txt` |
| 35 search queries plus missing-data case | same results as phase 3 | `logs/neg.txt` |
| Emergency numbers everywhere | unchanged | `logs/em.txt` |
| Arabic right-to-left pages | pass | `logs/rtl.txt` |
| Home offline, keyboard order, tap sizes | pass | `logs/home3t.txt` |
| Season wheel: light, dark, French, Arabic, keyboard | pass | `logs/wheel.txt` |
| Contrast, 33 pages, light and dark | 0 failures | `logs/contrast.txt` |

## 8. Waiting on you

- **Approval to merge `review-phase-4` into the live site.**
- **Still open from before:**
  - Native-speaker review of the draft translations.
  - A real screen-reader test.
  - The auditor's own list of search tests.
  - Whether the daily upkeep task should run `scripts/bump-version.py`. Its saved instructions still say to raise only the cache number by hand.
