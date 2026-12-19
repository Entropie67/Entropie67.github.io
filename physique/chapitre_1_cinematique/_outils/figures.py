# -*- coding: utf-8 -*-
"""Génère les figures SVG du chapitre « Cinématique du point » dans ../fig/.

    python _outils/figures.py

Les figures sont dessinées pour un fond clair ; le diaporama les pose sur une carte blanche,
le polycopié PDF les utilise telles quelles. Aucune dépendance : tout est calculé ici.
"""
import math, os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fig')
os.makedirs(OUT, exist_ok=True)

INK, GRID, MUTE = '#1f2937', '#cbd5e1', '#64748b'
BLUE, GREEN, RED, AMBER, VIOLET, TEAL = '#2563eb', '#059669', '#dc2626', '#d97706', '#7c3aed', '#0d9488'
SERIF = "'STIX Two Text','Cambria Math',Cambria,'Times New Roman',serif"
SANS = "Inter,'Segoe UI',Helvetica,Arial,sans-serif"


class Fig:
    def __init__(self, w, h, vb=None):
        self.w, self.h = w, h
        self.vb = vb or (0, 0, w, h)
        self.el = []

    def add(self, s):
        self.el.append(s)
        return self

    # ── primitives ──
    def line(self, x1, y1, x2, y2, c=INK, w=1.6, dash=None, op=1):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        return self.add(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{c}" stroke-width="{w}"{d} stroke-linecap="round" opacity="{op}"/>')

    def arrow(self, x1, y1, x2, y2, c=INK, w=2.2, head=9, dash=None):
        ang = math.atan2(y2 - y1, x2 - x1)
        L = math.hypot(x2 - x1, y2 - y1)
        if L < 1e-6:
            return self
        hx, hy = x2 - head * 0.85 * math.cos(ang), y2 - head * 0.85 * math.sin(ang)
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.add(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{hx:.1f}" y2="{hy:.1f}" stroke="{c}" stroke-width="{w}"{d} stroke-linecap="round"/>')
        a1, a2 = ang + math.radians(152), ang - math.radians(152)
        p = [(x2, y2), (x2 + head * math.cos(a1), y2 + head * math.sin(a1)), (x2 + head * math.cos(a2), y2 + head * math.sin(a2))]
        return self.add('<polygon points="' + ' '.join(f'{a:.1f},{b:.1f}' for a, b in p) + f'" fill="{c}"/>')

    def dot(self, x, y, r=3.6, c=INK, fill=None):
        return self.add(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill or c}" stroke="{c}" stroke-width="1.2"/>')

    def circle(self, x, y, r, c=INK, w=1.6, dash=None, fill='none', op=1):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        return self.add(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{fill}" stroke="{c}" stroke-width="{w}"{d} opacity="{op}"/>')

    def path(self, pts, c=INK, w=2, dash=None, fill='none', close=False, op=1):
        d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + (' Z' if close else '')
        ds = f' stroke-dasharray="{dash}"' if dash else ''
        return self.add(f'<path d="{d}" fill="{fill}" stroke="{c}" stroke-width="{w}"{ds} stroke-linejoin="round" stroke-linecap="round" opacity="{op}"/>')

    def rect(self, x, y, w, h, c=INK, fill='none', sw=1.4, rx=0, op=1):
        return self.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{c}" stroke-width="{sw}" opacity="{op}"/>')

    def arc(self, cx, cy, r, a0, a1, c=AMBER, w=1.6, head=True):
        """Arc d'angle a0 → a1 (degrés, sens trigonométrique, axe y vers le haut)."""
        n = max(8, int(abs(a1 - a0) / 4))
        pts = [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cy - r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]
        self.path(pts, c=c, w=w)
        if head:
            (x1, y1), (x2, y2) = pts[-2], pts[-1]
            ang = math.atan2(y2 - y1, x2 - x1)
            hd = 6.5
            a_, b_ = ang + math.radians(150), ang - math.radians(150)
            p = [(x2, y2), (x2 + hd * math.cos(a_), y2 + hd * math.sin(a_)), (x2 + hd * math.cos(b_), y2 + hd * math.sin(b_))]
            self.add('<polygon points="' + ' '.join(f'{a:.1f},{b:.1f}' for a, b in p) + f'" fill="{c}"/>')
        return self

    # ── textes ──
    def text(self, x, y, s, c=INK, size=15, italic=True, anchor='middle', bold=False, font=None):
        st = 'font-style:italic;' if italic else ''
        wt = 'font-weight:700;' if bold else ''
        return self.add(f'<text x="{x:.1f}" y="{y:.1f}" fill="{c}" font-family="{font or SERIF}" font-size="{size}" text-anchor="{anchor}" style="{st}{wt}">{s}</text>')

    def note(self, x, y, s, c=MUTE, size=12.5, anchor='middle', bold=False):
        return self.text(x, y, s, c=c, size=size, italic=False, anchor=anchor, bold=bold, font=SANS)

    def sym(self, x, y, base, sub=None, c=INK, size=16, vec=False, sup=None, anchor='middle'):
        """Lettre mathématique avec indice, exposant et flèche de vecteur éventuels."""
        s = base
        if sub:
            s += f'<tspan dy="{size*0.28:.1f}" font-size="{size*0.68:.1f}" style="font-style:italic">{sub}</tspan>'
        if sup:
            dy = -size * (0.28 + (0.42 if not sub else 0.7))
            s += f'<tspan dy="{dy:.1f}" font-size="{size*0.68:.1f}">{sup}</tspan>'
        self.text(x, y, s, c=c, size=size, anchor=anchor)
        if vec:
            wl = size * 0.36 * max(1, len(base))
            x0 = x - wl if anchor == 'middle' else x
            if anchor == 'middle' and sub:
                x0 -= size * 0.18 * len(sub)
            yv = y - size * 0.78
            x1 = x0 + 2 * wl * 0.95
            self.line(x0, yv, x1, yv, c=c, w=1.2)
            self.path([(x1 - 3.6, yv - 2.6), (x1, yv), (x1 - 3.6, yv + 2.6)], c=c, w=1.2)
        return self

    def save(self, name):
        x, y, w, h = self.vb
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w} {h}" width="{w}" height="{h}" role="img">\n'
               + '\n'.join(self.el) + '\n</svg>\n')
        with open(os.path.join(OUT, name), 'w', encoding='utf-8', newline='\n') as f:
            f.write(svg)
        print('  ', name)


# projection oblique pour les figures 3D : x vers l'avant-gauche, y vers la droite, z vers le haut
def P3(o, s, x, y, z):
    return (o[0] + s * (y - 0.46 * x), o[1] + s * (0.34 * x - z))


def axes3(f, o, s, L=(1.25, 1.35, 1.3)):
    for (v, name, dx, dy) in (((L[0], 0, 0), 'x', -10, 12), ((0, L[1], 0), 'y', 10, 5), ((0, 0, L[2]), 'z', -10, -4)):
        p = P3(o, s, *v)
        f.arrow(o[0], o[1], p[0], p[1], c=INK, w=1.5, head=8)
        f.sym(p[0] + dx, p[1] + dy, name, size=15)
    f.sym(o[0] - 11, o[1] + 3, 'O', size=15)


# ───────────────────────── 1. référentiel : la bille dans le train ─────────────────────────
def referentiel():
    f = Fig(720, 300)
    # panneau gauche : vu du train
    f.rect(20, 46, 300, 170, c=MUTE, fill='#f1f5f9', rx=10)
    f.note(170, 30, 'Dans le référentiel du train', c=INK, size=14, bold=True)
    for k in range(6):
        t = k / 5
        f.dot(170, 70 + 120 * t * t, r=5, c=BLUE, fill='#bfdbfe' if k < 5 else BLUE)
    f.line(170, 70, 170, 190, c=BLUE, w=1.4, dash='4 4')
    f.rect(40, 216, 260, 8, c=MUTE, fill=MUTE, sw=0)
    f.circle(80, 234, 10, c=MUTE, w=2)
    f.circle(260, 234, 10, c=MUTE, w=2)
    f.note(170, 270, 'trajectoire : segment de droite vertical', size=12.5)
    # panneau droit : vu du quai
    f.note(540, 30, 'Dans le référentiel du quai', c=INK, size=14, bold=True)
    pts = []
    for k in range(6):
        t = k / 5
        x = 400 + 230 * t
        y = 70 + 120 * t * t
        pts.append((x, y))
        if k in (0, 5):
            f.rect(x - 60, 46, 120, 170, c=MUTE, fill='#f1f5f9', rx=8, op=0.55 if k == 0 else 1)
        f.dot(x, y, r=5, c=BLUE, fill='#bfdbfe' if k < 5 else BLUE)
    dense = [(400 + 230 * t / 40, 70 + 120 * (t / 40) ** 2) for t in range(41)]
    f.path(dense, c=BLUE, w=1.4, dash='4 4')
    f.arrow(455, 232, 560, 232, c=GREEN, w=2.2)
    f.sym(508, 252, 'v', sub='train', c=GREEN, size=14, vec=True)
    f.line(380, 220, 700, 220, c=MUTE, w=3)
    f.note(540, 284, 'trajectoire : arc de parabole', size=12.5)
    f.save('referentiel.svg')


# ───────────────────────── 2. coordonnées cartésiennes ─────────────────────────
def cartesiennes():
    f = Fig(360, 300)
    o, s = (130, 190), 120
    axes3(f, o, s)
    x, y, z = 0.85, 0.95, 0.9
    M, H = P3(o, s, x, y, z), P3(o, s, x, y, 0)
    X, Y, Z = P3(o, s, x, 0, 0), P3(o, s, 0, y, 0), P3(o, s, 0, 0, z)
    for a, b in ((X, H), (Y, H), (H, M), (Z, M)):
        f.line(*a, *b, c=MUTE, w=1.2, dash='5 4')
    f.arrow(*o, *M, c=BLUE, w=2.4)
    for v, n, dx, dy in (((0.36, 0, 0), 'x', -18, 2), ((0, 0.36, 0), 'y', 4, 20), ((0, 0, 0.36), 'z', -16, 4)):
        p = P3(o, s, *v)
        f.arrow(*o, *p, c=AMBER, w=2.6, head=8)
        f.sym(p[0] + dx, p[1] + dy, 'u', sub=n, c=AMBER, size=14, vec=True)
    f.dot(*M, c=BLUE)
    f.sym(M[0] + 14, M[1] - 6, 'M', c=BLUE, size=17)
    f.sym(X[0] - 10, X[1] + 4, 'x', size=14, c=MUTE)
    f.sym(Y[0] + 2, Y[1] + 18, 'y', size=14, c=MUTE)
    f.sym(Z[0] - 12, Z[1] + 4, 'z', size=14, c=MUTE)
    f.sym(H[0] + 12, H[1] + 12, 'H', size=14, c=MUTE)
    f.save('cartesiennes.svg')


# ───────────────────────── 3. coordonnées cylindriques ─────────────────────────
def cylindriques():
    f = Fig(380, 310)
    o, s = (140, 200), 122
    axes3(f, o, s)
    th = math.radians(52)
    r, z = 1.05, 0.95
    x, y = r * math.cos(th), r * math.sin(th)
    M, H, Z = P3(o, s, x, y, z), P3(o, s, x, y, 0), P3(o, s, 0, 0, z)
    f.line(*o, *H, c=VIOLET, w=2)
    f.line(*H, *M, c=MUTE, w=1.2, dash='5 4')
    f.line(*Z, *M, c=MUTE, w=1.2, dash='5 4')
    f.arrow(*o, *M, c=BLUE, w=2.4)
    # arc theta dans le plan (Oxy)
    arc = [P3(o, s, 0.38 * math.cos(a), 0.38 * math.sin(a), 0) for a in [th * k / 16 for k in range(17)]]
    f.path(arc, c=AMBER, w=1.6)
    f.sym(arc[9][0] - 2, arc[9][1] + 18, 'θ', c=AMBER, size=15)
    mid = P3(o, s, 0.62 * x, 0.62 * y, 0)
    f.sym(mid[0] + 2, mid[1] + 18, 'r', c=VIOLET, size=15)
    # base locale en M
    ur = P3(M, s, 0.36 * math.cos(th), 0.36 * math.sin(th), 0)
    ut = P3(M, s, -0.36 * math.sin(th), 0.36 * math.cos(th), 0)
    uz = P3(M, s, 0, 0, 0.36)
    f.arrow(*M, *ur, c=AMBER, w=2.6, head=8); f.sym(ur[0] + 14, ur[1] + 12, 'u', sub='r', c=AMBER, size=14, vec=True)
    f.arrow(*M, *ut, c=AMBER, w=2.6, head=8); f.sym(ut[0] + 18, ut[1] - 2, 'u', sub='θ', c=AMBER, size=14, vec=True)
    f.arrow(*M, *uz, c=AMBER, w=2.6, head=8); f.sym(uz[0] - 16, uz[1] + 2, 'u', sub='z', c=AMBER, size=14, vec=True)
    f.dot(*M, c=BLUE); f.sym(M[0] - 25, M[1] + 13, 'M', c=BLUE, size=17)
    f.dot(*H, r=3, c=MUTE); f.sym(H[0] + 12, H[1] + 14, 'H', size=14, c=MUTE)
    f.sym(Z[0] - 12, Z[1] + 4, 'z', size=14, c=MUTE)
    f.save('cylindriques.svg')


# ───────────────────────── 4. coordonnées polaires ─────────────────────────
def polaires():
    f = Fig(360, 290)
    ox, oy = 60, 240
    f.arrow(ox - 20, oy, ox + 270, oy, w=1.5, head=8); f.sym(ox + 276, oy + 18, 'x', size=15)
    f.arrow(ox, oy + 20, ox, oy - 215, w=1.5, head=8); f.sym(ox - 14, oy - 208, 'y', size=15)
    f.sym(ox - 12, oy + 16, 'O', size=15)
    th = math.radians(50); r = 190
    mx, my = ox + r * math.cos(th), oy - r * math.sin(th)
    f.line(ox, oy, mx, my, c=VIOLET, w=2.2)
    f.arc(ox, oy, 46, 0, 50, c=AMBER)
    f.sym(ox + 60, oy - 20, 'θ(t)', c=AMBER, size=14)
    f.sym(ox + 0.5 * r * math.cos(th) - 16, oy - 0.5 * r * math.sin(th) - 6, 'r(t)', c=VIOLET, size=14)
    L = 58
    f.arrow(mx, my, mx + L * math.cos(th), my - L * math.sin(th), c=AMBER, w=2.6, head=8)
    f.sym(mx + L * math.cos(th) + 12, my - L * math.sin(th) + 2, 'u', sub='r', c=AMBER, size=15, vec=True)
    f.arrow(mx, my, mx - L * math.sin(th), my - L * math.cos(th), c=AMBER, w=2.6, head=8)
    f.sym(mx - L * math.sin(th) - 14, my - L * math.cos(th) + 2, 'u', sub='θ', c=AMBER, size=15, vec=True)
    f.arrow(ox, oy, ox + 46, oy, c=INK, w=2.4, head=8); f.sym(ox + 34, oy + 22, 'u', sub='x', size=14, vec=True)
    f.arrow(ox, oy, ox, oy - 46, c=INK, w=2.4, head=8); f.sym(ox - 18, oy - 30, 'u', sub='y', size=14, vec=True)
    f.dot(mx, my, c=BLUE); f.sym(mx + 16, my + 16, 'M', c=BLUE, size=17)
    f.save('polaires.svg')


# ───────────────────────── 5. coordonnées sphériques ─────────────────────────
def spheriques():
    f = Fig(380, 310)
    o, s = (140, 205), 122
    axes3(f, o, s)
    th, ph, r = math.radians(42), math.radians(55), 1.42
    x, y, z = r * math.sin(th) * math.cos(ph), r * math.sin(th) * math.sin(ph), r * math.cos(th)
    M, H = P3(o, s, x, y, z), P3(o, s, x, y, 0)
    f.line(*o, *H, c=MUTE, w=1.3, dash='5 4')
    f.line(*H, *M, c=MUTE, w=1.3, dash='5 4')
    f.arrow(*o, *M, c=BLUE, w=2.4)
    arc = [P3(o, s, 0.4 * math.cos(a), 0.4 * math.sin(a), 0) for a in [ph * k / 16 for k in range(17)]]
    f.path(arc, c=AMBER, w=1.6); f.sym(arc[9][0] - 4, arc[9][1] + 18, 'φ', c=AMBER, size=15)
    arc2 = [P3(o, s, 0.42 * math.sin(a) * math.cos(ph), 0.42 * math.sin(a) * math.sin(ph), 0.42 * math.cos(a)) for a in [th * k / 16 for k in range(17)]]
    f.path(arc2, c=TEAL, w=1.6); f.sym(arc2[9][0] + 12, arc2[9][1] - 6, 'θ', c=TEAL, size=15)
    mid = P3(o, s, 0.55 * x, 0.55 * y, 0.55 * z); f.sym(mid[0] - 12, mid[1] - 6, 'r', c=BLUE, size=15)
    er = (math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th))
    et = (math.cos(th) * math.cos(ph), math.cos(th) * math.sin(ph), -math.sin(th))
    ep = (-math.sin(ph), math.cos(ph), 0)
    for v, n, dx, dy in ((er, 'r', 12, -4), (et, 'θ', 18, 10), (ep, 'φ', 16, -6)):
        p = P3(M, s, *(0.36 * c for c in v))
        f.arrow(*M, *p, c=AMBER, w=2.6, head=8)
        f.sym(p[0] + dx, p[1] + dy, 'u', sub=n, c=AMBER, size=14, vec=True)
    f.dot(*M, c=BLUE); f.sym(M[0] - 16, M[1] - 4, 'M', c=BLUE, size=17)
    f.dot(*H, r=3, c=MUTE); f.sym(H[0] + 12, H[1] + 14, 'H', size=14, c=MUTE)
    f.save('spheriques.svg')


