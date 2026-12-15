# -*- coding: utf-8 -*-
"""
retheme.py — convertit un diaporama de l'ancienne charte « salle de rédaction »
(encre / papier journal, Archivo Black en capitales, Georgia, Courier) vers la
charte commune de deck.css (bleu nuit / blanc, Archivo, Source Sans 3,
IBM Plex Mono) et le branche sur deck.css + deck.js.

Usage :  python retheme.py ressources/*.html
Idempotent : une page déjà convertie (elle référence deck.css) est ignorée.

Ce que fait le script, page par page :
  1. remplace la palette et les polices du :root ;
  2. « refroidit » les gris chauds écrits en dur (texte, filets, fonds) :
     même luminosité, donc même contraste, mais teinte bleutée ;
  3. retire les capitales forcées des titres (text-transform:uppercase)
     dans les règles qui utilisent la police de titre ;
  4. remplace le lien Google Fonts ;
  5. ajoute deck.css et deck.js à la fin du <head>.
Il n'ajoute ni ne retire aucun contenu.
"""
import colorsys
import io
import re
import sys

CR, LF = chr(13), chr(10)

ROOT_VARS = {
    '--ink': '#0b1b3b',
    '--paper': '#f7f9fc',
    '--paper-2': '#e9eef6',
    '--signal': '#2563f0',
    '--signal-dk': '#1740b0',
    '--muted': '#5b6880',
    '--green': '#0f8a4b',
}
# Valeurs exactes de l'ancienne charte -> nouvelle (hors :root aussi)
EXACT_HEX = {
    '14110d': '0b1b3b',   # encre
    'e9e4d8': 'eaf0fa',   # papier, employé comme couleur de texte sur fond sombre
    'ddd6c5': 'dde5f2',
    '10233f': '15316c',   # cœur des dégradés des écrans d'ouverture
    '1f5cff': '2563f0',   # bleu signal
    '123bab': '1740b0',
    'b5301f': 'c0281a',   # rouge
    '12924f': '0f8a4b',   # vert
    '6c6355': '5b6880',   # gris de légende
}
EXACT_RGB = {
    (233, 228, 216): (214, 226, 248),
    (20, 17, 13): (11, 27, 59),
    (31, 92, 255): (37, 99, 240),
    (181, 48, 31): (192, 40, 26),
    (18, 146, 79): (15, 138, 75),
}
# Largeur du « 0 » (en em) des anciennes polices, mesurée dans Chromium
CH_SERIF, CH_MONO, CH_DISPLAY = 0.6138, 0.6, 0.6669   # Georgia, Courier New, Archivo Black
FONTS_OLD = 'https://fonts.googleapis.com/css2?family=Archivo+Black&display=swap'
FONTS_NEW = ('https://fonts.googleapis.com/css2?family=Archivo:wght@800'
             '&family=IBM+Plex+Mono:wght@400;500;600'
             '&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400;1,700&display=swap')
INJECT = ('<link rel="stylesheet" href="deck.css?v=1">' + LF +
          '<script src="deck.js?v=1"></script>' + LF)


def cool(r, g, b):
    """Gris chaud -> gris bleuté de même luminosité. Renvoie None si la couleur n'est pas un gris chaud."""
    h, l, s = colorsys.rgb_to_hls(r / 255.0, g / 255.0, b / 255.0)
    H, S, L = h * 360, s * 100, l * 100
    if not (15 <= H <= 75):
        return None
    if not ((4 <= S <= 45) or L >= 93):
        return None
    if L >= 93:
        s2 = 0.45
    elif L >= 50:
        s2 = min(0.40, s + 0.08)
    else:
        s2 = min(0.45, s + 0.14)
    r2, g2, b2 = colorsys.hls_to_rgb(220 / 360.0, l, s2)
    return int(round(r2 * 255)), int(round(g2 * 255)), int(round(b2 * 255))


HEX = re.compile(r'(?<![&\w])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])')
RGB = re.compile(r'(rgba?\(\s*)(\d+)(\s*,\s*)(\d+)(\s*,\s*)(\d+)')


