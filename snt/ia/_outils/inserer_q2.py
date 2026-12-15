# -*- coding: utf-8 -*-
"""
inserer_q2.py — insère les trois séances écrites pour la question 2
(algorithme, recommander, attention) et renumérote le reste du parcours.

Avant : 20 séances, « fil » en 5e position.
Après : 23 séances — 5 algorithme, 6 recommander, 7 fil, 8 attention,
        puis tout ce qui suivait décalé de trois rangs.

Script à usage unique, gardé comme trace (décembre 2026), sur le modèle de
reordonner.py. Il refuse de tourner deux fois : il vérifie que chaque page
porte encore son ancien numéro dans data-seance.

  1. réécrit les charnières qui annonçaient l'ancienne séance suivante ;
  2. met à jour les décomptes écrits en toutes lettres ;
  3. renumérote les renvois « séance N » / « lesson N » / « 第N课 »,
     plages « N à M » comprises ;
  4. refait le lien « séance précédente » là où le voisinage a changé.

Les trois nouvelles pages ne sont pas touchées : leurs numéros sont déjà
les bons.
"""
import io
import re
import sys

AVANT = ['intro', 'zoologie', 'codage', 'la-donnee', 'fil', 'donnees', 'neurone', 'se-tester-2',
         'token', 'generer', 'se-tester', 'chercher', 'internet', 'assistant', 'travailler', 'effort',
         'synthetique', 'cout', 'droit', 'choisir']
APRES = ['intro', 'zoologie',                                                   # ouverture
         'codage', 'la-donnee',                                                 # question 1
         'algorithme', 'recommander', 'fil', 'attention',                       # question 2
         'donnees', 'neurone', 'se-tester-2',                                   # question 3
         'token', 'generer', 'se-tester', 'chercher', 'internet', 'assistant',
         'travailler', 'effort', 'synthetique',                                 # question 4
         'cout',                                                                # question 5
         'droit', 'choisir']                                                    # conclusion
NOUVELLES = ('algorithme', 'recommander', 'attention')
QUIZ = ('se-tester', 'se-tester-2')
NUM = {d: APRES.index(d) + 1 for d in APRES}
MAP = {i + 1: NUM[d] for i, d in enumerate(AVANT)}

