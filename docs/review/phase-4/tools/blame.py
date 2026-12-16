"""For each element that changed, find the rules whose removed !important flag could explain it."""
import asyncio, json, sys
from playwright.async_api import async_playwright
want=json.load(open('want.json')); cands=json.load(open('cands.json')); css=open(sys.argv[1]).read()
INH=['color','font','font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-align','text-transform','white-space','visibility','direction','cursor','list-style','word-break','overflow-wrap','text-decoration-color']
JS=r"""([paths,cands,INH])=>{ const path=e=>{let p=[];for(let n=e;n&&n!==document.body;n=n.parentElement){let k=n.tagName.toLowerCase();if(n.id)k+='#'+n.id;else{const s=n.parentElement?[...n.parentElement.children].indexOf(n):0;k+=':'+s}p.unshift(k)}return p.join('>')};
 const want=new Set(paths); const hit=new Set();
 const mm=c=>c.every(q=>{ if(q.startsWith('@media')) return matchMedia(q.slice(6).trim()).matches; return true; });
 const ok=(e,sel)=>sel.split(/,(?![^(]*\))/).some(s=>{ s=s.replace(/::?(before|after|placeholder|marker|selection|-webkit-[a-z-]+|-moz-[a-z-]+)(\([^)]*\))?/g,'').trim(); if(!s) return false; try{ return e.matches(s) }catch(y){ return false } });
 for(const e of document.querySelectorAll('body *')){ if(!want.has(path(e))) continue;
   cands.forEach(c=>{ if(!mm(c.ctx)) return;
     if(ok(e,c.sel)) c.props.forEach(p=>hit.add(c.i+'|'+p));
     else { const ip=c.props.filter(p=>INH.includes(p)); if(ip.length){ for(let a=e.parentElement;a;a=a.parentElement){ if(ok(a,c.sel)){ ip.forEach(p=>hit.add(c.i+'|'+p)); break; } } } } });
   // pseudo elements: rules for ::before/::after
 }
 return [...hit]; }"""
async def m():
    hit=set()
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for key,paths in want.items():
            sc,w,u=key.split('|',2)
            c=await b.new_context(viewport={'width':int(w),'height':900},color_scheme=sc,service_workers='block',reduced_motion='reduce')
            await c.add_init_script("try{localStorage.setItem('oromia.grown','true');localStorage.setItem('oromia.fb.asked','true')}catch(e){}")
            await c.route('**/assets/css/app.css*', lambda r: r.fulfill(status=200, content_type='text/css', body=css))
            pg=await c.new_page()
            try:
                await pg.goto('http://localhost:8767/'+u, timeout=30000); await pg.wait_for_timeout(900)
                for y in range(0,30000,1500): await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(25)
                await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(400)
                for h in await pg.evaluate(JS,[paths,cands,INH]): hit.add(h)
            except Exception as e: print('err',key,e)
            await c.close()
        await b.close()
    out=[[int(h.split('|',1)[0]),h.split('|',1)[1]] for h in hit]
    json.dump(out,open('blame.json','w')); print(len(out))
asyncio.run(m())
