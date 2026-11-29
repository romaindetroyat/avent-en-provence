#!/usr/bin/env python3
"""Relève sur MessesInfo les célébrations annoncées dans le Var et écrit messes.json.

Usage (depuis la racine du projet) :
    python3 outils/releve_messes.py                 # du 29 novembre au 25 décembre 2026
    python3 outils/releve_messes.py 2026-12-20 2026-12-25

Les pages brutes sont gardées dans outils/cache/ ; supprimer ce dossier pour forcer un nouveau relevé.
"""
import collections, datetime, html, json, os, re, subprocess, sys, time, unicodedata, urllib.parse

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RACINE, "outils", "cache")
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

    eglises, index, jours, inconnues = [], {}, {}, collections.Counter()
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
            if cle not in index:
                index[cle] = len(eglises)
                eglises.append([re.sub(r"\s+", " ", e["lieu"]).strip(), c, cle.rsplit("/", 2)[-2] + "/" + cle.rsplit("/", 1)[-1]])
            h, m = e["dt"][11:16].split(":")
            t = int(h) * 60 + int(m)
            if (t, index[cle], notes) in vues: continue
            vues.add((t, index[cle], notes))
            lignes.append([t, index[cle], notes] if notes else [t, index[cle]])
        jours[d] = sorted(lignes, key=lambda x: (x[0], eglises[x[1]][0]))
        jour += datetime.timedelta(days=1)
    sortie = {"releve": datetime.date.today().isoformat(), "eglises": eglises, "jours": jours}
    json.dump(sortie, open(os.path.join(RACINE, "messes.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(jours), "jours,", sum(len(v) for v in jours.values()), "célébrations,", len(eglises), "églises,", len(set(e[1] for e in eglises)), "communes")
    if inconnues: print("localités non rattachées à une commune :", inconnues.most_common(20))


if __name__ == "__main__":
    debut = datetime.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else datetime.date(2026, 11, 29)
    fin = datetime.date.fromisoformat(sys.argv[2]) if len(sys.argv) > 2 else datetime.date(2026, 12, 25)
    relever(debut, fin)
    assembler(debut, fin)
