# Kit du logo « La plaque de nuit » (Hanko, docs/logo/guide.md) : formes pleines uniquement (ni trait, ni masque,
# ni découpe SVG). Les ondes et le bord sont des bandes calculées qui s'arrêtent avant Koï ; les taches sont découpées
# sur le corps. Usage : python3 docs/logo/source/kit.py → docs/logo/svg/ et docs/logo/svg/sceau.txt (src/ui/logo.js).
# Les icônes de icons/ sont ces SVG rendus par Chromium (Playwright) : icon.svg en 512 et 192, icon-ios.svg en 180,
# favicon.svg en 32 ; glyphs.json contient les contours de « Hanko » (Inter SemiBold), tirés de fonts/Inter.woff2.
import json, math, os, re
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
G = json.load(open(os.path.join(K, 'source', 'glyphs.json')))
C = 128.0
NUIT, NUIT_CARTE, JADE, BLANC, TACHE, ENCRE, NOIR = '#102220', '#172d2a', '#d9e4df', '#ffffff', '#e0664a', '#1d2826', '#000000'

# --- Koï (dessin de l'appli, src/ui/koi.js), affinée : corps et nageoires 0,78 en largeur, queue x1,3 ---
QUEUE = 'M60 148 C50 164 37 178 32 197 C45 191 54 184 60 175 C66 184 75 191 88 197 C83 178 70 164 60 148 Z'
NAG_G = 'M39 60 C21 57 9 74 13 94 C24 85 33 79 42 76 Z'
NAG_D = 'M81 60 C99 57 111 74 107 94 C96 85 87 79 78 76 Z'
CORPS = 'M60 10 C79 10 87 40 86 70 C85 104 75 134 60 158 C45 134 35 104 34 70 C33 40 41 10 60 10 Z'
TACHES = ['M46 19 C58 11 81 21 79 40 C71 51 54 49 44 39 C41 31 41 24 46 19 Z',
          'M70 49 C85 53 91 70 87 87 C77 94 60 86 55 73 C54 62 61 51 70 49 Z',
          'M33 88 C44 79 63 87 65 104 C59 117 42 116 35 105 C31 99 30 93 33 88 Z',
          'M63 117 C74 114 81 125 77 137 C68 142 59 133 61 124 Z']

def mat_mul(a, b):  # matrices affines (a, b, c, d, e, f) comme en SVG
    return (a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
            a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5])
def T(x, y): return (1, 0, 0, 1, x, y)
def S(sx, sy=None): return (sx, 0, 0, sx if sy is None else sy, 0, 0)
def R(deg):
    a = math.radians(deg)
    return (math.cos(a), math.sin(a), -math.sin(a), math.cos(a), 0, 0)
def chain(*ms):
    m = (1, 0, 0, 1, 0, 0)
    for x in ms: m = mat_mul(m, x)
    return m
def app(m, p): return (m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5])
def mat_svg(m): return 'matrix(' + ' '.join(f'{v:.5f}'.rstrip('0').rstrip('.') for v in m) + ')'

def echant(d, n=24):  # polygone échantillonné d'un chemin M/C/Z absolu
    nums = list(map(float, re.findall(r'-?\d+(?:\.\d+)?', d)))
    p0 = (nums[0], nums[1]); pts = [p0]; i = 2
    while i + 6 <= len(nums):
        c1, c2, p3 = (nums[i], nums[i + 1]), (nums[i + 2], nums[i + 3]), (nums[i + 4], nums[i + 5])
        for k in range(1, n + 1):
            t = k / n; u = 1 - t
            pts.append((u**3 * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t**3 * p3[0],
                        u**3 * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t**3 * p3[1]))
        p0 = p3; i += 6
    return pts

def koi_geom(cx, cy, rot, s):
    base = chain(T(cx, cy), R(rot), S(s), T(-60, -104))
    fin = chain(base, T(60, 104), S(0.78, 1.06), T(-60, -104))
    queue = chain(fin, T(60, 150), S(1.3), T(-60, -150))
    polys = [[app(fin, p) for p in echant(d)] for d in (CORPS, NAG_G, NAG_D)] + [[app(queue, p) for p in echant(QUEUE)]]
    return fin, queue, polys

def dans(p, poly):
    x, y = p; c = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def dist_seg(p, a, b):
    ax, ay = a; bx, by = b; px, py = p
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)
def dist_koi(p, polys):
    if any(dans(p, q) for q in polys): return 0.0
    return min(dist_seg(p, a, b) for q in polys for a, b in zip(q, q[1:] + q[:1]))

def pol(r, a):
    return (C + r * math.cos(math.radians(a)), C + r * math.sin(math.radians(a)))