# ---------------------------------------------------------------------------
# 1 et 2. Remplacements exacts : (ancien, nouveau). Chaque ancien texte doit
#    apparaître une fois et une seule. Les numéros déjà définitifs sont écrits
#    §N§ pour échapper à la renumérotation de l'étape 3.
# ---------------------------------------------------------------------------
TEXTES = {
    'la-donnee': [
        ("Reste à comprendre ce qu'une IA <b>en fait</b> — et pourquoi <b>ce qu'on lui donne</b> détermine tout ce qu'elle saura.",
         "Reste à comprendre ce qu'une machine <b>en fait</b>. Elle ne les regarde pas, ne les comprend pas&nbsp;: elle leur applique <b>des instructions</b>, une à la fois. Lesquelles — et écrites par qui&nbsp;?"),
        ("What is left is to understand what an AI <b>does with it</b> \\u2014 and why <b>what we feed it</b> decides everything it will ever know.",
         "What is left is to understand what a machine <b>does with it</b>. It does not look at data, nor understand it: it applies <b>instructions</b> to it, one at a time. Which ones \\u2014 and written by whom?"),
        ("Séance suivante : qui choisit ce que je vois ? →", "Séance suivante : une instruction après l'autre →"),
        ("Next lesson: who chooses what I see? \\u2192", "Next lesson: one instruction after another \\u2192"),
        ("<b>ce qu'une machine fait de vos données — à commencer par choisir ce que vous voyez.</b>",
         "<b>ce qu'une machine fait de vos données — exécuter des instructions, une à la fois.</b>"),
        ("<b>what a machine does with your data — starting with choosing what you see.</b>",
         "<b>what a machine does with your data — executing instructions, one at a time.</b>"),
    ],
    'fil': [
        ("Le mot «&nbsp;algorithme&nbsp;» sert à désigner ce tri, souvent comme s'il s'agissait d'une entité. C'est un <b>modèle d'apprentissage</b>, réglé automatiquement à partir de données — la question 3 montrera comment (séances 6 et 7). Mais il ne génère rien&nbsp;: <b>il range</b>.",
         "À la séance §6§, la règle de recommandation tenait en trois instructions, écrites à la main. Ici, plus personne ne l'écrit&nbsp;: c'est un <b>modèle</b>, dont les paramètres sont réglés automatiquement à partir de données — la question 3 montrera comment (séances §9§ et §10§). On dit souvent «&nbsp;l'algorithme&nbsp;», comme s'il s'agissait d'une entité. Ce n'en est pas une&nbsp;: <b>c'est un calcul, et il range</b>."),
        ("The word &ldquo;algorithm&rdquo; is used for this sorting, often as if it were a creature. It is a <b>machine-learning model</b>, tuned automatically from data — question 3 will show how (lessons 6 and 7). But it generates nothing: <b>it arranges</b>.",
         "In lesson §6§ the recommendation rule fitted into three instructions, written by hand. Here nobody writes it any more: it is a <b>model</b> whose parameters are tuned automatically from data — question 3 will show how (lessons §9§ and §10§). People say &ldquo;the algorithm&rdquo; as if it were a creature. It is not: <b>it is a computation, and it arranges</b>."),
        ('<p class="ex">vous êtes recommandé par des inconnus qui vous ressemblent</p>',
         '<p class="ex">le premier principe de la séance §6§, à l\'échelle de millions d\'inconnus</p>'),
        ('<p class="ex">you are recommended by strangers who resemble you</p>',
         '<p class="ex">the first principle of lesson §6§, at the scale of millions of strangers</p>'),
        ("Et si ce qu'il<br>vous montre<br>n'existait <em>pas</em>&nbsp;?", "Et qui a<br>choisi ce<br><em>nombre</em>&nbsp;?"),
        ("And what if what<br>it shows you<br>never <em>existed</em>?", "And who<br>chose that<br><em>number</em>?"),
        ("Vous savez maintenant <b>comment</b> le tri se fait, et sur quel nombre. Toute la scène supposait pourtant une chose qui n'est plus garantie&nbsp;: que les publications candidates aient été écrites, filmées ou photographiées par <b>quelqu'un</b>. Un système qui range ce qui retient l'attention, et une machine qui produit à l'infini ce qui retient l'attention&nbsp;: la question n'est plus seulement «&nbsp;qui choisit&nbsp;?&nbsp;», c'est <b>«&nbsp;qui a fait ça, et est-ce que ça a eu lieu&nbsp;?&nbsp;»</b>",
         "Vous savez maintenant <b>comment</b> le tri se fait, et sur quel nombre. Reste la question que la machine ne peut pas poser&nbsp;: <b>pourquoi ce nombre-là&nbsp;?</b> Pourquoi le temps passé, plutôt que ce que vous dites vouloir&nbsp;? La réponse n'est pas technique. Elle tient à une chose très simple, qu'on oublie parce que l'application est gratuite&nbsp;: <b>la façon dont elle gagne de l'argent</b>."),
        ("You now know <b>how</b> the sorting is done, and on what number. Yet the whole scene assumed something that is no longer guaranteed: that the candidate posts were written, filmed or photographed by <b>somebody</b>. A system that ranks whatever holds attention, and a machine that produces whatever holds attention without limit: the question is no longer only &ldquo;who chooses?&rdquo;, it is <b>&ldquo;who made this, and did it happen?&rdquo;</b>",
         "You now know <b>how</b> the sorting is done, and on what number. What is left is the question the machine cannot ask: <b>why that number?</b> Why time spent, rather than what you say you want? The answer is not technical. It comes down to something very simple, which we forget because the app is free: <b>the way it makes money</b>."),
        ("Séance suivante · Comment une IA apprend", "Séance suivante · Qui paie, et pour quoi&nbsp;?"),
        ("Next lesson · How an AI learns", "Next lesson · Who pays, and what for?"),
        ("<b>comment règle-t-on un tel modèle ? Avec des données — beaucoup de données.</b>", "<b>pourquoi ce nombre-là&nbsp;? Il faut suivre l'argent.</b>"),
        ("<b>how is such a model tuned? With data — a great deal of data.</b>", "<b>why that number? Follow the money.</b>"),
    ],
    # décomptes en toutes lettres : le nombre de séances qui précèdent
    'assistant': [
        ("Douze séances pour démonter l'objet", "Seize séances pour démonter l'objet"),
        ("Twelve lessons taking the object apart", "Sixteen lessons taking the object apart"),
    ],
    'synthetique': [
        ("Seize séances pour démonter l'objet", "Dix-neuf séances pour démonter l'objet"),
        ("Sixteen lessons spent taking the object apart", "Nineteen lessons spent taking the object apart"),
    ],
    'cout': [
        ("Seize séances passées à l'intérieur", "Vingt séances passées à l'intérieur"),
        ("Sixteen lessons spent inside", "Twenty lessons spent inside"),
    ],
    'choisir': [
        ("Dix-huit séances.<br>", "Vingt-deux séances.<br>"),
        ("Après dix-huit séances,", "Après vingt-deux séances,"),
        ("Eighteen lessons.<br>", "Twenty-two lessons.<br>"),
        ("After eighteen lessons", "After twenty-two lessons"),
    ],
}

