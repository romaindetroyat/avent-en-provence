# Avent en Provence

Calendrier de l'Avent 2026, du 29 novembre au 24 décembre : chaque jour une enluminure, l'Évangile, un Père de l'Église, un geste, une prière, le saint du jour, un lieu de culte du Var, les messes du jour par commune, l'almanach et un sudoku.

En ligne : https://avent-en-provence.vercel.app

## Organisation

| Dossier ou fichier | Contenu |
|---|---|
| `src/data.js` | les 26 fiches (textes, références, saints, dictons) |
| `src/lieux.js` | les 26 lieux, leurs notices et les crédits des photos |
| `src/communes.js` | les 153 communes du Var |
| `src/app.js`, `src/style.css`, `src/corps.html` | la page |
| `art/` | enluminures, initiales, bordure, feuille d'or |
| `photos/` | photographies des lieux (Wikimedia Commons) |
| `icones/` | favicon, icônes d'application, image d'aperçu du lien |
| `messes.json` | horaires des messes, par jour et par église |
| `outils/` | relevé des messes et mise en ligne |

## Assembler

```bash
node build.mjs
```

Le résultat est dans `site/` (site autonome) et `dist/` (version pour un artefact Claude). Pour que l'aperçu du lien fonctionne dans les messageries, donner l'adresse publique :

```bash
SITE_URL=https://avent-en-provence.vercel.app/ node build.mjs
```

## Relire

Ajouter `#apercu` à l'adresse ouvre toutes les portes. Sans cela, seules les portes des jours déjà arrivés s'ouvrent (heure de Paris).

## Mettre à jour les horaires des messes

```bash
python3 outils/releve_messes.py
```

Le relevé interroge MessesInfo jour par jour pour tout le Var et réécrit `messes.json`. Il faut ensuite assembler et republier.

## Publier

```bash
SITE_URL=https://avent-en-provence.vercel.app/ node build.mjs
```

```bash
VERCEL_TEAM_ID=… python3 outils/deployer.py
```
