"""Tiny CSS parser: splits a stylesheet into top-level blocks, and @media/@supports into inner rules."""
import re
def strip_comments(s):
    return re.sub(r'/\*.*?\*/', '', s, flags=re.S)
def blocks(s):
    """Yield (prelude, body) for each top-level block. body is the text inside braces."""
    i=0; n=len(s); out=[]
    while i<n:
        j=s.find('{',i)
        if j<0: break
        pre=s[i:j].strip()
        depth=1; k=j+1
        while k<n and depth:
            c=s[k]
            if c=='{': depth+=1
            elif c=='}': depth-=1
            k+=1
        out.append((pre,s[j+1:k-1]))
        i=k
    return out
def decls(body):
    out=[]
    for part in re.split(r';(?![^(]*\))', body):
        if ':' in part:
            p,v=part.split(':',1); p=p.strip(); v=v.strip()
            if p: out.append((p,v))
    return out
