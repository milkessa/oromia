import asyncio
from playwright.async_api import async_playwright
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w,sc,lang in [(360,'light','en'),(1280,'dark','en'),(360,'light','fr'),(360,'dark','ar')]:
            c=await b.new_context(viewport={'width':w,'height':800},color_scheme=sc,service_workers='block'); pg=await c.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
            await pg.goto('http://localhost:8767/about'); await pg.evaluate(f"localStorage.setItem('oromia.lang',JSON.stringify('{lang}'))")
            await pg.goto('http://localhost:8767/events'); await pg.wait_for_timeout(1500)
            sec=pg.locator('.seasons-sec'); await sec.scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
            await sec.screenshot(path=f'wheel-{w}-{sc}-{lang}.png')
            st=await pg.evaluate("[...document.querySelectorAll('.season-card')].map(c=>c.id+(c.hidden?':hid':':SHOW'))")
            # keyboard
            await pg.focus('.arc.on'); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(100)
            st2=await pg.evaluate("[document.activeElement.id, [...document.querySelectorAll('.season-card')].filter(c=>!c.hidden).map(c=>c.id), document.querySelector('.arc-months').textContent]")
            print(w,sc,lang,st,st2,errs)
            await c.close()
        await b.close()
asyncio.run(m())
