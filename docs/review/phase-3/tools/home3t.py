import asyncio
from playwright.async_api import async_playwright
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':360,'height':780}); pg=await c.new_page()
        errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8767/'); await pg.wait_for_timeout(2500)
        await pg.reload(); await pg.wait_for_timeout(1500)
        await c.set_offline(True)
        await pg.reload(); await pg.wait_for_timeout(1500)
        for y in range(0,4000,500): await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(80)
        await pg.wait_for_timeout(800)
        r=await pg.evaluate("""()=>({tree:!!document.querySelector('#tree-slot svg'), em:document.querySelectorAll('[data-emergency-cards] .emergency').length,
          phrase:(document.querySelector('.pt-om')||{}).textContent||'', cities:document.querySelectorAll('#home-cities li').length, holiday:document.getElementById('next-holiday').textContent, h:document.documentElement.scrollHeight})""")
        print('offline home after one visit:', r)
        await c.set_offline(False)
        # keyboard: first focusable items
        await pg.goto('http://localhost:8767/'); await pg.wait_for_timeout(800)
        seq=[]
        for i in range(14):
            await pg.keyboard.press('Tab')
            seq.append(await pg.evaluate("""()=>{const e=document.activeElement; const cs=getComputedStyle(e); return (e.getAttribute('aria-label')||e.textContent.trim()).slice(0,28)+(cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>=2?' [ring]':' [NO RING]')}"""))
        print('tab order:', seq)
        # targets under 44px on home
        small=await pg.evaluate("""()=>[...document.querySelectorAll('main a, main button, .site-header a, .site-header button')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return [e.textContent.trim().slice(0,20)||e.getAttribute('aria-label'),Math.round(r.width),Math.round(r.height)]}).filter(x=>x[2]<44&&x[1]<44)""")
        print('small targets:', small)
        print('errors', errs)
        await b.close()
asyncio.run(m())
