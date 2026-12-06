"""Draws the home-page odaa scene (SVG) and puts it into index.html.
A great sycamore fig with a broad, drooping dome of leaves, a fluted trunk with flaring roots,
and an assembly of elders seated in a circle around it (front row seen from behind)."""
import math, random, re, sys

random.seed(21)
W = 560
OUT = '#2A1C13'

def f(v): return f'{v:.1f}'

# ---------------------------------------------------------------- canopy
# Outline of the dome: broad and rounded on top, edges hanging down at the sides.
CX, TOP, SIDE_Y, HALF = 280, 14, 338, 274

def top_edge(x):
    t = (x - CX) / HALF
    t = max(-1, min(1, t))
    return SIDE_Y - (SIDE_Y - TOP) * (1 - abs(t) ** 2.4) ** 0.55

def under_edge(x):
    # underside rises from the hanging sides to the middle, where the trunk enters
    t = abs((x - CX) / HALF)
    return 300 + 40 * t ** 3

def lobes():
    out = []
    # rim lobes along the outline, then fill the inside in rows
    for i in range(34):
        x = CX - HALF + 12 + i * (2 * HALF - 24) / 33
        y = top_edge(x) + 34
        out.append((x + random.uniform(-6, 6), y + random.uniform(-6, 8), random.uniform(34, 46)))
    for row in range(7):
        y0 = 70 + row * 38
        for i in range(16):
            x = CX - HALF + 30 + i * (2 * HALF - 60) / 15 + random.uniform(-10, 10)
            y = y0 + random.uniform(-10, 10)
            if top_edge(x) + 30 < y < under_edge(x) - 18:
                out.append((x, y, random.uniform(30, 42)))
    # lower rim, so the underside is lumpy too
    for i in range(22):
        x = CX - HALF + 20 + i * (2 * HALF - 40) / 21
        out.append((x + random.uniform(-6, 6), under_edge(x) - 22 + random.uniform(-4, 6), random.uniform(24, 32)))
    return out

L = lobes()
DARK = ['#1F3A17', '#24421B', '#28491E']
MID = ['#3C6A29', '#42722D', '#3A6527']
LIGHT = ['#5F8F3A', '#689A40', '#578634']
SUN = ['#8DBB57', '#9AC663', '#83B14F']

def leaf(x, y, size, ang, col):
    # a single small leaf: pointed ellipse
    return (f'<path d="M0 0 C{f(size*.5)} {f(-size*.42)} {f(size*1.1)} {f(-size*.3)} {f(size*1.4)} 0 '
            f'C{f(size*1.1)} {f(size*.3)} {f(size*.5)} {f(size*.42)} 0 0Z" fill="{col}" '
            f'transform="translate({f(x)} {f(y)}) rotate({f(ang)})"/>')

back, mid, light, sun, leaves = [], [], [], [], []
for (x, y, r) in L:
    back.append(f'<circle cx="{f(x)}" cy="{f(y + r*.28)}" r="{f(r)}" fill="{random.choice(DARK)}"/>')
    mid.append(f'<circle cx="{f(x - r*.06)}" cy="{f(y + r*.02)}" r="{f(r*.82)}" fill="{random.choice(MID)}"/>')
    light.append(f'<circle cx="{f(x - r*.18)}" cy="{f(y - r*.2)}" r="{f(r*.55)}" fill="{random.choice(LIGHT)}"/>')
    if y < under_edge(x) - 40:
        sun.append(f'<circle cx="{f(x - r*.3)}" cy="{f(y - r*.38)}" r="{f(r*.28)}" fill="{random.choice(SUN)}"/>')
# loose leaves at the rim and on the sunlit tops, so the silhouette reads as foliage, not bubbles
for i in range(520):
    x = random.uniform(CX - HALF, CX + HALF)
    te, ue = top_edge(x), under_edge(x)
    band = random.random()
    if band < .45:
        y = te + random.uniform(-4, 26)          # ragged top edge
        col = random.choice(SUN + LIGHT)
    elif band < .8:
        y = random.uniform(te + 20, ue - 30)     # inside
        col = random.choice(LIGHT + MID)
    else:
        y = ue + random.uniform(-26, 6)          # ragged underside
        col = random.choice(DARK + MID)
    leaves.append(leaf(x, y, random.uniform(5, 8.5), random.uniform(0, 360), col))

