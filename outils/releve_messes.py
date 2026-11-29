#!/usr/bin/env python3
"""Relève sur MessesInfo les célébrations annoncées dans le Var et met à jour messes.json.

Usage (depuis la racine du projet) :
    python3 outils/releve_messes.py                 # d'aujourd'hui (heure de Paris) au 25 décembre 2026
    python3 outils/releve_messes.py 2026-12-20 2026-12-25

Seuls les jours relevés sont remplacés : les jours passés et les messes déjà dites aujourd'hui
restent tels qu'ils sont dans messes.json. Le fichier n'est réécrit que si les horaires ont changé.
Les pages brutes sont gardées dans outils/cache/<date du relevé>/.
"""
import collections, datetime, html, json, os, re, subprocess, sys, time, unicodedata, urllib.parse, zoneinfo

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARIS = zoneinfo.ZoneInfo("Europe/Paris")
MAINTENANT = datetime.datetime.now(PARIS)
AUJOURDHUI = MAINTENANT.date()
CACHE = os.path.join(RACINE, "outils", "cache", AUJOURDHUI.isoformat())
SORTIE = os.path.join(RACINE, "messes.json")
PREMIER, DERNIER = datetime.date(2026, 11, 29), datetime.date(2026, 12, 25)
UA = "avent-en-provence/1.0"
ALIAS = {"PLAN DE LA TOUR": "Le Plan-de-la-Tour", "SAINTE ANNE D EVENOS": "Évenos", "LE BROUSSAN": "Évenos"}


def page(requete, numero):
    url = "https://messes.info/horaires/" + urllib.parse.quote(requete) + (f"?page={numero}" if numero else "")
    r = subprocess.run(["curl", "-sS", "-m", "40", "-L", "-A", UA, "-w", "\n%{http_code}", url], capture_output=True)
    brut = r.stdout.decode("utf8", "replace")
    return brut.rsplit("\n", 1)[-1], brut.rsplit("\n", 1)[0]


def celebrations(source):
    out = []
    for a in re.findall(r'<article itemscope itemtype="http://schema.org/Event">(.*?)</article>', source, re.S):
        g = lambda motif: (re.search(motif, a, re.S) or [None, ""])[1]
        avant = a.split('<meta itemprop="startDate"')[0]
        out.append({"dt": g(r'itemprop="startDate" content="([^"]+)"'), "lieu": html.unescape(g(r'itemprop="name">(.*?)</span>')),
                    "href": g(r'<h4><a href="([^"]+)"'), "ville": html.unescape(g(r'itemprop="addressLocality">(.*?)</span>')),
                    "cp": g(r'itemprop="postalCode">(.*?)</span>'),
                    "extra": [html.unescape(re.sub(r"<[^>]+>", "", x)).strip() for x in re.findall(r"<div>(.*?)</div>", avant, re.S) if x.strip()]})
    return out


def relever(debut, fin):
    os.makedirs(CACHE, exist_ok=True)
    jour = debut
    while jour <= fin:
        fichier = os.path.join(CACHE, jour.isoformat() + ".json")
        if not os.path.exists(fichier):
            tout, numero = [], 0
            while numero < 60:
                trouvees = None
                for essai in range(5):
                    code, source = page("83 " + jour.strftime("%d/%m/%Y"), numero)
                    if code == "200":
                        trouvees = celebrations(source)
                        break
                    time.sleep(10 + 15 * essai)
                time.sleep(2.2)
                if trouvees is None:
                    sys.exit(f"{jour} : page {numero} inaccessible")
                tout += trouvees
                if len(trouvees) < 25:
                    break
                numero += 1
            json.dump(tout, open(fichier, "w"), ensure_ascii=False)
            print(jour, len(tout), "célébrations", flush=True)
        jour += datetime.timedelta(days=1)


def norme(s):
    s = unicodedata.normalize("NFD", s.upper())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"[-'’.]", " ", s)
    s = re.sub(r"\bSTE\b", "SAINTE", s)
    s = re.sub(r"\bST\b", "SAINT", s)
    return re.sub(r"\s+", " ", s).strip()