def f(v): return f'{v:.2f}'.rstrip('0').rstrip('.')
def bande(r, h, a0, a1):  # bande d'anneau de a0 à a1 (degrés, sens horaire), bouts arrondis
    large = 1 if a1 - a0 > 180 else 0
    o0, o1, i1, i0 = pol(r + h, a0), pol(r + h, a1), pol(r - h, a1), pol(r - h, a0)
    return (f'M{f(o0[0])} {f(o0[1])}A{f(r + h)} {f(r + h)} 0 {large} 1 {f(o1[0])} {f(o1[1])}'
            f'A{f(h)} {f(h)} 0 0 1 {f(i1[0])} {f(i1[1])}A{f(r - h)} {f(r - h)} 0 {large} 0 {f(i0[0])} {f(i0[1])}'
            f'A{f(h)} {f(h)} 0 0 1 {f(o0[0])} {f(o0[1])}Z')
def anneau(r, h):  # anneau complet (règle evenodd)
    return (f'M{f(C + r + h)} {f(C)}a{f(r + h)} {f(r + h)} 0 1 0 {f(-2 * (r + h))} 0a{f(r + h)} {f(r + h)} 0 1 0 {f(2 * (r + h))} 0Z'
            f'M{f(C + r - h)} {f(C)}a{f(r - h)} {f(r - h)} 0 1 0 {f(-2 * (r - h))} 0a{f(r - h)} {f(r - h)} 0 1 0 {f(2 * (r - h))} 0Z')
def libre(r, h, segs, polys, ecart):
    # découpe les segments angulaires (a0, a1) là où l'anneau passe trop près de Koï (bord à « ecart » du dessin)
    out = []
    for a0, a1 in segs:
        cur = None; a = a0
        while a <= a1 + 1e-9:
            ok = dist_koi(pol(r, a), polys) >= ecart + h
            if ok and cur is None: cur = a
            if (not ok or a + 0.5 > a1) and cur is not None:
                fin = a if ok else a - 0.5
                if math.radians(fin - cur) * r >= 16: out.append((cur, fin))  # pas de miettes d'onde
                cur = None
            a += 0.5
    return out

# --- découpe des taches sur le corps (Sutherland-Hodgman : le corps est convexe) ---
def decoupe(sujet, clip):
    def cote(p, a, b): return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    aire = sum(clip[i][0] * clip[i - 1][1] - clip[i - 1][0] * clip[i][1] for i in range(len(clip)))
    sgn = -1 if aire > 0 else 1
    out = sujet
    for a, b in zip(clip, clip[1:] + clip[:1]):
        if not out: break
        inp, out = out, []
        for p, q in zip(inp, inp[1:] + inp[:1]):
            pin, qin = sgn * cote(p, a, b) >= 0, sgn * cote(q, a, b) >= 0
            if pin: out.append(p)
            if pin != qin:
                dpx, dpy, dqx, dqy = q[0] - p[0], q[1] - p[1], b[0] - a[0], b[1] - a[1]
                den = dpx * dqy - dpy * dqx
                if den:
                    t = ((a[0] - p[0]) * dqy - (a[1] - p[1]) * dqx) / den
                    out.append((p[0] + t * dpx, p[1] + t * dpy))
    return out
def poly_path(pts): return 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in pts) + 'Z'

def plaque(disc, ligne, koi, taches=None, petit=False, vide=False):
    """Plaque complète (petit=False) ou version des petites tailles (disque, bord épais, Koï seule).
    vide : la plaque sans Koï, ondes refermées (l'ouverture de l'appli, quand Koï l'a quittée)."""
    if petit: fin, queue, polys = koi_geom(126, 132, 32, 0.95)
    else: fin, queue, polys = koi_geom(126, 132, 32, 0.86)
    if vide: polys = [[(-9999, -9999), (-9998, -9999), (-9998, -9998)]]
    ecart = 7.5
    b = [f'<circle cx="128" cy="128" r="127" fill="{disc}"/>']
    if petit:
        segs = libre(104, 5.5, [(0, 360)], polys, ecart)
        b.append(f'<path d="{anneau(104, 5.5)}" fill="{ligne}" fill-rule="evenodd"/>' if segs == [(0, 360)] else
                 f'<path d="{"".join(bande(104, 5.5, a, z) for a, z in segs)}" fill="{ligne}"/>')
    else:
        segs = libre(106, 2.5, [(0, 360)], polys, ecart)
        b.append(f'<path d="{"".join(bande(106, 2.5, a, z) for a, z in segs)}" fill="{ligne}"/>')
        riv = [pol(117, 360 * (i + .5) / 24) for i in range(24)]
        b += [f'<circle cx="{f(x)}" cy="{f(y)}" r="4.2" fill="{ligne}"/>' for x, y in riv if dist_koi((x, y), polys) >= ecart + 4.2]
        ondes = ''
        for i, r in enumerate((30, 46, 62, 78, 94)):
            d = 37 * i
            for a, z in libre(r, 2, [(-160 + d, -30 + d), (20 + d, 150 + d)], polys, ecart):
                ondes += bande(r, 2, a, z)
        b.append(f'<path d="{ondes}" fill="{ligne}"/>')
    if vide: return ''.join(b)
    k = ''.join(f'<path transform="{mat_svg(fin)}" d="{d}"/>' for d in (CORPS, NAG_G, NAG_D)) + f'<path transform="{mat_svg(queue)}" d="{QUEUE}"/>'
    b.append(f'<g fill="{koi}">{k}</g>')
    if taches:
        corps = echant(CORPS, 32)
        tp = ''.join(poly_path(decoupe(echant(t, 16), corps)) for t in TACHES)
        b.append(f'<path transform="{mat_svg(fin)}" d="{tp}" fill="{taches}"/>')
    return ''.join(b)

