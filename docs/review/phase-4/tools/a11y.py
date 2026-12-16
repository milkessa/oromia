"""Accessibility checks that need no extra tools: names, labels, headings, ids, focus, landmarks, targets."""
import asyncio, glob, os, json, sys
from playwright.async_api import async_playwright
pages=sorted(os.path.basename(f)[:-5] for f in glob.glob('/home/claude/oromia/*.html'))
pages=['' if p=='index' else p for p in pages]+['city?c=jimma','place?p=bale-mountains','search?q=jimma','words#lessons','words#quiz']
JS=r"""()=>{ const out=[]; const vis=e=>{const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'};
 const name=e=>{ if(e.getAttribute('aria-label')) return e.getAttribute('aria-label').trim(); const lb=e.getAttribute('aria-labelledby'); if(lb) return lb.split(' ').map(i=>(document.getElementById(i)||{}).textContent||'').join(' ').trim();
   if(e.labels&&e.labels.length) return [...e.labels].map(l=>l.textContent).join(' ').trim(); const t=(e.innerText||e.textContent||'').trim(); if(t) return t; const img=e.querySelector('img[alt]'); if(img) return img.alt; if(e.title) return e.title; if(e.placeholder) return e.placeholder; return ''; };
 const tag=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'');
 document.querySelectorAll('a[href],button,[role=button],[role=tab],[role=link],input:not([type=hidden]),select,textarea,[role=slider],[role=checkbox],[role=switch]').forEach(e=>{ if(!vis(e)||e.closest('[aria-hidden=true]')) return; if(!name(e)) out.push(['no-name',tag(e)]); });
 document.querySelectorAll('input:not([type=hidden]):not([type=button]):not([type=submit]),select,textarea').forEach(e=>{ if(!vis(e)) return; if(!(e.labels&&e.labels.length)&&!e.getAttribute('aria-label')&&!e.getAttribute('aria-labelledby')) out.push(['no-label',tag(e)]); });
 document.querySelectorAll('img').forEach(e=>{ if(!e.hasAttribute('alt')) out.push(['img-no-alt',tag(e)+' '+(e.src||'').slice(-40)]); });
 const ids={}; document.querySelectorAll('[id]').forEach(e=>{ ids[e.id]=(ids[e.id]||0)+1 }); Object.entries(ids).forEach(([k,v])=>{ if(v>1) out.push(['dup-id',k]) });
 document.querySelectorAll('[aria-controls],[aria-labelledby],[aria-describedby]').forEach(e=>{ ['aria-controls','aria-labelledby','aria-describedby'].forEach(a=>{ const v=e.getAttribute(a); if(v) v.split(' ').forEach(i=>{ if(i&&!document.getElementById(i)) out.push(['bad-ref',a+'='+i+' on '+tag(e)]) }) }) });
 let last=0; document.querySelectorAll('main h1,main h2,main h3,main h4,main h5').forEach(h=>{ if(!vis(h)) return; const l=+h.tagName[1]; if(last&&l>last+1) out.push(['heading-skip','h'+last+'→h'+l+' '+(h.textContent||'').trim().slice(0,30)]); last=l; });
 const h1=[...document.querySelectorAll('h1')].filter(vis).length; if(h1!==1) out.push(['h1-count',String(h1)]);
 if(!document.querySelector('main')) out.push(['no-main','']);
 document.querySelectorAll('[tabindex]').forEach(e=>{ if(+e.getAttribute('tabindex')>0) out.push(['tabindex>0',tag(e)]) });
 document.querySelectorAll('[role=button]:not(button),[role=tab]:not(button),[onclick]').forEach(e=>{ if(vis(e)&&e.tabIndex<0&&e.getAttribute('role')!=='tab') out.push(['not-focusable',tag(e)]) });
 document.querySelectorAll('a[href],button,input,select,[role=button],[role=tab]').forEach(e=>{ if(!vis(e)) return; const r=e.getBoundingClientRect(); if(r.width<24||r.height<24){ if(e.closest('p,li')&&e.tagName==='A') return; out.push(['small-target',tag(e)+' '+Math.round(r.width)+'x'+Math.round(r.height)]) } });
 document.querySelectorAll('svg:not([aria-hidden=true])').forEach(e=>{ if(vis(e)&&!e.closest('[aria-hidden=true]')&&!e.getAttribute('aria-label')&&!e.getAttribute('role')&&!e.querySelector('title')&&!e.closest('a,button,[role=button]')) out.push(['svg-unlabelled',tag(e)]) });
 return out; }"""
async def m():
    tot={}
    async with async_playwright() as p:
        b=await p.chromium.launch(); c=await b.new_context(viewport={'width':360,'height':800},service_workers='block'); pg=await c.new_page()
        for u in pages:
            try:
                await pg.goto('http://localhost:8767/'+u); await pg.wait_for_timeout(1000)
                for y in range(0,25000,1200): await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(25)
                await pg.wait_for_timeout(400)
                r=await pg.evaluate(JS)
            except Exception as e: print(u,'ERR',e); continue
            seen=set(); r2=[x for x in r if not (tuple(x) in seen or seen.add(tuple(x)))]
            for kind,what in r2: tot.setdefault(kind,[]).append((u or 'home')+': '+what)
        await b.close()
    for k,v in sorted(tot.items(), key=lambda x:-len(x[1])):
        print(f'== {k} ({len(v)})'); [print('  ',x) for x in v[:int(sys.argv[1]) if len(sys.argv)>1 else 12]]
    print('TOTAL', sum(len(v) for v in tot.values()))
asyncio.run(m())