# branches visible in the gaps of the underside
limbs = []
for (x1, y1) in [(70, 318), (130, 300), (200, 292), (360, 292), (430, 300), (490, 318), (250, 272), (310, 272)]:
    limbs.append(f'<path d="M280 336 Q{f((280+x1)/2)} {f(y1+30)} {x1} {y1}" fill="none" stroke="#4A2D1F" stroke-width="{random.uniform(5,9):.1f}" stroke-linecap="round"/>')

canopy = (
    '<g class="canopy"><g filter="url(#leafy)">'
    + ''.join(back) + ''.join(mid) + ''.join(light) + ''.join(sun) +
    '</g><g>' + ''.join(leaves) + '</g></g>'
)

# ---------------------------------------------------------------- trunk
trunk_shape = ('M128 486 C176 482 210 468 224 444 C236 422 240 400 238 380 '
               'C236 350 226 320 204 290 L356 290 C334 320 324 350 322 380 '
               'C320 400 324 422 336 444 C350 468 384 482 432 486 Z')
strands = []
for i in range(15):
    bx = 150 + i * (260 / 14)
    wx = 244 + i * (72 / 14)
    tx = 200 + i * (160 / 14)
    col = random.choice(['#5A3423', '#8A583C', '#6B412D', '#9C6A4A', '#77492F'])
    strands.append(f'<path d="M{f(bx)} 486 C{f(bx + (wx-bx)*.7)} 458 {f(wx)} 428 {f(wx)} 388 '
                   f'C{f(wx)} 350 {f(tx)} 320 {f(tx)} 292" fill="none" stroke="{col}" '
                   f'stroke-width="{random.uniform(4,7):.1f}" stroke-linecap="round"/>')
roots = []
for side in (-1, 1):
    for k in range(5):
        x0 = 280 + side * (34 + k * 16)
        x1 = 280 + side * (118 + k * 34)
        y1 = 488 + k * 3
        roots.append(f'<path d="M{x0} 446 C{x0 + side*22} 470 {x1 - side*30} 478 {x1} {y1}" fill="none" '
                     f'stroke="#5A3423" stroke-width="{8 - k}" stroke-linecap="round"/>')
        roots.append(f'<path d="M{x0} 446 C{x0 + side*22} 470 {x1 - side*30} 478 {x1} {y1}" fill="none" '
                     f'stroke="#8E5C3F" stroke-width="{max(1.5, 3 - k*.4):.1f}" stroke-linecap="round" transform="translate({-side} -1.5)"/>')

# ---------------------------------------------------------------- people
SKIN = [('#5B3A25', '#3E2618'), ('#6E4730', '#4A2F1F'), ('#4D3120', '#33200F'), ('#7C5236', '#563823')]
CLOTH = [('#F4F0E6', '#CFC6B4')] * 7 + [('#9C2F22', '#6E1F16'), ('#D9B36A', '#A8853F'), ('#F4F0E6', '#CFC6B4')]

def seated_back(x, y, s):
    """Elder seen from behind, sitting cross-legged facing the tree, wrapped in a gabi."""
    sk, skd = random.choice(SKIN)
    cl, cld = random.choice(CLOTH)
    cap = random.random() < .75
    lean = random.uniform(-2, 2)
    return f'''<g transform="translate({f(x)} {f(y)}) scale({s:.2f}) rotate({f(lean)})">
  <ellipse cx="0" cy="2" rx="24" ry="5" fill="#3A2A12" opacity=".28"/>
  <path d="M-24 0 C-25 -10 -22 -20 -16 -27 C-13 -33 -10 -38 -7 -41 L7 -41 C10 -38 13 -33 16 -27 C22 -20 25 -10 24 0 Z" fill="{cl}" stroke="{OUT}" stroke-width="1.3"/>
  <path d="M-7 -41 C-2 -30 8 -18 22 -8 M-16 -27 C-12 -18 -10 -8 -11 0 M10 -30 C12 -22 15 -12 16 0" fill="none" stroke="{cld}" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M4 -40 C12 -34 20 -22 24 -6 L24 0 L14 0 C14 -14 10 -28 4 -40Z" fill="{cld}" opacity=".45"/>
  <path d="M-4 -41 L-3.5 -45 L3.5 -45 L4 -41 Z" fill="{skd}"/>
  <ellipse cx="0" cy="-51" rx="7.4" ry="8.2" fill="{sk}" stroke="{OUT}" stroke-width="1.2"/>
  {f'<path d="M-7.4 -52 C-7.6 -60 7.6 -60 7.4 -52 C3 -54.5 -3 -54.5 -7.4 -52Z" fill="#F7F4EC" stroke="{OUT}" stroke-width="1"/>' if cap else f'<path d="M-7.2 -50 C-8 -60 8 -60 7.2 -50 C4 -55 -4 -55 -7.2 -50Z" fill="#1A120C"/>'}
  <path d="M-7.6 -50 C-9 -49 -9 -46 -7.2 -45.5 M7.6 -50 C9 -49 9 -46 7.2 -45.5" fill="none" stroke="{skd}" stroke-width="1.6"/>
</g>'''