# courbe « en S » utilisée pour Frenet, la vitesse et l'accélération
def courbe(t):
    return (60 + 430 * t, 150 - 78 * math.sin(2 * math.pi * t * 0.95 + 0.5) - 30 * t)


def d1(fn, t, h=1e-4):
    a, b = fn(t - h), fn(t + h)
    return ((b[0] - a[0]) / (2 * h), (b[1] - a[1]) / (2 * h))


def d2(fn, t, h=1e-3):
    a, b, c = fn(t - h), fn(t), fn(t + h)
    return ((a[0] - 2 * b[0] + c[0]) / h ** 2, (a[1] - 2 * b[1] + c[1]) / h ** 2)


def frenet_frame(fn, t):
    vx, vy = d1(fn, t); ax, ay = d2(fn, t)
    sp = math.hypot(vx, vy)
    tx, ty = vx / sp, vy / sp
    cross = vx * ay - vy * ax                      # signe de la courbure (repère écran)
    nx, ny = (-ty, tx) if cross > 0 else (ty, -tx)
    rho = sp ** 3 / abs(cross)
    return (tx, ty), (nx, ny), rho


# ───────────────────────── 6. abscisse curviligne et base de Frenet ─────────────────────────
def frenet():
    f = Fig(560, 300)
    f.arrow(40, 270, 530, 270, w=1.5, head=8); f.sym(536, 288, 'x', size=15)
    f.arrow(52, 282, 52, 30, w=1.5, head=8); f.sym(38, 36, 'y', size=15)
    pts = [courbe(k / 200) for k in range(201)]
    f.path(pts, c=INK, w=2.2)
    om = courbe(0.12); f.dot(*om, c=INK); f.sym(om[0] - 4, om[1] - 12, 'Ω', size=16)
    tM = 0.70
    M = courbe(tM)
    (tx, ty), (nx, ny), rho = frenet_frame(courbe, tM)
    C = (M[0] + rho * nx, M[1] + rho * ny)
    f.circle(*C, rho, c=MUTE, w=1.3, dash='5 4')
    f.dot(*C, r=2.6, c=MUTE); f.sym(C[0] + 12, C[1] - 6, 'C', c=MUTE, size=14)
    f.line(*C, *M, c=MUTE, w=1.1, dash='3 3'); f.sym(C[0] - 12, C[1] + 22, 'ρ', c=MUTE, size=15)
    arc = [courbe(0.12 + (tM - 0.12) * k / 60) for k in range(61)]
    off = []
    for k, p in enumerate(arc):
        (ax_, ay_), _, _ = frenet_frame(courbe, 0.12 + (tM - 0.12) * k / 60)
        off.append((p[0] + 11 * ay_, p[1] - 11 * ax_))
    f.path(off[:52], c=TEAL, w=1.6, dash='2 4')
    f.sym(off[24][0] + 16, off[24][1] - 6, 's(t)', c=TEAL, size=15)
    L = 62
    f.arrow(*M, M[0] + L * tx, M[1] + L * ty, c=RED, w=2.8)
    f.sym(M[0] + L * tx + 6, M[1] + L * ty + 24, 'u', sub='t', c=RED, size=15, vec=True)
    f.arrow(*M, M[0] + L * nx, M[1] + L * ny, c=RED, w=2.8)
    f.sym(M[0] + L * nx + 20, M[1] + L * ny + 14, 'u', sub='n', c=RED, size=15, vec=True)
    f.dot(*M, c=BLUE); f.sym(M[0] - 12, M[1] + 24, 'M', c=BLUE, size=17)
    e = courbe(0.97); f.note(e[0] + 4, e[1] - 14, 'sens +', c=MUTE)
    f.note(C[0], C[1] - rho - 9, 'cercle osculateur', c=MUTE, size=12)
    f.save('frenet.svg')


