import asyncio, json, sys
from playwright.async_api import async_playwright
PROFILES={'slow4g':dict(latency=150,down=1.6e6/8,up=750e3/8,cpu=4),'slow3g':dict(latency=400,down=400e3/8,up=400e3/8,cpu=4)}
PAGES=sys.argv[1].split(',') if len(sys.argv)>1 else ['','search','words','my','trust','directory']
OBS="""window.__m={cls:0,lcp:0};new PerformanceObserver(l=>{for(const e of l.getEntries()){if(!e.hadRecentInput)window.__m.cls+=e.value}}).observe({type:'layout-shift',buffered:true});
new PerformanceObserver(l=>{const e=l.getEntries();window.__m.lcp=e[e.length-1].startTime}).observe({type:'largest-contentful-paint',buffered:true});"""
async def run(pw,page,prof):
    b=await pw.chromium.launch(); c=await b.new_context(viewport={'width':360,'height':740},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers='block')
    pg=await c.new_page(); cdp=await c.new_cdp_session(pg)
    p=PROFILES[prof]
    await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':p['latency'],'downloadThroughput':p['down'],'uploadThroughput':p['up']})
    await cdp.send('Emulation.setCPUThrottlingRate',{'rate':p['cpu']})
    tot={'bytes':0,'n':0,'byType':{}}
    def fin(e):
        tot['bytes']+=e['encodedDataLength']; tot['n']+=1
    reqs={}
    cdp.on('Network.responseReceived',lambda e:reqs.__setitem__(e['requestId'],e['type']))
    def done(e):
        fin(e); t=reqs.get(e['requestId'],'?'); tot['byType'][t]=tot['byType'].get(t,0)+e['encodedDataLength']
    cdp.on('Network.loadingFinished',done)
    await pg.add_init_script(OBS)
    await pg.goto('http://localhost:'+__import__('os').environ.get('PORT','8767')+'/'+page,wait_until='load',timeout=120000)
    await pg.wait_for_timeout(3000)
    m=await pg.evaluate("({...window.__m, fcp:(performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime, load:performance.timing.loadEventEnd-performance.timing.navigationStart})")
    await b.close()
    return {'page':page or 'home','prof':prof,'fcp':round(m['fcp'] or 0),'lcp':round(m['lcp']),'cls':round(m['cls'],3),'load':m['load'],'kb':round(tot['bytes']/1024),'req':tot['n'],'types':{k:round(v/1024) for k,v in tot['byType'].items()}}
async def main():
    async with async_playwright() as pw:
        for prof in ['slow4g','slow3g']:
            for pg in PAGES:
                print(json.dumps(await run(pw,pg,prof)))
asyncio.run(main())