def convert(path):
    raw = io.open(path, encoding='utf-8', newline='').read()
    if 'deck.css' in raw:
        return None
    eol = CR + LF if (CR + LF) in raw else LF
    s = raw.replace(CR + LF, LF)
    stats = {}

    # ---- 1. :root -------------------------------------------------------
    m = re.search(r':root\s*\{.*?\n\s*\}', s, re.S)
    assert m, 'pas de :root dans ' + path
    root = m.group(0)
    for name, val in ROOT_VARS.items():
        root, n = re.subn(r'(' + re.escape(name) + r'\s*:\s*)#[0-9a-fA-F]{3,6}', r'\g<1>' + val, root, count=1)
        stats[name] = n
    root = re.sub(r'(--alarm\s*:\s*)#b5301f', r'\g<1>#c0281a', root)
    root = root.replace("'Archivo Black', 'Arial Black', Impact", "'Archivo', 'Arial Black', 'Segoe UI', Arial")
    root = root.replace("'Archivo Black','Arial Black',Impact", "'Archivo','Arial Black','Segoe UI',Arial")
    root = root.replace("'Georgia', 'Times New Roman'", "'Source Sans 3', 'Segoe UI', 'Helvetica Neue', Arial")
    root = root.replace("'Georgia','Times New Roman'", "'Source Sans 3','Segoe UI','Helvetica Neue',Arial")
    root = re.sub(r"(--serif\s*:[^;]*?),\s*serif\s*;", r"\1,sans-serif;", root)
    root = root.replace("'Courier New'", "'IBM Plex Mono','Cascadia Mono',Consolas,'Courier New'")
    s = s[:m.start()] + '\x00ROOT\x00' + s[m.end():]

    # ---- 2. couleurs en dur ---------------------------------------------
    seen = {}

    def hexsub(mm):
        h = mm.group(1).lower()
        full = h if len(h) == 6 else ''.join(c * 2 for c in h)
        if full in EXACT_HEX:
            new = EXACT_HEX[full]
        else:
            c = cool(*[int(full[i:i + 2], 16) for i in (0, 2, 4)])
            if c is None:
                return mm.group(0)
            new = '%02x%02x%02x' % c
        seen['#' + full] = '#' + new
        return '#' + new

    def rgbsub(mm):
        t = (int(mm.group(2)), int(mm.group(4)), int(mm.group(6)))
        new = EXACT_RGB.get(t) or cool(*t)
        if new is None:
            return mm.group(0)
        seen['rgb%s' % (t,)] = 'rgb%s' % (new,)
        return '%s%d%s%d%s%d' % (mm.group(1), new[0], mm.group(3), new[1], mm.group(5), new[2])

    s = HEX.sub(hexsub, s)
    s = RGB.sub(rgbsub, s)
    stats['couleurs'] = len(seen)

    # ---- 3. capitales forcées des titres --------------------------------
    def block(mm):
        b = mm.group(0)
        if 'var(--display)' in b and 'text-transform:uppercase' in b:
            stats['capitales'] = stats.get('capitales', 0) + 1
            b = re.sub(r'\s*text-transform:uppercase;?', '', b)
        return b

    head_end = s.find('</style>')
    s = re.sub(r'\{[^{}]*\}', block, s[:head_end]) + s[head_end:]

    # ---- 3 bis. largeurs en « ch » ----------------------------------------
    # 1ch = largeur du « 0 » de la police. Les nouvelles polices ont un zéro
    # plus étroit : sans correction, chaque colonne de texte rétrécit de 18 %
    # et les écrans calibrés débordent. On fige donc l'ancienne largeur en em.
    CH = re.compile(r'(?<![\w.])(\d*\.?\d+)ch\b')

    def chfix(css, ratio):
        def one(mm):
            stats['ch'] = stats.get('ch', 0) + 1
            return ('%.2f' % (float(mm.group(1)) * ratio)).rstrip('0').rstrip('.') + 'em'
        return CH.sub(one, css)

    def chblock(mm):
        b = mm.group(0)
        if 'ch' not in b:
            return b
        ratio = CH_MONO if 'var(--mono)' in b else CH_DISPLAY if 'var(--display)' in b else CH_SERIF
        return chfix(b, ratio)

    head_end = s.find('</style>')
    s = re.sub(r'\{[^{}]*\}', chblock, s[:head_end]) + s[head_end:]
    s = re.sub(r'style="[^"]*"', lambda mm: chfix(mm.group(0), CH_SERIF), s)

    s = s.replace('\x00ROOT\x00', root)

    # ---- 4. polices ------------------------------------------------------
    assert s.count(FONTS_OLD) == 1, 'lien Google Fonts inattendu dans ' + path
    s = s.replace(FONTS_OLD, FONTS_NEW)

    # ---- 5. deck.css + deck.js ------------------------------------------
    # (la séance miroir n'a pas de scène : elle héberge deux diaporamas dans des cadres)
    assert s.count('</head>') == 1
    if 'class="stage' in s:
        s = s.replace('</head>', INJECT + '</head>')
    else:
        s = s.replace('</head>', '<!-- deck.css : charte reprise ici sans mise a l\'echelle -->' + LF + '</head>')

    io.open(path, 'w', encoding='utf-8', newline='').write(s.replace(LF, eol))
    return stats, seen


if __name__ == '__main__':
    allseen = {}
    for p in sys.argv[1:]:
        r = convert(p)
        name = p.replace('\\', '/').split('/')[-1]
        if r is None:
            print('%-24s deja converti' % name)
            continue
        stats, seen = r
        allseen.update(seen)
        missing = [k for k in ROOT_VARS if not stats.get(k) and k != '--green']
        print('%-24s couleurs=%-3d capitales=%-3d ch=%-3d %s' % (name, stats['couleurs'], stats.get('capitales', 0), stats.get('ch', 0),
                                                       ('ROOT MANQUANT: ' + ','.join(missing)) if missing else ''))
    print('---', len(allseen), 'couleurs distinctes converties')