# ───────────────────────── 7. vitesse moyenne et vitesse instantanée ─────────────────────────
def vitesse():
    f = Fig(520, 270)
    pts = [courbe(k / 200) for k in range(201)]
    f.path(pts, c=MUTE, w=2)
    t0 = 0.2
    M = courbe(t0)
    for dt, op in ((0.30, 0.35), (0.18, 0.6), (0.09, 1)):
        Mp = courbe(t0 + dt)
        f.line(*M, *Mp, c=BLUE, w=1.6, dash='5 4', op=op)
        f.dot(*Mp, r=3.2, c=BLUE, fill='#fff')
    Mp = courbe(t0 + 0.30); f.sym(Mp[0] + 4, Mp[1] + 22, "M′", c=BLUE, size=15)
    (tx, ty), _, _ = frenet_frame(courbe, t0)
    f.arrow(*M, M[0] + 120 * tx, M[1] + 120 * ty, c=GREEN, w=2.8)
    f.sym(M[0] + 120 * tx + 12, M[1] + 120 * ty - 6, 'v', c=GREEN, size=17, vec=True)
    f.dot(*M, c=INK); f.sym(M[0] - 14, M[1] + 16, 'M', size=17)
    f.note(350, 250, 'Quand Δt → 0, la corde MM′ tend vers la tangente.', c=MUTE, size=12.5)
    f.save('vitesse.svg')


