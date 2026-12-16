"""Computed-style snapshot of every element on every page, for proving a stylesheet change changes nothing.
usage: snap.py out.json [css_override_path]
If css_override_path is given, the page's app.css is served from that file instead."""
import asyncio, sys, json, glob, os
from playwright.async_api import async_playwright
ROOT='/home/claude/oromia'
out=sys.argv[1]; override=sys.argv[2] if len(sys.argv)>2 else None
pages=sorted(os.path.basename(f)[:-5] for f in glob.glob(ROOT+'/*.html'))
pages=['' if p=='index' else p for p in pages if p not in ('review',)]
pages+=['city?c=jimma','place?p=bale-mountains','search?q=hospital%20jimma','directory?cat=health','words#lessons','words#quiz','plan?days=3']
JS=r"""(withPseudo)=>{ const out={}; const all=document.querySelectorAll('body *'); let i=0;
 const path=e=>{let p=[];for(let n=e;n&&n!==document.body;n=n.parentElement){let k=n.tagName.toLowerCase();if(n.id)k+='#'+n.id;else{const s=n.parentElement?[...n.parentElement.children].indexOf(n):0;k+=':'+s}p.unshift(k)}return p.join('>')};
 const h=s=>{let x=5381;for(let j=0;j<s.length;j++)x=((x<<5)+x+s.charCodeAt(j))|0;return x};
 for(const e of all){ if(e.closest('svg')&&e.tagName!=='svg') continue; const cs=getComputedStyle(e); let s=''; for(let j=0;j<cs.length;j++){const p=cs[j]; if(p.startsWith('--')||p.startsWith('transition')||p.startsWith('animation')) continue; s+=p+':'+cs.getPropertyValue(p)+';'}
   for(const ps of ['::before','::after']){const c2=getComputedStyle(e,ps); if(c2.content&&c2.content!=='none'&&c2.content!=='normal'){s+=ps;for(const p of ['content','display','position','width','height','background-color','color','top','left','border-top-width','opacity']) s+=p+':'+c2.getPropertyValue(p)+';'}}
   out[path(e)]=h(s); }
 return out; }"""
DETAIL=r"""(paths)=>{ const res={}; const all=document.querySelectorAll('body *');
 const path=e=>{let p=[];for(let n=e;n&&n!==document.body;n=n.parentElement){let k=n.tagName.toLowerCase();if(n.id)k+='#'+n.id;else{const s=n.parentElement?[...n.parentElement.children].indexOf(n):0;k+=':'+s}p.unshift(k)}return p.join('>')};
 const want=new Set(paths); for(const e of all){const k=path(e); if(!want.has(k)) continue; const cs=getComputedStyle(e); const o={}; for(let j=0;j<cs.length;j++){const p=cs[j]; if(p.startsWith('--')||p.startsWith('transition')||p.startsWith('animation')) continue; o[p]=cs.getPropertyValue(p)} o.__cls=e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className; res[k]=o} return res; }"""
async def run(detail_for=None):
    res={}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for sc in (['light','dark'] if detail_for is None else sorted({k.split('|')[0] for k in detail_for})):
          for w in ([360,1280] if detail_for is None else sorted({int(k.split('|')[1]) for k in detail_for})):
            c=await b.new_context(viewport={'width':w,'height':900},color_scheme=sc,service_workers='block',reduced_motion='reduce')
            await c.add_init_script("try{localStorage.setItem('oromia.grown','true');localStorage.setItem('oromia.fb.asked','true')}catch(e){}; Date.now=(()=>{const d=1797400000000;const s=performance.now();return ()=>d+(performance.now()-s)})();")
            if override:
                css=open(override).read()
                await c.route('**/assets/css/app.css*', lambda r: r.fulfill(status=200, content_type='text/css', body=css))
            pg=await c.new_page()
            for u in (pages if detail_for is None else [k.split('|',2)[2] for k in detail_for if k.startswith(f'{sc}|{w}|')]):
                key=f'{sc}|{w}|{u}'
                try:
                    await pg.goto('http://localhost:8767/'+u, timeout=30000); await pg.wait_for_timeout(900)
                    for y in range(0,30000,1500): await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(25)
                    await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(500)
                    if detail_for is not None:
                        if key in detail_for: res[key]=await pg.evaluate(DETAIL, detail_for[key])
                    else: res[key]=await pg.evaluate(JS, False)
                except Exception as e:
                    res[key]={'__error':str(e)[:100]}
            await c.close()
        await b.close()
    return res
if __name__=='__main__':
    det=json.load(open(sys.argv[3])) if len(sys.argv)>3 else None
    r=asyncio.run(run(det)); json.dump(r,open(out,'w')); print(len(r),'snapshots')