def seated_front(x, y, s, staff=False):
    """Elder facing the viewer, cross-legged, gabi over the shoulders; some with white beards."""
    sk, skd = random.choice(SKIN)
    cl, cld = random.choice(CLOTH)
    beard = random.random() < .55
    cap = random.random() < .7
    st = ''
    if staff:
        st = f'<line x1="15" y1="4" x2="19" y2="-66" stroke="#B88E57" stroke-width="2.4" stroke-linecap="round"/><line x1="15" y1="4" x2="19" y2="-66" stroke="{OUT}" stroke-width=".6" opacity=".6"/>'
    return f'''<g transform="translate({f(x)} {f(y)}) scale({s:.2f})">
  <ellipse cx="0" cy="2" rx="22" ry="4.5" fill="#3A2A12" opacity=".28"/>
  <path d="M-22 0 C-22 -6 -18 -10 -10 -11 L10 -11 C18 -10 22 -6 22 0 Z" fill="{cld}" stroke="{OUT}" stroke-width="1.2"/>
  <path d="M-12 -2 C-14 -1 -15 1 -12 2 L-4 2 M12 -2 C14 -1 15 1 12 2 L4 2" fill="{skd}" stroke="{OUT}" stroke-width=".8"/>
  <path d="M-15 -10 C-17 -20 -16 -30 -11 -36 C-8 -39 -4 -40 0 -40 C4 -40 8 -39 11 -36 C16 -30 17 -20 15 -10 Z" fill="{cl}" stroke="{OUT}" stroke-width="1.3"/>
  <path d="M-11 -36 C-6 -28 -2 -20 0 -10 M11 -36 C7 -30 4 -22 2 -12" fill="none" stroke="{cld}" stroke-width="1.5"/>
  <path d="M-14 -16 C-8 -12 -4 -12 -2 -14 M14 -16 C8 -12 4 -12 2 -14" fill="none" stroke="{cld}" stroke-width="1.5"/>
  <ellipse cx="-3" cy="-13" rx="3" ry="2.2" fill="{sk}" stroke="{OUT}" stroke-width=".7"/><ellipse cx="3" cy="-13" rx="3" ry="2.2" fill="{sk}" stroke="{OUT}" stroke-width=".7"/>
  <path d="M-3.5 -40 L-3 -43 L3 -43 L3.5 -40Z" fill="{skd}"/>
  <ellipse cx="0" cy="-49" rx="7" ry="8" fill="{sk}" stroke="{OUT}" stroke-width="1.1"/>
  <path d="M-7 -49 C-6 -45 -4 -42 0 -41.5 C-3 -44 -4 -47 -4 -50Z" fill="{skd}" opacity=".6"/>
  <circle cx="-2.6" cy="-50" r=".9" fill="#140D08"/><circle cx="2.6" cy="-50" r=".9" fill="#140D08"/>
  {f'<path d="M-6 -46 C-5 -40 -2 -37.5 0 -37.5 C2 -37.5 5 -40 6 -46 C3 -44 -3 -44 -6 -46Z" fill="#EDE8DE" stroke="{OUT}" stroke-width=".7"/>' if beard else '<path d="M-2 -45 C-1 -44.4 1 -44.4 2 -45" stroke="#2A1810" stroke-width=".9" fill="none"/>'}
  {f'<path d="M-7 -51 C-7.2 -59 7.2 -59 7 -51 C3 -53.5 -3 -53.5 -7 -51Z" fill="#F7F4EC" stroke="{OUT}" stroke-width="1"/>' if cap else '<path d="M-7 -50 C-8 -59 8 -59 7 -50 C4 -54 -4 -54 -7 -50Z" fill="#1A120C"/>'}
  {st}
</g>'''