# ───────────────────────── 8. accélération : variation du vecteur vitesse ─────────────────────────
def acceleration():
    f = Fig(600, 260)
    SX, SY = 0.8, 0.95
    sc = lambda p: (p[0] * SX - 20, p[1] * SY + 10)
    f.path([sc(courbe(k / 200)) for k in range(101)], c=MUTE, w=2)
    t0, t1 = 0.14, 0.33
    M, Mp = sc(courbe(t0)), sc(courbe(t1))
    def unit(t):
        (x, y), _, _ = frenet_frame(courbe, t)
        x, y = x * SX, y * SY
        n = math.hypot(x, y); return x / n, y / n
    (ax_, ay_), (bx, by) = unit(t0), unit(t1)
    L0, L1 = 78, 104
    f.arrow(*M, M[0] + L0 * ax_, M[1] + L0 * ay_, c=GREEN, w=2.6); f.sym(M[0] + L0 * ax_ + 8, M[1] + L0 * ay_ - 8, 'v(t)', c=GREEN, size=14)
    f.arrow(*Mp, Mp[0] + L1 * bx, Mp[1] + L1 * by, c=GREEN, w=2.6); f.sym(Mp[0] + L1 * bx + 36, Mp[1] + L1 * by + 4, 'v(t+Δt)', c=GREEN, size=14)
    f.dot(*M, c=INK); f.sym(M[0] - 12, M[1] + 18, 'M', size=16)
    f.dot(*Mp, c=INK); f.sym(Mp[0] + 14, Mp[1] - 8, "M′", size=16)
    A = (420, 108)
    B = (A[0] + L0 * ax_, A[1] + L0 * ay_); Cc = (A[0] + L1 * bx, A[1] + L1 * by)
    f.arrow(*A, *B, c=GREEN, w=2.4); f.arrow(*A, *Cc, c=GREEN, w=2.4)
    f.arrow(*B, *Cc, c=RED, w=2.8)
    f.sym((B[0] + Cc[0]) / 2 + 24, (B[1] + Cc[1]) / 2 + 4, 'Δv', c=RED, size=16)
    f.sym(B[0] - 34, B[1] - 4, 'v(t)', c=GREEN, size=13)
    f.sym(Cc[0] - 62, Cc[1] + 2, 'v(t+Δt)', c=GREEN, size=13)
    f.dot(*A, r=3, c=INK)
    f.note(455, 240, 'vecteurs reportés à la même origine', c=MUTE, size=12)
    f.save('acceleration.svg')


