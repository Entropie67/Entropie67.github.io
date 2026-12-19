# -*- coding: utf-8 -*-
"""Assemble le diaporama et produit le polycopié PDF.

    python _outils/figures.py        # régénère fig/*.svg
    python _outils/build.py          # écrit cinematique-COURS.html
    python _outils/build.py --pdf    # écrit aussi Cinematique-Cours.pdf (Chrome + serveur local sur 8765)

Le PDF est l'impression du diaporama lui-même (feuille de style @media print), chargé avec ?pdf=1.
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
URL = "http://localhost:8765/physique/chapitre_1_cinematique/cinematique-COURS.html?pdf=1"

def read(name):
    with open(os.path.join(HERE, name), encoding='utf-8') as f:
        return f.read()

html = read('head.html') + read('body.html') + read('tail.html')
with open(os.path.join(ROOT, 'cinematique-COURS.html'), 'w', encoding='utf-8', newline='\n') as f:
    f.write(html)
print('cinematique-COURS.html :', html.count('<section class="slide'), 'sections,', len(html) // 1024, 'ko')

if '--pdf' in sys.argv:
    out = os.path.join(ROOT, 'Cinematique-Cours.pdf')
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--window-size=1400,900',
                    '--virtual-time-budget=20000', '--run-all-compositor-stages-before-draw',
                    '--print-to-pdf=' + out, URL], check=True, capture_output=True)
    print('Cinematique-Cours.pdf :', os.path.getsize(out) // 1024, 'ko')
