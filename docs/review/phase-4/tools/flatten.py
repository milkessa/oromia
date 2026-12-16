"""Flatten app.css without changing what any element looks like.
1. Drop declarations that a later rule with the same selector (same or wider @media) always overrides.
2. Merge rules with the same selector and @media into the later one when nothing in between touches those properties.
3. Drop rules left empty.
usage: flatten.py in.css out.css"""
import re, sys
src=open(sys.argv[1]).read()
def strip_comments(s): return re.sub(r'/\*.*?\*/', '', s, flags=re.S)
# keep the leading header comment of the file
header=re.match(r'\s*(/\*.*?\*/)', src, re.S); header=header.group(1)+'\n' if header else ''
s=strip_comments(src)
items=[]  # ('rule', ctx tuple, selector, [ [prop,val,imp] ]) or ('raw', ctx, text)
def parse(text, ctx):
    i=0; n=len(text)
    while i<n:
        j=text.find('{',i)
        if j<0: break
        pre=re.sub(r'\s+',' ',text[i:j]).strip()
        d=1; k=j+1
        while k<n and d:
            if text[k]=='{': d+=1
            elif text[k]=='}': d-=1
            k+=1
        body=text[j+1:k-1]
        if pre.startswith('@media') or pre.startswith('@supports'): parse(body, ctx+(pre,))
        elif pre.startswith('@'): items.append(['raw', ctx, pre+' {'+re.sub(r'\s+',' ',body).strip()+'}'])
        else:
            decls=[]
            for part in re.split(r';(?![^(]*\))', body):
                if ':' not in part: continue
                p,v=part.split(':',1); p=p.strip(); v=re.sub(r'\s+',' ',v).strip()
                if not p: continue
                imp=bool(re.search(r'!\s*important\s*$', v)); v=re.sub(r'\s*!\s*important\s*$','',v)
                decls.append([p,v,imp])
            sel=', '.join(x.strip() for x in re.split(r',(?![^(]*\))', pre))
            items.append(['rule', ctx, sel, decls])
        i=k
parse(s, ())
SH={'background':['background-color','background-image','background-position','background-size','background-repeat','background-attachment','background-origin','background-clip'],
 'margin':['margin-top','margin-right','margin-bottom','margin-left','margin-inline','margin-block','margin-inline-start','margin-inline-end','margin-block-start','margin-block-end'],
 'padding':['padding-top','padding-right','padding-bottom','padding-left','padding-inline','padding-block','padding-inline-start','padding-inline-end','padding-block-start','padding-block-end'],
 'font':['font-family','font-size','font-weight','font-style','line-height','font-variant','font-stretch'],
 'border':['border-width','border-style','border-color']+[f'border-{s}-{t}' for s in ['top','right','bottom','left'] for t in ['width','style','color']]+[f'border-{s}' for s in ['top','right','bottom','left']],
 'border-width':[f'border-{s}-width' for s in ['top','right','bottom','left']],'border-color':[f'border-{s}-color' for s in ['top','right','bottom','left']],'border-style':[f'border-{s}-style' for s in ['top','right','bottom','left']],
 'outline':['outline-width','outline-style','outline-color'],'flex':['flex-grow','flex-shrink','flex-basis'],'gap':['row-gap','column-gap'],
 'overflow':['overflow-x','overflow-y'],'inset':['top','right','bottom','left'],'list-style':['list-style-type','list-style-position','list-style-image'],
 'grid-template':['grid-template-columns','grid-template-rows','grid-template-areas'],'place-items':['align-items','justify-items'],'text-decoration':['text-decoration-line','text-decoration-color','text-decoration-style','text-decoration-thickness']}
for k,v in list(SH.items()):
    for b in ['top','right','bottom','left']:
        if k=='border': SH[f'border-{b}']=[f'border-{b}-width',f'border-{b}-style',f'border-{b}-color']
def covers(later, earlier):  # does setting `later` fully replace `earlier`?
    return later==earlier or earlier in SH.get(later,[])
def related(a,b):
    return a==b or a in SH.get(b,[]) or b in SH.get(a,[]) or any(a in v and b in v for v in SH.values()) or a.split('-')[0]==b.split('-')[0] and a.split('-')[0] in ('margin','padding','border','background','font','flex','grid','overflow','outline','inset','text','list')
rules=[it for it in items]
stat={'dropped_decls':0,'merged_rules':0,'empty':0}
# 1. dead declarations
for i,r in enumerate(rules):
    if r[0]!='rule': continue
    keep=[]
    for d in r[3]:
        dead=False
        for r2 in rules[i+1:]:
            if r2[0]!='rule' or r2[2]!=r[2]: continue
            if not (r2[1]==() or r2[1]==r[1]): continue
            if any(covers(d2[0],d[0]) and (d2[2] or not d[2]) for d2 in r2[3]): dead=True; break
        # also a later declaration in the same rule
        if not dead:
            idx=r[3].index(d)
            if any(covers(d2[0],d[0]) and (d2[2] or not d[2]) for d2 in r[3][idx+1:]): dead=True
        if dead: stat['dropped_decls']+=1
        else: keep.append(d)
    r[3]=keep
# 2. merge same selector + same context
i=0
while i<len(rules):
    r=rules[i]
    if r[0]=='rule' and r[3]:
        for j in range(i+1,len(rules)):
            r2=rules[j]
            if r2[0]=='rule' and r2[2]==r[2] and r2[1]==r[1]:
                between=rules[i+1:j]
                props=[d[0] for d in r[3]]
                clash=any(b[0]=='rule' and any(related(p,d[0]) for p in props for d in b[3]) for b in between)
                if not clash:
                    r2[3]=r[3]+r2[3]; r[3]=[]; stat['merged_rules']+=1
                break
    i+=1
out=[]; prev=()
def close(n): return ['  '*(k)+'}' for k in range(n-1,-1,-1)]
for r in rules:
    if r[0]=='rule' and not r[3]: stat['empty']+=1; continue
    ctx=r[1]
    # common prefix
    c=0
    while c<len(prev) and c<len(ctx) and prev[c]==ctx[c]: c+=1
    for k in range(len(prev)-1,c-1,-1): out.append('  '*k+'}')
    for k in range(c,len(ctx)): out.append('  '*k+ctx[k]+' {')
    ind='  '*len(ctx)
    if r[0]=='raw': out.append(ind+r[2])
    else: out.append(ind+r[2]+' { '+'; '.join(f"{p}: {v}{' !important' if imp else ''}" for p,v,imp in r[3])+'; }')
    prev=ctx
for k in range(len(prev)-1,-1,-1): out.append('  '*k+'}')
open(sys.argv[2],'w').write(header+'\n'.join(out)+'\n')
print(stat, 'rules in', sum(1 for r in items if r[0]=='rule'), 'out', sum(1 for r in rules if r[0]=='rule' and r[3]))