# ───────────────────────── 9. signe de a·v ─────────────────────────
def av():
    f = Fig(720, 250)
    for k, (title, col, tang) in enumerate((('accéléré', GREEN, 0.75), ('ralenti', RED, -0.75), ('uniforme', BLUE, 0.0))):
        ox = 120 + 240 * k
        cx, cy, R = ox, 250, 150
        a0, a1 = math.radians(52), math.radians(128)
        arc = [(cx + R * math.cos(a0 + (a1 - a0) * i / 40), cy - R * math.sin(a0 + (a1 - a0) * i / 40)) for i in range(41)]
        f.path(arc, c=MUTE, w=2)
        th = math.radians(95)
        M = (cx + R * math.cos(th), cy - R * math.sin(th))
        tx, ty = math.sin(th), math.cos(th)            # sens horaire à l'écran : vers la droite
        nx, ny = -math.cos(th), math.sin(th)           # vers le centre
        f.arrow(*M, M[0] + 82 * tx, M[1] + 82 * ty, c=GREEN, w=2.6); f.sym(M[0] + 82 * tx + 10, M[1] + 82 * ty - 6, 'v', c=GREEN, size=16, vec=True)
        an, at = 52, 52 * tang
        A = (M[0] + an * nx + at * tx, M[1] + an * ny + at * ty)
        f.arrow(*M, *A, c=RED, w=2.6); f.sym(A[0] + (12 if at >= 0 else -12), A[1] + 14, 'a', c=RED, size=16, vec=True)
        f.dot(*M, c=INK)
        f.note(ox, 28, 'mouvement ' + title, c=col, size=14, bold=True)
        sign = '&gt; 0' if tang > 0 else ('&lt; 0' if tang < 0 else '= 0')
        f.text(ox, 232, f'<tspan style="font-style:italic">a</tspan> · <tspan style="font-style:italic">v</tspan> {sign}', c=INK, size=16, italic=False)
    f.save('av.svg')


