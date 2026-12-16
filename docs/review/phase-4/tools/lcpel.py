import asyncio, sys
from playwright.async_api import async_playwright
OBS="""window.__l=[];new PerformanceObserver(l=>{for(const e of l.getEntries()){const n=e.element;window.__l.push([Math.round(e.startTime),e.size,n?(n.tagName+'.'+n.className+'#'+n.id+' '+(n.textContent||'').trim().slice(0,50)):e.url])}}).observe({type:'largest-contentful-paint',buffered:true});"""
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':360,'height':740},device_scale_factor=2,is_mobile=True,service_workers='block')
        pg=await c.new_page(); cdp=await c.new_cdp_session(pg)
        await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':400,'downloadThroughput':50000,'uploadThroughput':50000})
        await cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
        reqs=[]; pg.on('requestfinished', lambda r: reqs.append(r))
        await pg.add_init_script(OBS); t0=__import__('time').time(); await pg.goto('http://localhost:8767/'+sys.argv[1],timeout=120000); await pg.wait_for_timeout(5000)
        for x in await pg.evaluate('window.__l'): print('LCP',x)
        for r in reqs:
            t=r.timing; print(round(t['responseEnd']) if t['responseEnd']>0 else '-', r.resource_type, r.url[-60:])
        await b.close()
asyncio.run(m())
