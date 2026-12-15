# -*- coding: utf-8 -*-
"""
reordonner.py — passe les séances de l'ordre d'écriture (génératif d'abord)
à l'ordre du projet de programme « Intelligence artificielle et informatique »
(CSP, 11 décembre 2026) : ouverture, questions 1 à 5, conclusion.

Script à usage unique, gardé comme trace de ce qui a été fait (décembre 2026).
Il refuse de tourner deux fois.

  1. réécrit les phrases-charnières qui supposaient l'ancien ordre ;
  2. renumérote tous les renvois « séance N » / « lesson N » / « 第N课 » ;
  3. refait l'étiquette d'ouverture et le lien « séance précédente » de chaque page.
"""
import io
import re
import sys

ANCIEN = ['intro', 'zoologie', 'token', 'generer', 'se-tester', 'codage', 'la-donnee', 'donnees', 'neurone',
          'se-tester-2', 'chercher', 'internet', 'assistant', 'travailler', 'effort', 'fil', 'synthetique',
          'cout', 'droit', 'choisir']
NOUVEAU = ['intro', 'zoologie',                                   # ouverture
           'codage', 'la-donnee',                                 # question 1
           'fil',                                                 # question 2
           'donnees', 'neurone', 'se-tester-2',                   # question 3
           'token', 'generer', 'se-tester', 'chercher', 'internet', 'assistant', 'travailler', 'effort', 'synthetique',  # question 4
           'cout',                                                # question 5
           'droit', 'choisir']                                    # conclusion
SECTION = {}
for _s, (_fr, _en, _zh) in zip(
        [NOUVEAU[0:2], NOUVEAU[2:4], NOUVEAU[4:5], NOUVEAU[5:8], NOUVEAU[8:17], NOUVEAU[17:18], NOUVEAU[18:20]],
        [('Ouverture', 'Opening', '开篇'), ('Question 1', 'Question 1', '问题一'), ('Question 2', 'Question 2', '问题二'),
         ('Question 3', 'Question 3', '问题三'), ('Question 4', 'Question 4', '问题四'), ('Question 5', 'Question 5', '问题五'),
         ('Conclusion', 'Conclusion', '结语')]):
    for _d in _s:
        SECTION[_d] = (_fr, _en, _zh)
QUIZ = ('se-tester', 'se-tester-2')
NUM = {a: NOUVEAU.index(a) + 1 for a in ANCIEN}
MAP = {i + 1: NUM[a] for i, a in enumerate(ANCIEN)}

TITRE = {
    'intro': ("Où en est l'IA&nbsp;?", "Where does AI stand?", "人工智能到哪一步了？"),
    'zoologie': ("La famille des IA", "The AI family", "人工智能大家族"),
    'codage': ("Coder l'information", "Coding information", ""),
    'la-donnee': ("Qu'est-ce qu'une donnée&nbsp;?", "What is a piece of data?", ""),
    'fil': ("Qui choisit ce que je vois&nbsp;?", "Who chooses what I see?", ""),
    'donnees': ("Comment une IA apprend", "How an AI learns", ""),
    'neurone': ("Le neurone et son réglage", "The neuron and its tuning", ""),
    'se-tester-2': ("Faire un point", "Taking stock", "阶段小结"),
    'token': ("Le prochain mot", "The next word", ""),
    'generer': ("Générer une image, générer un son", "Generating an image, generating a sound", ""),
    'se-tester': ("Faire un point", "Taking stock", ""),
    'chercher': ("Chercher avant de répondre", "Retrieve before answering", ""),
    'internet': ("Internet, le Web et les API", "The Internet, the Web and APIs", ""),
    'assistant': ("Anatomie d'un assistant", "Anatomy of an assistant", ""),
    'travailler': ("Formuler, itérer, vérifier", "Framing, iterating, checking", ""),
    'effort': ("L'effort qu'on évite", "The effort we dodge", ""),
    'synthetique': ("Ce qui n'a jamais eu lieu", "What never happened", ""),
    'cout': ("Ce que ça coûte vraiment", "What it really costs", ""),
    'droit': ("Ce que dit la loi", "What the law says", ""),
}

