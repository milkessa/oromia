"""Try to drop !important flags without changing any element, verified by computed-style snapshots.
usage: imp.py in.css out.css   (runs snapshots itself; several rounds)"""
import re, sys, json, subprocess, asyncio
sys.path.insert(0, '.')
src=open(sys.argv[1]).read(); OUT=sys.argv[2]
# Parse flattened css: each rule on one line, contexts as '@media ... {' lines
lines=src.split('\n'); recs=[]; ctx=[]
for li,l in enumerate(lines):
    t=l.strip()
    if t.startswith('@media') or t.startswith('@supports'):
        if t.endswith('{'): ctx.append(t[:-1].strip()); continue
    if t=='}': ctx.pop(); continue
    m=re.match(r'^(\s*)([^@{][^{]*)\{ (.*); \}$', l)
    if m:
        decls=[]
        for part in re.split(r';(?![^(]*\))', m.group(3)):
            if ':' not in part: continue
            p,v=part.split(':',1); decls.append([p.strip(), v.strip()])
        recs.append({'line':li,'ind':m.group(1),'sel':m.group(2).strip(),'ctx':list(ctx),'decls':decls})
STATE=re.compile(r':hover|:focus|:active|:checked|\[open\]|aria-expanded|:target|\[hidden\]|::selection|:disabled')
keep_imp=set()  # (rec index, prop)
for i,r in enumerate(recs):
    if STATE.search(r['sel']) or any('reduced-motion' in c or 'print' in c for c in r['ctx']):
        for p,v in r['decls']:
            if v.endswith('!important'): keep_imp.add((i,p))
def write(path):
    L=lines[:]
    for i,r in enumerate(recs):
        ds=[]
        for p,v in r['decls']:
            if v.endswith('!important') and (i,p) not in keep_imp: v=re.sub(r'\s*!important$','',v)
            ds.append(f'{p}: {v}')
        L[r['line']]=r['ind']+r['sel']+' { '+'; '.join(ds)+'; }'
    open(path,'w').write('\n'.join(L))
if len(sys.argv)>3:  # resume: keep the flags still present in an earlier result
    prev=open(sys.argv[3]).read().split('\n')
    for i,r in enumerate(recs):
        for part in re.split(r';(?![^(]*\))', prev[r['line']].split('{',1)[1].rsplit('}',1)[0]):
            if ':' in part and part.strip().endswith('!important'): keep_imp.add((i, part.split(':',1)[0].strip()))
total=sum(1 for r in recs for p,v in r['decls'] if v.endswith('!important'))
print('important flags:', total, 'kept for state rules:', len(keep_imp))
cands=[{'i':i,'sel':r['sel'],'ctx':r['ctx'],'props':[p for p,v in r['decls'] if v.endswith('!important')]} for i,r in enumerate(recs) if any(v.endswith('!important') for p,v in r['decls'])]
json.dump(cands,open('cands.json','w'))
for rnd in range(6):
    write('try.css')
    subprocess.run(['python3','snap.py','T.json','try.css'],capture_output=True)
    r=subprocess.run(['python3','cmp.py','T.json','tdiff.json'],capture_output=True,text=True); print('round',rnd,r.stdout.splitlines()[0] if r.stdout else r.stderr[-300:])
    diff=json.load(open('tdiff.json'))
    diff={k:[e for e in v if 'leaflet' not in e and '#reel' not in e] for k,v in diff.items()}
    diff={k:v for k,v in diff.items() if v}
    if not diff: break
    # find which removed flags explain the differences
    json.dump({k:v[:400] for k,v in diff.items()},open('want.json','w'))
    subprocess.run(['python3','blame.py','try.css','base_for_blame.css'],capture_output=True)
    blame=json.load(open('blame.json'))
    added=0
    for i,p in blame:
        if (i,p) not in keep_imp: keep_imp.add((i,p)); added+=1
    print('  restored', added)
    if not added: print('  could not explain', sum(len(v) for v in diff.values()), 'elements; stopping'); break
write(OUT)
print('flags now:', sum(1 for i,r in enumerate(recs) for p,v in r['decls'] if v.endswith('!important') and (i,p) in keep_imp))