def svg(body, w=256, h=256, titre='Hanko'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><title>{titre}</title>{body}</svg>\n'

def mot(x0, base, cap, col):  # « Hanko » en Inter SemiBold, vectorisé
    s = cap / (0.727 * G['upemInter'])
    return ''.join(f'<path transform="translate({f(x0 + g["x"] * s)} {f(base)}) scale({s:.5f} {-s:.5f})" d="{g["d"]}" fill="{col}"/>'
                   for g in G['hanko']['glyphs']), G['hanko']['width'] * s

COUL = {  # déclinaisons : (disque, détails, Koï, taches)
    'couleur': (NUIT, BLANC, BLANC, TACHE),
    'couleur-sur-nuit': (NUIT_CARTE, BLANC, BLANC, TACHE),
    'noir': (NOIR, BLANC, BLANC, None),
    'blanc': (BLANC, NUIT, NUIT, None),
}
os.makedirs(f'{K}/svg', exist_ok=True)
for nom, (d, l, k, t) in COUL.items():
    open(f'{K}/svg/hanko-plaque-{nom}.svg', 'w').write(svg(plaque(d, l, k, t), titre='Hanko'))
    open(f'{K}/svg/hanko-plaque-petit-{nom}.svg', 'w').write(svg(plaque(d, l, k, t, petit=True), titre='Hanko'))
# lockups : horizontal et empilé, sur clair (encre) et sur sombre (blanc)
for fond, col, sym in (('clair', ENCRE, 'couleur'), ('sombre', BLANC, 'couleur-sur-nuit')):
    d, l, k, t = COUL[sym]
    m, w = mot(256 + 44, 128 + 46, 92, col)
    open(f'{K}/svg/hanko-horizontal-{fond}.svg', 'w').write(svg(plaque(d, l, k, t) + m, w=int(256 + 44 + w + 6)))
    m2, w2 = mot(0, 0, 64, col)
    W = int(max(256, w2) + 8)
    open(f'{K}/svg/hanko-empile-{fond}.svg', 'w').write(svg(f'<g transform="translate({f((W - 256) / 2)} 0)">{plaque(d, l, k, t)}</g><g transform="translate({f((W - w2) / 2)} {256 + 32 + 64})">{m2}</g>', w=W, h=256 + 32 + 64 + 20))
# icône d'appli : plaque sur l'eau jade, diamètre 69 % (zone sûre des icônes masquables), comme l'icône actuelle
d, l, k, t = COUL['couleur']
open(f'{K}/svg/icon.svg', 'w').write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">\n'
    '<!-- Icône de l\'appli : la plaque de nuit (Koï kohaku sur une plaque d\'égout) sur l\'eau du bassin. Diamètre 69 % : '
    'tient dans la zone sûre des icônes masquables. -->\n'
    f'<rect width="512" height="512" fill="{JADE}"/>\n<g transform="translate(256 256) scale(1.38) translate(-128 -128)">{plaque(d, l, k, t)}</g>\n</svg>\n')
open(f'{K}/svg/icon-ios.svg', 'w').write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">\n'
    '<!-- Icône iOS (apple-touch-icon) : iOS ne masque pas l\'icône, la plaque peut occuper 84 % du carré. -->\n'
    f'<rect width="512" height="512" fill="{JADE}"/>\n<g transform="translate(256 256) scale(1.68) translate(-128 -128)">{plaque(d, l, k, t)}</g>\n</svg>\n')
open(f'{K}/svg/favicon.svg', 'w').write(svg(plaque(d, l, k, t, petit=True)))
# sceau de l'en-tête (src/ui/logo.js) : version des petites tailles, couleurs remplacées par des classes CSS
def classes(s):
    for marque, cls in (('@d', 'logo-d'), ('@l', 'logo-l'), ('@k', 'logo-k'), ('@t', 'logo-t')):
        s = s.replace(f'fill="{marque}"', f'class="{cls}"')
    return s
open(f'{K}/svg/sceau.txt', 'w').write(classes(plaque('@d', '@l', '@k', '@t', petit=True)))
# ouverture de l'appli : la plaque complète (index.html), puis la même sans Koï (src/ui/logo.js)
open(f'{K}/svg/ouverture.txt', 'w').write(classes(plaque('@d', '@l', '@k', '@t')) + '\n' + classes(plaque('@d', '@l', '@k', vide=True)) + '\n')
print('ok')