# ---------------------------------------------------------------------------
# 1. Phrases-charnières : (ancien texte, nouveau texte). Les numéros déjà
#    définitifs sont écrits §N§ pour échapper à la renumérotation de l'étape 2.
# ---------------------------------------------------------------------------
CHARNIERES = {
    'fil': [
        ("de la même grande famille que ceux des séances 8 et 9 — entraîné par descente de gradient, sur des données.",
         "réglé automatiquement à partir de données — la question 3 montrera comment (séances §6§ et §7§)."),
        ("of the same broad family as those in lessons 8 and 9 — trained by gradient descent, on data.",
         "tuned automatically from data — question 3 will show how (lessons §6§ and §7§)."),
        ("Retour à la séance 9", "Le mécanisme, en une phrase"),
        ("Back to lesson 9", "The mechanism, in one sentence"),
        ("Vous connaissez déjà le mécanisme&nbsp;: on définit un nombre, et on règle des millions de paramètres pour le faire monter ou descendre.",
         "Tout part d'un mécanisme simple&nbsp;: on définit un nombre, et on règle des millions de paramètres pour le faire monter ou descendre (séance §7§)."),
        ("You already know the mechanism: define a number, then tune millions of parameters to push it up or down.",
         "It all starts from a simple mechanism: define a number, then tune millions of parameters to push it up or down (lesson §7§)."),
        ("C'est aussi, exactement, la méthode de la séance 15.", "C'est aussi, exactement, ce que détaillera la séance §16§."),
        ("It is also, exactly, the method of lesson 15.", "It is also, exactly, what lesson §16§ will spell out."),
        ('<div class="sub">bloc 1</div>', '<div class="sub">séance §2§</div>'),
        ('<div class="sub">block 1</div>', '<div class="sub">lesson §2§</div>'),
        ('<div class="sub">tout le bloc 3</div>', '<div class="sub">questions 3 et 4, à venir</div>'),
        ('<div class="sub">the whole of block 3</div>', '<div class="sub">questions 3 and 4, still to come</div>'),
        ("Des <b>paramètres</b> réglés par descente de gradient, sur", "Des <b>paramètres</b> réglés automatiquement, sur"),
        ("<b>Parameters</b> tuned by gradient descent, on", "<b>Parameters</b> tuned automatically, on"),
        ("<b>La séance suivante traite exactement de ça.</b>", "<b>La séance §17§ traite exactement de ça.</b>"),
        ("<b>The next lesson is about exactly that.</b>", "<b>Lesson §17§ is about exactly that.</b>"),
    ],
    'donnees': [
        ('On sait maintenant <strong style="color:#fff">ce qu\'elle fait</strong>&nbsp;: prédire le prochain token. Mais personne ne lui a appris',
         'Une IA comme ChatGPT <strong style="color:#fff">écrit</strong>, traduit, calcule. Pourtant personne ne lui a appris'),
        ('We now know <strong style="color:#fff">what it does</strong>: predict the next token. But nobody taught it',
         'An AI like ChatGPT <strong style="color:#fff">writes</strong>, translates, calculates. Yet nobody taught it'),
        ('<div class="sub">rappel de la séance précédente</div>', '<div class="sub">détaillé à la séance §9§</div>'),
        ('<div class="sub">a reminder from the previous lesson</div>', '<div class="sub">covered in detail in lesson §9§</div>'),
        ("la couche promise la dernière fois", "la dernière couche"),
        ("the layer promised last time", "the final layer"),
        ("Réponse à la séance suivante", "Réponse à la séance §12§"),
        ("Answered in the next lesson", "Answered in lesson §12§"),
    ],
    'chercher': [
        ("La séance dernière s'est terminée sur une promesse", "La séance §6§ s'est terminée sur une promesse"),
        ("Last lesson ended on a promise", "Lesson §6§ ended on a promise"),
        ("avec la machinerie de la séance dernière,", "avec la machinerie de la séance §7§,"),
        ("with the machinery of the previous lesson,", "with the machinery of lesson §7§,"),
        ("rappel du bloc 3", "rappel de la question 3"),
        ("recall from block 3", "recall from question 3"),
    ],
    'internet': [
        ("de la séance précédente sont des nombres", "de la séance §7§ sont des nombres"),
        ("le même arbitrage qu'au bloc 3", "le même arbitrage qu'à la séance §3§"),
        ("the same trade-off as in block 3", "the same trade-off as in lesson §3§"),
    ],
    'synthetique': [
        ("La séance précédente a montré comment", "La séance §5§ a montré comment"),
        ("The previous lesson showed how", "Lesson §5§ showed how"),
    ],
    'droit': [
        ("Rappel du bloc 3, vu du droit", "Rappel de la question 3, vu du droit"),
        ("Block 3 revisited, from the legal side", "Question 3 revisited, from the legal side"),
    ],
    'assistant': [
        ("celle du bloc&nbsp;1&nbsp;:", "celle de la séance&nbsp;§2§&nbsp;:"),
        ("exactly block&nbsp;1's:", "exactly lesson&nbsp;§2§'s:"),
        ("C'est le codage du bloc&nbsp;3,", "C'est le codage de la question&nbsp;1,"),
        ("It is block&nbsp;3's encoding,", "It is question&nbsp;1's encoding,"),
        ("la question du bloc&nbsp;7 sérieuse", "la question des dernières séances sérieuse"),
        ("block&nbsp;7's question a serious one", "the final lessons' question a serious one"),
        ("(bloc&nbsp;1)", "(séance&nbsp;§2§)"),
        ("(block&nbsp;1)", "(lesson&nbsp;§2§)"),
        ("'séances 3 à 8'", "'séances §6§ à §10§'"),
        ("'lessons 3 to 8'", "'lessons §6§ to §10§'"),
    ],
    'choisir': [
        ("séances 1 à 4", "séances §9§ et §10§"), ("lessons 1 to 4", "lessons §9§ and §10§"),
        ("séances 5 à 7", "séances §3§ et §4§"), ("lessons 5 to 7", "lessons §3§ and §4§"),
    ],
}

