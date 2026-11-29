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
| `partage/` | texte à envoyer par WhatsApp, QR code du site, affichette à imprimer |
| `outils/` | relevé des messes, affichette, mise en ligne manuelle |
| `.github/workflows/releve-messes.yml` | relevé des messes chaque nuit |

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

## Adresses et partage

Chaque jour a son adresse, qui ouvre directement sa porte : `https://avent-en-provence.vercel.app/#6-decembre`. Une porte dont le jour n'est pas encore arrivé reste fermée.

Dans la page, « Envoyer cette porte par WhatsApp » (au bas de chaque fiche) et « Partager le calendrier par WhatsApp » (en pied de page) ouvrent WhatsApp avec le message déjà rédigé.

Le dossier `partage/` contient le QR code du site (`qr-code.png`, `qr-code.svg`) et l'affichette A4 (`affichette-a4.pdf`, `affichette-a4.jpg`), aussi publiés à la racine du site : `/affichette.pdf`, `/affichette.jpg`, `/qr-code.png`, `/qr-code.svg`. Pour refaire l'affichette après avoir modifié `partage/affichette.html` :

```bash
node outils/affichette.mjs
```

## Horaires des messes

Chaque nuit, vers 4 h (heure de Paris), GitHub relance le relevé (`.github/workflows/releve-messes.yml`). Si un horaire a changé, `messes.json` est enregistré sur `main` et le site se republie. Le relevé peut aussi être lancé à la main depuis l'onglet Actions du dépôt (« Relevé des messes », « Run workflow »), ou sur son poste :

```bash
python3 outils/releve_messes.py
```

Le relevé interroge MessesInfo jour par jour pour tout le Var, d'aujourd'hui au 25 décembre. Les jours passés et les messes déjà dites aujourd'hui sont conservés ; `messes.json` n'est réécrit que si quelque chose a changé.

## Publier

Tout ce qui arrive sur la branche `main` est publié par Vercel, qui lance lui-même l'assemblage (`vercel.json`). Chaque autre branche reçoit une adresse de prévisualisation.

En secours, sans passer par GitHub :

```bash
SITE_URL=https://avent-en-provence.vercel.app/ node build.mjs
```

```bash
VERCEL_TEAM_ID=… python3 outils/deployer.py
```
