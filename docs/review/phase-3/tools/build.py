"""Build the consolidated stylesheet: tokens, then the kept layout rules (dead selectors dropped, colours mapped to tokens), then components."""
import re, glob, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from cssparse import strip_comments, blocks, decls
ROOT='/home/claude/oromia'; S=os.path.dirname(__file__)
src=open(ROOT+'/assets/css/app.css').read() if len(sys.argv)<2 else open(sys.argv[1]).read()
# Words that appear anywhere in markup or scripts
words=set()
for f in glob.glob(ROOT+'/*.html')+glob.glob(ROOT+'/assets/js/*.js')+glob.glob(ROOT+'/admin/*.html')+glob.glob(ROOT+'/assets/img/*.svg'):
    words|=set(re.findall(r'[A-Za-z][A-Za-z0-9_-]*', open(f,encoding='utf-8').read()))
# class prefixes built in code, e.g. 'tb-'+x
prefixes=set(re.findall(r"""['"`]([a-z][a-z0-9-]*-)['"`]\s*\+""", ' '.join(open(f,encoding='utf-8').read() for f in glob.glob(ROOT+'/assets/js/*.js'))))
prefixes|=set(re.findall(r"""['"`]([a-z][a-z0-9-]*-)\$\{""", ' '.join(open(f,encoding='utf-8').read() for f in glob.glob(ROOT+'/assets/js/*.js'))))
def alive_name(n):
    return n in words or any(n.startswith(p) for p in prefixes)
def sel_alive(sel):
    names=re.findall(r'[.#]([A-Za-z][A-Za-z0-9_-]*)', re.sub(r'\[[^\]]*\]','',sel))
    return all(alive_name(n) for n in names)
ART=re.compile(r'sky|skies|sun-|tree|leaf|leaves|sound-|swatch|odaa|bead|cloud|art-|\.art\b|landscape|leaflet-tile|wheel|poster|banner|\.pin\b|pin-|vid-map|mood-', re.I)
BG={'#FFF':'var(--c-surface)','#FFFFFF':'var(--c-surface)'}
for h in 'FFF8EE FAF7F1 FCFAF6 F7F8F5 FBF7F0 FBF6EC FFFCF6 FFFBF2 FCFAF6 F4F5F2 F3EEE5 E5E8E3'.split(): BG['#'+h]='var(--c-surface-2)'
for h in 'E2F0E6 DDF3E6 D5E8DC EEF5F0 E4EEE6 E8F3EC'.split(): BG['#'+h]='var(--c-brand-soft)'
for h in 'FFE5E2 FCEDEB FFE1DE FFF1EF FFEBE8 FBE0DC F8E1DC F8DDD9'.split(): BG['#'+h]='var(--c-danger-soft)'
for h in 'E4EEFB'.split(): BG['#'+h]='var(--c-info-soft)'
for h in 'FDEBD3 FFF6DC FFF4DF FFF3D6 FFF1C7 FBEEDB F7EDDC F6EEDF F6DFCB FFF8E6'.split(): BG['#'+h]='var(--c-accent-soft)'
TX={}
for h in '14261D 101411 1E1711 151A16 000 000000 333 1B211C 262D28'.split(): TX['#'+h]='var(--c-text)'
for h in '3D453F 4A524C 43372B'.split(): TX['#'+h]='var(--c-text-soft)'
for h in '5C655E 6B6A60 5A625B'.split(): TX['#'+h]='var(--c-muted)'
for h in '0B5D3B 0F7A4F 08663A 084A2F 1C8F5F 0B7D43'.split(): TX['#'+h]='var(--c-brand)'
for h in '9E2A20 A81B13 B3261E B91F16 D92B21'.split(): TX['#'+h]='var(--c-danger)'
for h in '8A5A12 8A5800 6B3A1E 9A3412'.split(): TX['#'+h]='var(--c-accent-text)'
for h in '1D4F9C 17539F 1D63C9'.split(): TX['#'+h]='var(--c-info)'
BD={}
for h in 'E5E8E3 E7DFD2 EEE8DD'.split(): BD['#'+h]='var(--c-line)'
for h in 'D5DAD3 CBD1CA D3C7B4'.split(): BD['#'+h]='var(--c-line-strong)'
BRANDVAR=re.compile(r'var\(--(red|green|green-600|green-700|forest|oxblood|c-brand|accent)\b')
DARKBG=re.compile(r'#(0B5D3B|0F7A4F|14261D|1B3326|24402F|101411|084A2F|08663A|1C8F5F|000)\b', re.I)
import colorsys
def rgb(h):
    h=h.lstrip('#')
    if len(h)==3: h=''.join(c*2 for c in h)
    return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def lum(h):
    f=lambda c: c/12.92 if c<=.03928 else ((c+.055)/1.055)**2.4
    r,g,bb=rgb(h); return .2126*f(r)+.7152*f(g)+.0722*f(bb)
def family(h):
    r,g,bb=rgb(h); hh,l,s=colorsys.rgb_to_hls(r,g,bb); d=hh*360
    if s<.12: return 'neutral'
    if d<20 or d>=340: return 'danger'
    if d<70: return 'accent'
    if d<170: return 'brand'
    if d<260: return 'info'
    return 'accent'