def standing_speaker(x, y, s):
    sk, skd = SKIN[1]
    return f'''<g transform="translate({f(x)} {f(y)}) scale({s:.2f})">
  <ellipse cx="0" cy="2" rx="12" ry="3.5" fill="#3A2A12" opacity=".3"/>
  <path d="M-5 0 L-4 -10 M5 0 L4 -10" stroke="{skd}" stroke-width="3" stroke-linecap="round"/>
  <path d="M-11 -8 C-12 -30 -12 -52 -8 -64 C-5 -69 5 -69 8 -64 C12 -52 12 -30 11 -8 Z" fill="#F4F0E6" stroke="{OUT}" stroke-width="1.3"/>
  <path d="M-8 -64 C-2 -52 4 -38 10 -24" fill="none" stroke="#CFC6B4" stroke-width="1.6"/>
  <path d="M-3 -68 L-3 -71 L3 -71 L3 -68Z" fill="{skd}"/>
  <ellipse cx="0" cy="-78" rx="6.5" ry="7.5" fill="{sk}" stroke="{OUT}" stroke-width="1.1"/>
  <path d="M-5.6 -75 C-4.6 -69 -1.6 -67 0 -67 C1.6 -67 4.6 -69 5.6 -75 C3 -73 -3 -73 -5.6 -75Z" fill="#EDE8DE" stroke="{OUT}" stroke-width=".7"/>
  <path d="M-6.5 -80 C-6.7 -88 6.7 -88 6.5 -80 C3 -82.5 -3 -82.5 -6.5 -80Z" fill="#F7F4EC" stroke="{OUT}" stroke-width="1"/>
  <path d="M9 -50 C14 -48 16 -44 15 -40" fill="none" stroke="{sk}" stroke-width="3" stroke-linecap="round"/>
  <line x1="15" y1="2" x2="17" y2="-92" stroke="#B88E57" stroke-width="2.6" stroke-linecap="round"/>
</g>'''

# Ring of elders around the trunk; the back half faces us, the front half sits with backs to us.
RX, RY, RCY = 205, 40, 476
people = []
N = 20
for i in range(N):
    a = (i + .5) / N * 2 * math.pi
    x = CX + RX * math.cos(a)
    y = RCY + RY * math.sin(a)
    depth = (math.sin(a) + 1) / 2
    s = .74 + .36 * depth
    if math.sin(a) > .15:
        people.append((y, seated_back(x, y, s)))
    else:
        people.append((y, seated_front(x, y, s, staff=random.random() < .3)))
people.append((470, standing_speaker(40, 496, .9)))
people.sort(key=lambda p: p[0])

# ---------------------------------------------------------------- ground
grass = []
for i in range(160):
    a = random.uniform(0, 2 * math.pi); r = math.sqrt(random.random())
    x = CX + 270 * r * math.cos(a); y = 484 + 58 * r * math.sin(a)
    h = random.uniform(3, 7)
    grass.append(f'<path d="M{f(x)} {f(y)} l{f(random.uniform(-1.5,1.5))} {f(-h)}" stroke="{random.choice(["#A8843B", "#D6B566", "#B8954A"])}" stroke-width="1.2" stroke-linecap="round"/>')

defs = '''<defs>
            <filter id="leafy" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="2" seed="4" result="n"/>
              <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/>
            </filter>
            <radialGradient id="ground-grad" cx="50%" cy="40%" r="60%">
              <stop offset="0" stop-color="#D3B261"/><stop offset="1" stop-color="#B8933F"/>
            </radialGradient>
          </defs>'''

svg = f'''<svg class="tree" viewBox="0 0 560 560" role="img" aria-label="An assembly of Oromo elders seated in a circle under a great odaa tree">
          {defs}
          <ellipse cx="280" cy="484" rx="278" ry="62" fill="url(#ground-grad)"/>
          {''.join(grass)}
          <ellipse cx="280" cy="474" rx="230" ry="28" fill="#4A3A18" opacity=".32"/>
          <path d="{trunk_shape}" fill="#74462F" stroke="{OUT}" stroke-width="2" stroke-linejoin="round"/>
          {''.join(strands)}
          {''.join(roots)}
          {canopy}
          <g class="assembly">{''.join(p for _, p in people)}</g>
        </svg>'''

if __name__ == '__main__':
    path = sys.argv[1]
    s = open(path).read()
    a = s.index('<svg class="tree"'); b = s.index('</svg>', a) + 6
    s = s[:a] + svg + s[b:]
    open(path, 'w').write(s)
    print('scene', len(svg), 'bytes')
