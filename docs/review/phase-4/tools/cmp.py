import json, sys
a=json.load(open('A.json')); a2=json.load(open('A2.json')); b=json.load(open(sys.argv[1]))
noise={(k,e) for k in a for e,h in a[k].items() if a2.get(k,{}).get(e)!=h}
diff={}
for k in a:
    if '__error' in a[k] or '__error' in b.get(k,{}): print('error',k); continue
    for e,h in a[k].items():
        if (k,e) in noise: continue
        if b[k].get(e)!=h: diff.setdefault(k,[]).append(e)
n=sum(len(v) for v in diff.values()); print('differing elements:', n, 'in', len(diff), 'page views')
json.dump(diff,open(sys.argv[2] if len(sys.argv)>2 else 'diff.json','w'))
for k,v in list(diff.items())[:8]: print(k, len(v), v[:2])