# ───────────────────────── 10. mouvements rectilignes : chronophotographies ─────────────────────────
def rectiligne():
    f = Fig(640, 230)
    rows = (('uniforme', lambda t: 60 + 500 * t, BLUE, 'écarts égaux'),
            ('uniformément accéléré', lambda t: 60 + 500 * t * t, GREEN, 'écarts croissants'),
            ('uniformément ralenti', lambda t: 60 + 500 * (2 * t - t * t), RED, 'écarts décroissants'))
    for k, (name, fn, col, cm) in enumerate(rows):
        y = 52 + 66 * k
        f.arrow(40, y, 610, y, c=MUTE, w=1.4, head=8)
        f.sym(618, y + 16, 'x', size=14, c=MUTE)
        for i in range(8):
            f.dot(fn(i / 7), y, r=5, c=col, fill=col if i == 7 else '#fff')
        f.note(40, y - 16, name, c=col, size=13, anchor='start', bold=True)
        f.note(600, y - 16, cm, c=MUTE, size=12, anchor='end')
    f.note(320, 222, 'positions relevées à intervalles de temps égaux', c=MUTE, size=12)
    f.save('rectiligne.svg')


# ───────────────────────── 11. graphes du mouvement uniformément varié ─────────────────────────
def graphes():
    f = Fig(690, 240)
    for k, (lab, fn, col) in enumerate((('x(t)', lambda t: 0.12 + 0.25 * t + 0.55 * t * t, BLUE),
                                        ('v(t)', lambda t: 0.25 + 0.6 * t, GREEN),
                                        ('a(t)', lambda t: 0.55, RED))):
        ox, oy = 50 + 222 * k, 196
        f.arrow(ox, oy, ox + 176, oy, w=1.4, head=7); f.sym(ox + 172, oy + 18, 't', size=14)
        f.arrow(ox, oy, ox, oy - 160, w=1.4, head=7)
        f.sym(ox + 26, oy - 152, lab, c=col, size=15)
        pts = [(ox + 160 * t / 30, oy - 150 * fn(t / 30)) for t in range(31)]
        f.path(pts, c=col, w=2.6)
        f.dot(*pts[0], r=3.2, c=col)
        ini = ('x', '0') if k == 0 else (('v', '0') if k == 1 else ('a', '0'))
        f.sym(ox - 16, pts[0][1] + 4, ini[0], sub=ini[1], size=14, c=col)
        f.note(ox + 80, 228, ('parabole', 'droite de pente a₀', 'constante')[k], c=MUTE, size=12.5)
    f.save('graphes.svg')


# ───────────────────────── 12. base polaire sur la base cartésienne ─────────────────────────
def base_polaire():
    f = Fig(340, 300)
    ox, oy, R = 155, 170, 110
    f.arrow(ox - 135, oy, ox + 165, oy, w=1.4, head=8); f.arrow(ox, oy + 118, ox, oy - 150, w=1.4, head=8)
    f.circle(ox, oy, R, c=MUTE, w=1.2, dash='4 4')
    th = math.radians(35)
    f.arrow(ox, oy, ox + R, oy, c=INK, w=2.6); f.sym(ox + R + 16, oy + 22, 'u', sub='x', size=15, vec=True)
    f.arrow(ox, oy, ox, oy - R, c=INK, w=2.6); f.sym(ox + 18, oy - R - 6, 'u', sub='y', size=15, vec=True)
    ur = (ox + R * math.cos(th), oy - R * math.sin(th)); ut = (ox - R * math.sin(th), oy - R * math.cos(th))
    f.line(ur[0], ur[1], ur[0], oy, c=MUTE, w=1.1, dash='3 3'); f.line(ur[0], ur[1], ox, ur[1], c=MUTE, w=1.1, dash='3 3')
    f.arrow(ox, oy, *ur, c=AMBER, w=2.8); f.sym(ur[0] + 18, ur[1] - 2, 'u', sub='r', c=AMBER, size=15, vec=True)
    f.arrow(ox, oy, *ut, c=AMBER, w=2.8); f.sym(ut[0] - 18, ut[1] - 4, 'u', sub='θ', c=AMBER, size=15, vec=True)
    f.arc(ox, oy, 40, 0, 35, c=TEAL); f.sym(ox + 54, oy - 12, 'θ', c=TEAL, size=15)
    f.arc(ox, oy, 62, 90, 125, c=TEAL); f.sym(ox - 24, oy - 74, 'θ', c=TEAL, size=15)
    f.note(ur[0] - 22, oy + 17, 'cos θ', c=MUTE, size=12); f.note(ox - 8, ur[1] + 16, 'sin θ', c=MUTE, size=12, anchor='end')
    f.save('base-polaire.svg')


