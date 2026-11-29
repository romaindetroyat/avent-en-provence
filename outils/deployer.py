#!/usr/bin/env python3
"""Publie le dossier site/ en production sur Vercel (projet avent-en-provence).

Avant : SITE_URL=https://avent-en-provence.vercel.app/ node build.mjs
Variables : VERCEL_TEAM_ID (obligatoire) ; VERCEL_TOKEN si l'environnement n'injecte pas déjà le jeton.
"""
import hashlib, json, os, subprocess, sys, time

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(RACINE, "site")
EQUIPE = os.environ.get("VERCEL_TEAM_ID") or sys.exit("VERCEL_TEAM_ID manquant")
AUTH = ["-H", "Authorization: Bearer " + os.environ["VERCEL_TOKEN"]] if os.environ.get("VERCEL_TOKEN") else []

fichiers = []
for racine, _, noms in os.walk(SITE):
    for n in sorted(noms):
        chemin = os.path.join(racine, n)
        rel = os.path.relpath(chemin, SITE)
        if rel == "icones/icone-1024.png": continue
        contenu = open(chemin, "rb").read()
        fichiers.append((rel, chemin, hashlib.sha1(contenu).hexdigest(), len(contenu)))
print(len(fichiers), "fichiers,", sum(f[3] for f in fichiers) // 1024, "Ko", flush=True)

for rel, chemin, sha, taille in fichiers:
    for essai in range(4):
        r = subprocess.run(["curl", "-sS", "-m", "120", "-X", "POST", *AUTH, "-H", "Content-Type: application/octet-stream", "-H", "x-vercel-digest: " + sha,
                            "--data-binary", "@" + chemin, "-o", os.devnull, "-w", "%{http_code}", f"https://api.vercel.com/v2/files?teamId={EQUIPE}"], capture_output=True, text=True)
        if r.stdout.strip() == "200": break
        time.sleep(3 + 4 * essai)
    else:
        sys.exit(f"envoi impossible : {rel} ({r.stdout} {r.stderr[:120]})")

corps = {"name": "avent-en-provence", "project": "avent-en-provence", "target": "production",
         "files": [{"file": rel, "sha": sha, "size": taille} for rel, _, sha, taille in fichiers],
         "projectSettings": {"framework": None, "buildCommand": None, "installCommand": None, "outputDirectory": None}}
r = subprocess.run(["curl", "-sS", "-m", "120", "-X", "POST", *AUTH, "-H", "Content-Type: application/json", "--data-binary", "@-",
                    f"https://api.vercel.com/v13/deployments?teamId={EQUIPE}&skipAutoDetectionConfirmation=1"], input=json.dumps(corps), capture_output=True, text=True)
d = json.loads(r.stdout)
print("déploiement :", d.get("id"), d.get("readyState") or d.get("status"), d.get("alias"), d.get("error") or "")