SEP = r'(?:&nbsp;|\s| )'
REF = re.compile(r"((?:[Ss]éances?|[Ll]essons?|SÉANCES?|LESSONS?)" + SEP + r"+)(\d{1,2})((?:" + SEP + r"*(?:et|and|,)" + SEP + r"*\d{1,2})*)(?!" + SEP + r"*(?:à|to)" + SEP + r"\d)")
ZH = re.compile(r'(第)(\d{1,2})(课)')


def renum(s, stats):
    def one(m):
        nums = [int(m.group(2))] + [int(x) for x in re.findall(r'\d+', m.group(3))]
        if any(n not in MAP for n in nums):
            return m.group(0)
        new = sorted(MAP[n] for n in nums)
        stats['renvois'] = stats.get('renvois', 0) + 1
        out = m.group(1) + str(new[0])
        it = iter(new[1:])
        return out + re.sub(r'\d+', lambda _: str(next(it)), m.group(3))
    s = REF.sub(one, s)
    s = ZH.sub(lambda m: m.group(1) + str(MAP.get(int(m.group(2)), int(m.group(2)))) + m.group(3), s)
    return s


LIT = r"(`[^`]*`|'(?:[^'\\]|\\.)*')"


def set_i18n(s, key, values):
    """Remplace, dans l'ordre, les valeurs du dictionnaire de traduction pour cette clé."""
    it = iter(values)
    n = [0]

    def one(m):
        try:
            v = next(it)
        except StopIteration:
            return m.group(0)
        n[0] += 1
        return m.group(1) + '`' + v + '`'
    s = re.sub(r"('" + re.escape(key) + r"'\s*:\s*)" + LIT, one, s)
    return s, n[0]


def traiter(d, path):
    raw = io.open(path, encoding='utf-8', newline='').read()
    crlf = '\r\n' in raw
    s = raw.replace('\r\n', '\n')
    stats = {}
    assert 'data-ordre="programme"' not in s, d + ' : déjà réordonné'

    # 1. charnières
    for old, new in CHARNIERES.get(d, []):
        assert s.count(old) == 1, '%s : %d occurrence(s) de « %s »' % (d, s.count(old), old[:50])
        s = s.replace(old, new)
        stats['charnieres'] = stats.get('charnieres', 0) + 1

    # 2. renvois numérotés ; pastilles des deux questionnaires
    s = renum(s, stats)
    if d in QUIZ:
        s = re.sub(r'(<b>)(\d{1,2})(</b>(?:&nbsp;|\s)*·)', lambda m: m.group(1) + str(MAP[int(m.group(2))]) + m.group(3), s)
    s = s.replace('§', '')

    n = NUM[d]
    fr, en, zh = SECTION[d]
    # 3 a. étiquette d'ouverture
    if d != 'intro':
        if d in QUIZ:
            tfr, ten, tzh = fr + ' · Faire un point', en + ' · Taking stock', zh + ' · 小结'
        elif d == 'choisir':
            tfr, ten, tzh = 'Conclusion · dernière séance', 'Conclusion · final lesson', ''
        else:
            tfr, ten, tzh = '%s · Séance %d' % (fr, n), '%s · Lesson %d' % (en, n), '%s · 第%d课' % (zh, n)
        s, k = re.subn(r'(<div class="tag"[^>]*data-i18n="s0\.tag"[^>]*>)(.*?)(</div>)', lambda m: m.group(1) + tfr + m.group(3), s, count=1, flags=re.S)
        assert k == 1, d + ' : étiquette FR introuvable'
        s, k = set_i18n(s, 's0.tag', [ten, tzh])
        assert k >= 1, d + ' : étiquette EN introuvable'
        stats['langues'] = k + 1
    # 3 b. lien « séance précédente »
    if n > 1:
        p = NOUVEAU[n - 2]
        pfr, pen, pzh = TITRE[p]
        bfr, ben, bzh = '◂ Séance précédente · ' + pfr, '◂ Previous lesson · ' + pen, '◂ 上一课 · ' + pzh
        s, k = re.subn(r'(<a class="back"[^>]*?)href="[^"]*"([^>]*>)(.*?)(</a>)',
                       lambda m: m.group(1) + 'href="' + p + '.html"' + m.group(2) + bfr + m.group(4), s, count=1, flags=re.S)
        assert k == 1, d + ' : lien retour FR introuvable'
        s, k = set_i18n(s, 's0.back', [ben, bzh])
        assert k >= 1, d + ' : lien retour EN introuvable'
    # marqueur
    s, k = re.subn(r'<html([^>]*)>', lambda m: '<html' + m.group(1) + ' data-ordre="programme" data-seance="%d">' % n, s, count=1)
    assert k == 1
    io.open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
    return stats


if __name__ == '__main__':
    base = sys.argv[1]
    for d in ANCIEN:
        st = traiter(d, base + '/' + d + '.html')
        print('%-12s %2d -> %2d  %-10s charnieres=%-2d renvois=%-3d' % (d, ANCIEN.index(d) + 1, NUM[d], SECTION[d][0], st.get('charnieres', 0), st.get('renvois', 0)))