# ───────────────────────── 13. mouvement circulaire : composantes de l'accélération ─────────────────────────
def circulaire():
    f = Fig(420, 360)
    cx, cy, R = 195, 205, 118
    f.circle(cx, cy, R, c=MUTE, w=2)
    f.line(cx - 150, cy, cx + 170, cy, c=GRID, w=1.2); f.line(cx, cy + 140, cx, cy - 160, c=GRID, w=1.2)
    f.dot(cx, cy, r=3, c=INK); f.sym(cx - 12, cy + 16, 'O', size=15)
    th = math.radians(48)
    M = (cx + R * math.cos(th), cy - R * math.sin(th))
    f.line(cx, cy, *M, c=VIOLET, w=1.8); f.sym(cx + 0.2 * R * math.cos(th) - 14, cy - 0.2 * R * math.sin(th) - 8, 'R', c=VIOLET, size=15)
    f.arc(cx, cy, 34, 0, 48, c=AMBER); f.sym(cx + 54, cy - 12, 'θ(t)', c=AMBER, size=14)
    ur = (math.cos(th), -math.sin(th)); ut = (-math.sin(th), -math.cos(th))
    f.arrow(*M, M[0] + 46 * ur[0], M[1] + 46 * ur[1], c=AMBER, w=2.2, head=8); f.sym(M[0] + 46 * ur[0] + 14, M[1] + 46 * ur[1] + 4, 'u', sub='r', c=AMBER, size=14, vec=True)
    f.arrow(*M, M[0] + 104 * ut[0], M[1] + 104 * ut[1], c=GREEN, w=2.8); f.sym(M[0] + 104 * ut[0] - 16, M[1] + 104 * ut[1] + 4, 'v', c=GREEN, size=17, vec=True)
    ar, at = -56, 50
    A = (M[0] + ar * ur[0] + at * ut[0], M[1] + ar * ur[1] + at * ut[1])
    Ar = (M[0] + ar * ur[0], M[1] + ar * ur[1]); At = (M[0] + at * ut[0], M[1] + at * ut[1])
    f.line(*Ar, *A, c=RED, w=1.1, dash='3 3'); f.line(*At, *A, c=RED, w=1.1, dash='3 3')
    f.arrow(*M, *Ar, c=RED, w=1.8, head=7, dash='6 3'); f.arrow(*M, *At, c=RED, w=1.8, head=7, dash='6 3')
    f.arrow(*M, *A, c=RED, w=2.8); f.sym(A[0] - 14, A[1] + 6, 'a', c=RED, size=17, vec=True)
    f.sym(Ar[0] + 20, Ar[1] + 12, 'a', sub='r', c=RED, size=14)
    f.sym(At[0] + 16, At[1] - 10, 'a', sub='θ', c=RED, size=14)
    f.dot(*M, c=BLUE); f.sym(M[0] + 18, M[1] + 18, 'M', c=BLUE, size=17)
    f.save('circulaire.svg')


# ───────────────────────── 14. mouvement circulaire uniforme ─────────────────────────
def circulaire_uniforme():
    f = Fig(360, 320)
    cx, cy, R = 180, 165, 108
    f.circle(cx, cy, R, c=MUTE, w=2)
    f.dot(cx, cy, r=3, c=INK); f.sym(cx + 12, cy + 16, 'O', size=15)
    for k, deg in enumerate((35, 155, 275)):
        th = math.radians(deg)
        M = (cx + R * math.cos(th), cy - R * math.sin(th))
        ut = (-math.sin(th), -math.cos(th)); ur = (math.cos(th), -math.sin(th))
        f.line(cx, cy, *M, c=GRID, w=1.2, dash='4 4')
        f.arrow(*M, M[0] + 74 * ut[0], M[1] + 74 * ut[1], c=GREEN, w=2.6)
        f.arrow(*M, M[0] - 56 * ur[0], M[1] - 56 * ur[1], c=RED, w=2.6)
        f.dot(*M, c=BLUE)
        f.sym(M[0] + 16 * ur[0], M[1] + 16 * ur[1] + 5, 'M', sub=str(k + 1), c=BLUE, size=15)
    f.sym(cx + R * math.cos(math.radians(35)) - 62, cy - R * math.sin(math.radians(35)) - 60, 'v', c=GREEN, size=16, vec=True)
    f.sym(cx + 44, cy - 44, 'a', c=RED, size=16, vec=True)
    f.note(cx, 312, 'même norme de vitesse, accélération vers le centre', c=MUTE, size=12)
    f.save('circulaire-uniforme.svg')


# ───────────────────────── 15. application : le ballon-sonde ─────────────────────────
def ballon():
    f = Fig(460, 310)
    ox, oy = 60, 270
    f.arrow(ox - 20, oy, ox + 370, oy, w=1.5, head=8); f.sym(ox + 376, oy + 18, 'x', size=15)
    f.arrow(ox, oy + 16, ox, oy - 245, w=1.5, head=8); f.sym(ox - 14, oy - 238, 'z', size=15)
    f.sym(ox - 12, oy + 16, 'O', size=15)
    # x = v0 t²/τ, z = v0 t  →  x = z²/(v0 τ)
    pts = [(ox + 330 * (k / 60) ** 2, oy - 220 * (k / 60)) for k in range(61)]
    f.path(pts, c=BLUE, w=2.4)
    for t in (0.25, 0.5, 0.75):
        f.dot(ox + 330 * t * t, oy - 220 * t, r=3.2, c=BLUE, fill='#fff')
    t = 0.62
    M = (ox + 330 * t * t, oy - 220 * t)
    vx, vz = 2 * 330 * t, 220                        # dérivées (unités écran)
    k = 0.21
    f.line(M[0], M[1], M[0] + k * vx, M[1], c=GREEN, w=1.1, dash='3 3'); f.line(M[0] + k * vx, M[1], M[0] + k * vx, M[1] - k * vz, c=GREEN, w=1.1, dash='3 3')
    f.arrow(*M, M[0] + k * vx, M[1] - k * vz, c=GREEN, w=2.8); f.sym(M[0] + k * vx + 12, M[1] - k * vz - 4, 'v', c=GREEN, size=17, vec=True)
    f.arrow(M[0], M[1], M[0] + 62, M[1], c=RED, w=2.8); f.sym(M[0] + 50, M[1] + 22, 'a', c=RED, size=17, vec=True)
    f.dot(*M, c=BLUE); f.sym(M[0] - 14, M[1] - 8, 'M', c=BLUE, size=17)
    for y in (0.3, 0.55, 0.8):
        L = 36 + 70 * y
        f.arrow(ox + 250, oy - 220 * y, ox + 250 + L, oy - 220 * y, c=MUTE, w=1.4, head=7)
    f.note(ox + 322, oy - 12, 'vent', c=MUTE, size=12)
    f.note(ox + 150, oy - 228, 'trajectoire : arc de parabole', c=BLUE, size=12.5)
    f.save('ballon.svg')


