import asyncio, sys, glob, os
from playwright.async_api import async_playwright
PAGES=['']+sorted(os.path.basename(f)[:-5] for f in glob.glob('/home/claude/oromia/*.html') if not f.endswith('index.html'))+['search?q=hospital','city?c=jimma','place?p=bale-mountains','directory?cat=emergency']
JS = r"""
() => {
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({r, g, b}) => { const f = c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const blend = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  function bgOf(el) {
    const layers = [];
    for (let n = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return null;   // gradient or picture: skip
      const c = parse(cs.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
    }
    let out = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) out = blend(layers[i], out);
    return out;
  }
  const bad = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const t = walker.currentNode; if (!t.textContent.trim()) continue;
    const el = t.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
    if (el.closest('[aria-hidden="true"], .hero, .skies, svg, .sr-only, details.more:not([open]) .more-menu')) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || +cs.opacity < .1) continue;
    const fg = parse(cs.color), bg = bgOf(el); if (!fg || !bg) continue;
    const L1 = lum(blend(fg, bg)), L2 = lum(bg), ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
    const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
    const need = (size >= 24 || (bold && size >= 18.66)) ? 3 : 4.5;
    if (ratio < need) bad.push([ratio.toFixed(2), need, el.tagName.toLowerCase() + '.' + (el.className || '').toString().split(' ')[0], t.textContent.trim().slice(0, 40), cs.color, 'on', `rgb(${bg.r|0},${bg.g|0},${bg.b|0})`]);
  }
  return bad;
}
"""
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(); tot=0
        for sc in ['light','dark']:
            c=await b.new_context(viewport={'width':360,'height':800},color_scheme=sc,service_workers='block'); pg=await c.new_page()
            for u in PAGES:
                try:
                    await pg.goto('http://localhost:8767/'+u); await pg.wait_for_timeout(500)
                    for y in range(0,25000,800):
                        await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(30)
                    await pg.wait_for_timeout(400)
                    bad=await pg.evaluate(JS)
                except Exception as e:
                    print(sc,u,'ERR',str(e)[:80]); continue
                tot+=len(bad)
                for x in bad[:6]: print(sc, u or 'home', x)
                if len(bad)>6: print(sc,u,'...',len(bad))
            await c.close()
        print('TOTAL',tot)
asyncio.run(m())
