"""Tab through each page: every stop must be visible on screen and show a focus indicator."""
import asyncio, glob, os
from playwright.async_api import async_playwright
pages=sorted(os.path.basename(f)[:-5] for f in glob.glob('/home/claude/oromia/*.html'))
pages=['' if p=='index' else p for p in pages]+['city?c=jimma','place?p=bale-mountains','words#lessons']
JS="""()=>{const e=document.activeElement; if(!e||e===document.body) return null; const cs=getComputedStyle(e); const r=e.getBoundingClientRect();
 const ring=(cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>=2)||(cs.boxShadow&&cs.boxShadow!=='none');
 const tag=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.split(' ')[0]:'');
 const onscreen=r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
 let hidden=false; if(onscreen){ const x=Math.min(Math.max(r.left+r.width/2,1),innerWidth-1), y=Math.min(Math.max(r.top+r.height/2,1),innerHeight-1); const t=document.elementFromPoint(x,y); hidden=t&&!(e.contains(t)||t.contains(e))&&!!t.closest('.site-header,.tabbar'); }
 return [tag,(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,24),ring,onscreen&&!hidden,hidden]}"""
async def m():
    probs=[]; stops=0
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w in [360,1280]:
            c=await b.new_context(viewport={'width':w,'height':800},service_workers='block',reduced_motion='reduce'); pg=await c.new_page()
            for u in pages:
                await pg.goto('http://localhost:8767/'+u); await pg.wait_for_timeout(900)
                seen=set()
                for i in range(45):
                    await pg.keyboard.press('Tab'); await pg.wait_for_timeout(120)
                    r=await pg.evaluate(JS)
                    if not r: continue
                    stops+=1
                    if not r[2] or not r[3]:
                        k=(u,w,r[0])
                        if k not in seen: seen.add(k); probs.append(f"{w} {u or 'home'}: {r[0]} '{r[1]}' {'NO RING' if not r[2] else ''} {'UNDER HEADER/TAB BAR' if r[4] else ('OFF SCREEN' if not r[3] else '')}")
            await c.close()
        await b.close()
    print('stops checked', stops); print('problems', len(probs)); [print(' ',x) for x in probs[:60]]
asyncio.run(m())
