#!/usr/bin/env python3
"""Bump the site version after changing any page, style, script or data file.

Raises VERSION in sw.js (oromia-v69 -> oromia-v70) and writes the same number into every
<script src="assets/js/...?v=N"> and <link href="assets/css/app.css?v=N"> in the pages.
Why: browsers may keep a file for 10 minutes. Without a new ?v= a phone can mix a new page
with an old shared script, and parts of the page stay empty.

Run from the repo root:  python3 scripts/bump-version.py
"""
import glob, re, sys
sw = open('sw.js', encoding='utf-8').read()
m = re.search(r"const VERSION = 'oromia-v(\d+)';", sw)
if not m: sys.exit('VERSION not found in sw.js')
n = int(m.group(1)) + (0 if '--same' in sys.argv else 1)
open('sw.js', 'w', encoding='utf-8').write(sw.replace(m.group(0), f"const VERSION = 'oromia-v{n}';"))
pat = re.compile(r'((?:src|href)="assets/(?:js|css)/[^"?]+\.(?:js|css))(?:\?v=\d+)?"')
changed = 0
for f in sorted(glob.glob('*.html')):
    s = open(f, encoding='utf-8').read()
    t = pat.sub(lambda k: f'{k.group(1)}?v={n}"', s)
    if t != s: open(f, 'w', encoding='utf-8').write(t); changed += 1
print(f'oromia-v{n}: sw.js and {changed} pages updated')