def guess_bg(h):
    if len(h.lstrip('#')) not in (3,6): return h
    L=lum(h)
    if L>.6:
        f=family(h); return {'neutral':'var(--c-surface-2)','danger':'var(--c-danger-soft)','accent':'var(--c-accent-soft)','brand':'var(--c-brand-soft)','info':'var(--c-info-soft)'}[f]
    return h
def guess_tx(h):
    if len(h.lstrip('#')) not in (3,6): return h
    L=lum(h)
    if L>.5: return h
    f=family(h)
    if L<.03 and f=='neutral': return 'var(--c-text)'
    return {'neutral':'var(--c-muted)' if L>.06 else 'var(--c-text)','danger':'var(--c-danger)','accent':'var(--c-accent-text)','brand':'var(--c-brand)','info':'var(--c-info)'}[f]
def hexsub(v, table, guess=None):
    if guess: return re.sub(r'#[0-9A-Fa-f]{3,8}\b', lambda m: table.get(m.group(0).upper()) or guess(m.group(0)), v)
    return hexsub0(v, table)
def hexsub0(v, table):
    return re.sub(r'#[0-9A-Fa-f]{3,8}\b', lambda m: table.get(m.group(0).upper(), m.group(0)), v)
stats={'rules_in':0,'rules_out':0,'sel_dropped':0,'colours':0,'roots':0}
def fix_rule(pre, body):
    ds=decls(body)
    # One accent for the whole site: drop the old per-page accent colours
    if pre.startswith('body[data-page'): ds=[(p,v) for p,v in ds if p not in ('--accent','--accent-bg')]
    ds=[(p, v.replace('#1D4FD7','var(--c-focus)')) for p,v in ds]
    if ART.search(pre): return ds
    bgval=' '.join(v for p,v in ds if p in('background','background-color'))
    inv=bool(re.fullmatch(r'var\(--ink\)(\s*!important)?', bgval.strip()))
    out=[]
    for p,v in ds:
        nv=v
        if p in ('background','background-color'):
            nv=hexsub(v,BG,guess_bg)
            if 'gradient' not in v: nv=re.sub(r'var\(--(gold|ochre|sun)\)','var(--c-accent-soft)',nv)
        elif p=='color':
            if v.upper().replace(' !IMPORTANT','') in('#FFF','#FFFFFF'):
                imp=' !important' if 'important' in v else ''
                if BRANDVAR.search(bgval): nv='var(--c-on-brand)'+imp
                elif re.search(r'var\(--(ink|text|c-text)\)', bgval): nv='var(--c-bg)'
                elif re.search(r'var\(--(gold|ochre|sun)\)', bgval): nv='var(--c-accent-text)'
            elif v.strip()=='var(--c-on-brand)' and re.search(r'#[0-9A-Fa-f]{3,6}\b', bgval) and not BRANDVAR.search(bgval): nv='#fff'
            else: nv=hexsub(v,TX,guess_tx)
        elif p.startswith('border') or p=='outline-color':
            nv=hexsub(v,BD)
        if p=='color' and 'var(--cowrie)' in v: nv=v.replace('var(--cowrie)','var(--c-on-inverse)')
        if inv and p=='color' and 'var(--ochre)' in v: nv=v.replace('var(--ochre)','var(--c-accent-on-inverse)')
        if inv:
            if p in ('background','background-color','border-color','border') : nv=v.replace('var(--ink)','var(--c-inverse-2)')
            if p=='color' and re.match(r'(#fff|#FFF|#ffffff|var\(--(c-bg|paper|c-on-brand)\))', v.strip()): nv='var(--c-on-inverse)'+(' !important' if 'important' in v else '')
        if nv!=v: stats['colours']+=1
        out.append((p,nv))
    return out
def emit(pre, ds, ind=''):
    return ind+pre+' { '+'; '.join(f'{p}: {v}' for p,v in ds)+'; }'
def walk(text, ind=''):
    lines=[]
    for pre,body in blocks(text):
        if pre.startswith('@media') or pre.startswith('@supports'):
            inner=walk(body, ind+'  ')
            if inner: lines.append(ind+pre+' {'); lines+=inner; lines.append(ind+'}')
            continue
        if pre.startswith('@keyframes') or pre.startswith('@font-face') or pre.startswith('@'):
            lines.append(ind+pre+' {'+re.sub(r'\s+',' ',body).strip()+'}'); continue
        stats['rules_in']+=1
        if pre==':root':
            ds=[(p,v) for p,v in decls(body) if p in('--appbar','--tabbar')]
            stats['roots']+=1
            if ds and ind: lines.append(emit(':root',ds,ind))
            continue
        sels=[s.strip() for s in re.split(r',(?![^(]*\))', pre)]
        keep=[s for s in sels if sel_alive(s)]
        stats['sel_dropped']+=len(sels)-len(keep)
        if not keep: continue
        ds=fix_rule(pre, body)
        if not ds: continue
        stats['rules_out']+=1
        lines.append(emit(', '.join(keep), ds, ind))
    return lines
body=strip_comments(src)
# drop @import of fonts if any; keep everything else
legacy='\n'.join(walk(body))
head=open(S+'/ds-head.css').read(); comp=open(S+'/ds-components.css').read()
sep='\n/* =====================================================================\n   Page layouts (kept from earlier versions; colours now come from the tokens above).\n   ===================================================================== */\n'
out=head+sep+legacy+'\n\n'+comp
open(ROOT+'/assets/css/app.css','w').write(out)
print(json.dumps(stats), len(src), '->', len(out))