# 4. liens « séance précédente » à refaire : page -> (fichier, titre FR, titre EN)
RETOUR = {
    'fil': ('recommander', "Une règle pour recommander", "A rule for recommending"),
    'donnees': ('attention', "Qui paie, et pour quoi&nbsp;?", "Who pays, and what for?"),
}

SEP = r'(?:&nbsp;|\s| )'
MOT = r"(?:[Ss]éances?|[Ll]essons?|SÉANCES?|LESSONS?)"
PLAGE = re.compile(r"(" + MOT + SEP + r"+)(\d{1,2})(" + SEP + r"*(?:à|to)" + SEP + r"*)(\d{1,2})")
REF = re.compile(r"(" + MOT + SEP + r"+)(\d{1,2})((?:" + SEP + r"*(?:et|and|,)" + SEP + r"*\d{1,2})*)(?!" + SEP + r"*(?:à|to)" + SEP + r"*\d)")
ZH = re.compile(r'(第)(\d{1,2})(课)')


def renum(s, stats):
    def plage(m):
        a, b = int(m.group(2)), int(m.group(4))
        if a not in MAP or b not in MAP:
            return m.group(0)
        stats['plages'] = stats.get('plages', 0) + 1
        return m.group(1) + '§%d§' % MAP[a] + m.group(3) + '§%d§' % MAP[b]

    def one(m):
        nums = [int(m.group(2))] + [int(x) for x in re.findall(r'\d+', m.group(3))]
        if any(n not in MAP for n in nums):
            return m.group(0)
        new = sorted(MAP[n] for n in nums)
        stats['renvois'] = stats.get('renvois', 0) + 1
        it = iter(new[1:])
        return m.group(1) + str(new[0]) + re.sub(r'\d+', lambda _: str(next(it)), m.group(3))
    s = PLAGE.sub(plage, s)          # les plages d'abord, protégées par §
    s = REF.sub(one, s)
    s = ZH.sub(lambda m: m.group(1) + str(MAP.get(int(m.group(2)), int(m.group(2)))) + m.group(3), s)
    return s


def set_i18n(s, key, value):
    return re.subn(r"('" + re.escape(key) + r"'\s*:\s*)(`[^`]*`)", lambda m: m.group(1) + '`' + value + '`', s, count=1)


def traiter(d, path):
    raw = io.open(path, encoding='utf-8', newline='').read()
    crlf = '\r\n' in raw
    s = raw.replace('\r\n', '\n')
    stats = {}
    ancien = AVANT.index(d) + 1
    assert 'data-seance="%d"' % ancien in s, '%s : data-seance="%d" introuvable — script déjà passé ?' % (d, ancien)

    for old, new in TEXTES.get(d, []):
        assert s.count(old) == 1, '%s : %d occurrence(s) de « %s »' % (d, s.count(old), old[:60])
        s = s.replace(old, new)
        stats['textes'] = stats.get('textes', 0) + 1

    s = renum(s, stats)
    if d in QUIZ:
        s, k = re.subn(r'(<b>)(\d{1,2})(</b>(?:&nbsp;|\s)*·)', lambda m: m.group(1) + str(MAP[int(m.group(2))]) + m.group(3), s)
        stats['pastilles'] = k
    s = s.replace('§', '')

    if d in RETOUR:
        p, fr, en = RETOUR[d]
        s, k = re.subn(r'(<a class="back"[^>]*?)href="[^"]*"([^>]*>)(.*?)(</a>)',
                       lambda m: m.group(1) + 'href="' + p + '.html"' + m.group(2) + '◂ Séance précédente · ' + fr + m.group(4), s, count=1, flags=re.S)
        assert k == 1, d + ' : lien retour FR introuvable'
        s, k = set_i18n(s, 's0.back', '◂ Previous lesson · ' + en)
        assert k == 1, d + ' : lien retour EN introuvable'
        stats['retour'] = 1

    s, k = re.subn(r'data-seance="%d"' % ancien, 'data-seance="%d"' % NUM[d], s, count=1)
    assert k == 1
    return (s.replace('\n', '\r\n') if crlf else s), stats


if __name__ == '__main__':
    base = sys.argv[1]
    # Tout est calculé avant la première écriture : si une seule page ne
    # correspond pas à ce qui est attendu, rien n'est modifié.
    sorties = [(d, base + '/' + d + '.html') + traiter(d, base + '/' + d + '.html') for d in AVANT]
    for d, path, texte, st in sorties:
        io.open(path, 'w', encoding='utf-8', newline='').write(texte)
        print('%-12s %2d -> %2d  textes=%-2d renvois=%-3d plages=%d%s' % (
            d, AVANT.index(d) + 1, NUM[d], st.get('textes', 0), st.get('renvois', 0), st.get('plages', 0),
            '  pastilles=%d' % st['pastilles'] if 'pastilles' in st else ''))