def assembler(debut, fin):
    src = open(os.path.join(RACINE, "src", "communes.js"), encoding="utf8").read()
    communes = json.loads(src[src.index("= [") + 2:src.rindex("]") + 1])
    par_nom = {norme(c[0]): c[0] for c in communes}
    par_cp = collections.defaultdict(list)
    for c in communes:
        par_cp[c[1]].append(c[0])

    def commune(ville, cp):
        n = norme(ville)
        if n in par_nom: return par_nom[n]
        if n in ALIAS: return ALIAS[n]
        for k, v in par_nom.items():
            if k.startswith(n + " ") or n.startswith(k + " "): return v
        if cp in ("83000", "83100", "83200"): return "Toulon"
        if len(par_cp.get(cp, [])) == 1: return par_cp[cp][0]
        return None

    def note(texte):
        texte = re.sub(r"\s+", " ", texte).strip(" .")
        return "" if texte in ("0", "Eglise", "Français", "Messe dominicale", "Messe") else texte[:90]

    # ce que contient déjà messes.json, chaque célébration étant rattachée à son église
    ancien = json.load(open(SORTIE, encoding="utf8")) if os.path.exists(SORTIE) else {"eglises": [], "jours": {}}
    avant = {d: [(l[0], tuple(ancien["eglises"][l[1]]), l[2] if len(l) > 2 else "") for l in lignes]
             for d, lignes in ancien["jours"].items()}

    releve, inconnues = {}, collections.Counter()
    jour = debut
    while jour <= fin:
        d = jour.isoformat()
        lignes, vues = [], set()
        for e in json.load(open(os.path.join(CACHE, d + ".json"))):
            if not e["dt"].startswith(d): continue
            notes = " · ".join(x for x in (note(n) for n in e["extra"]) if x)
            if re.search(r"pas de messe|annul", notes, re.I): continue
            c = commune(e["ville"], e["cp"])
            if not c:
                inconnues[(e["ville"], e["cp"])] += 1
                continue
            cle = e["href"]
            eglise = (re.sub(r"\s+", " ", e["lieu"]).strip(), c, cle.rsplit("/", 2)[-2] + "/" + cle.rsplit("/", 1)[-1])
            h, m = e["dt"][11:16].split(":")
            t = int(h) * 60 + int(m)
            if (t, eglise[2], notes) in vues: continue
            vues.add((t, eglise[2], notes))
            lignes.append((t, eglise, notes))
        if jour == AUJOURDHUI:
            # MessesInfo n'annonce plus les messes déjà dites : on garde celles qu'on connaissait
            minute = MAINTENANT.hour * 60 + MAINTENANT.minute
            deja = {(l[0], l[1][2], l[2]) for l in lignes}
            lignes += [l for l in avant.get(d, []) if l[0] < minute and (l[0], l[1][2], l[2]) not in deja]
        releve[d] = lignes
        jour += datetime.timedelta(days=1)

    # garde-fou : un relevé anormalement maigre ne remplace pas les horaires publiés
    futurs = [d for d in releve if d > AUJOURDHUI.isoformat() and d in avant]
    connu, trouve = sum(len(avant[d]) for d in futurs), sum(len(releve[d]) for d in futurs)
    if connu >= 40 and trouve < connu * 0.6:
        sys.exit(f"relevé incomplet ({trouve} célébrations au lieu de {connu} connues) : messes.json est laissé tel quel")

    tous = {**avant, **releve}
    eglises, index, jours = [], {}, {}
    for e in ancien["eglises"]:                      # l'ordre connu est conservé, les nouvelles églises vont à la suite
        if e[2] not in index:
            index[e[2]] = len(eglises)
            eglises.append(list(e))
    for d in sorted(tous):
        for t, eglise, notes in tous[d]:
            if eglise[2] not in index:
                index[eglise[2]] = len(eglises)
                eglises.append(list(eglise))
    for d in sorted(tous):
        lignes = sorted(tous[d], key=lambda l: (l[0], eglises[index[l[1][2]]][0]))
        jours[d] = [[t, index[eg[2]], notes] if notes else [t, index[eg[2]]] for t, eg, notes in lignes]

    print(len(jours), "jours,", sum(len(v) for v in jours.values()), "célébrations,", len(eglises), "églises,", len(set(e[1] for e in eglises)), "communes")
    if inconnues: print("localités non rattachées à une commune :", inconnues.most_common(20))
    if eglises == ancien["eglises"] and jours == ancien["jours"]:
        print("aucun changement : messes.json est laissé tel quel")
        return
    sortie = {"releve": AUJOURDHUI.isoformat(), "eglises": eglises, "jours": jours}
    json.dump(sortie, open(SORTIE, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    print("messes.json mis à jour")


if __name__ == "__main__":
    debut = datetime.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else max(AUJOURDHUI, PREMIER)
    fin = datetime.date.fromisoformat(sys.argv[2]) if len(sys.argv) > 2 else DERNIER
    if debut > fin:
        sys.exit(0)
    relever(debut, fin)
    assembler(debut, fin)