# ───────────────────────── 16. application : l'enfant sur le manège ─────────────────────────
def manege():
    f = Fig(440, 320)
    o, s = (215, 250), 118
    axes3(f, o, s, L=(1.45, 1.5, 1.55))
    R, h0, h1 = 1.0, 0.72, 0.16
    base = [P3(o, s, R * math.cos(a), R * math.sin(a), 0) for a in [2 * math.pi * k / 90 for k in range(91)]]
    f.path(base, c=MUTE, w=1.3, dash='4 4')
    mean = [P3(o, s, R * math.cos(a), R * math.sin(a), h0) for a in [2 * math.pi * k / 90 for k in range(91)]]
    f.path(mean, c=GRID, w=1.3)
    traj = [P3(o, s, R * math.cos(a), R * math.sin(a), h0 + h1 * math.cos(4 * a)) for a in [2 * math.pi * k / 240 for k in range(241)]]
    f.path(traj, c=BLUE, w=2.4)
    a = math.radians(40)
    z = h0 + h1 * math.cos(4 * a)
    M, H = P3(o, s, R * math.cos(a), R * math.sin(a), z), P3(o, s, R * math.cos(a), R * math.sin(a), 0)
    f.line(*o, *H, c=VIOLET, w=1.8); f.line(*H, *M, c=MUTE, w=1.2, dash='5 4')
    mid = P3(o, s, 0.55 * R * math.cos(a), 0.55 * R * math.sin(a), 0); f.sym(mid[0] + 4, mid[1] + 18, 'R', c=VIOLET, size=15)
    arc = [P3(o, s, 0.34 * math.cos(b), 0.34 * math.sin(b), 0) for b in [a * k / 14 for k in range(15)]]
    f.path(arc, c=AMBER, w=1.5); f.sym(arc[8][0] - 8, arc[8][1] + 18, 'θ', c=AMBER, size=14)
    f.dot(*M, c=BLUE); f.sym(M[0] + 16, M[1] - 6, 'M', c=BLUE, size=17)
    zt = P3(o, s, 0, 0, h0); f.line(zt[0] - 5, zt[1], zt[0] + 5, zt[1], c=INK, w=1.4); f.sym(zt[0] - 18, zt[1] + 5, 'h', sub='0', size=14)
    f.note(330, 300, 'quatre oscillations par tour', c=BLUE, size=12.5)
    f.save('manege.svg')


# ───────────────────────── 17. accélération dans la base de Frenet ─────────────────────────
def frenet_acc():
    f = Fig(520, 280)
    f.arrow(36, 250, 500, 250, w=1.5, head=8); f.sym(506, 268, 'x', size=15)
    f.arrow(48, 262, 48, 24, w=1.5, head=8); f.sym(34, 30, 'y', size=15)
    fn = lambda t: (70 + 400 * t, 225 - 150 * math.sin(math.pi * t * 0.95))
    f.path([fn(k / 120) for k in range(121)], c=MUTE, w=2)
    tM = 0.3
    M = fn(tM)
    (tx, ty), (nx, ny), rho = frenet_frame(fn, tM)
    at, an = 70, 78
    T = (M[0] + at * tx, M[1] + at * ty); N = (M[0] + an * nx, M[1] + an * ny); A = (T[0] + an * nx, T[1] + an * ny)
    f.line(*T, *A, c=RED, w=1.1, dash='3 3'); f.line(*N, *A, c=RED, w=1.1, dash='3 3')
    f.arrow(*M, M[0] + 132 * tx, M[1] + 132 * ty, c=GREEN, w=2.6); f.sym(M[0] + 132 * tx + 14, M[1] + 132 * ty + 2, 'v', c=GREEN, size=17, vec=True)
    f.arrow(*M, *T, c=RED, w=2, head=7); f.sym(T[0] - 26, T[1] - 4, 'a', sub='t', c=RED, size=15, vec=True)
    f.arrow(*M, *N, c=RED, w=2, head=7); f.sym(N[0] - 20, N[1] + 8, 'a', sub='n', c=RED, size=15, vec=True)
    f.arrow(*M, *A, c=RED, w=2.8); f.sym(A[0] + 14, A[1] + 8, 'a', c=RED, size=17, vec=True)
    f.dot(*M, c=BLUE); f.sym(M[0] - 14, M[1] - 8, 'M', c=BLUE, size=17)
    f.note(430, 176, 'trajectoire', c=MUTE, size=12.5)
    f.save('frenet-acc.svg')


if __name__ == '__main__':
    print('Figures →', os.path.normpath(OUT))
    for fn in (referentiel, cartesiennes, cylindriques, polaires, spheriques, frenet, vitesse, acceleration, av,
               rectiligne, graphes, base_polaire, circulaire, circulaire_uniforme, ballon, manege, frenet_acc):
        fn()
