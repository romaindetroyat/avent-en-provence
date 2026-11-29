# Règles de travail

## Aucune note de fabrication dans les livrables

Règle donnée par Romain le 29 novembre 2026, à propos du calendrier « Avent en Provence » : « Je ne veux plus voir tes réflexions techniques, tes messages d'avertissement, tout ce qui montre l'envers du décor. Si tu as des choses à me dire, c'est dans la session, jamais dans le document. »

Elle vaut pour tout livrable, pas seulement ce projet : page web, artefact, document, présentation, image, fichier remis.

- Le livrable ne contient que le produit fini, écrit pour son lecteur final.
- N'y mettre jamais : avertissements et réserves (« à vérifier », « peut changer », « à faire relire »), limites des données, date ou méthode de collecte, liste des sources consultées, mention des outils utilisés (IA, générateurs d'images, sites interrogés), statut de prototype, commentaires sur ce qui manque, réglages ou commandes de test visibles.
- Tout cela se dit dans la conversation, et seulement là.
- Les outils de relecture restent hors de vue (par exemple un mode activé par l'adresse, jamais un bouton dans la page).
- Seule exception : les mentions qu'une licence impose (crédit d'une photo sous Creative Commons), réduites au strict nécessaire.

## Projet « Avent en Provence »

- Sources dans `src/`, assemblage par `node build.mjs` vers `dist/` (version publiée en artefact) et `site/` (version autonome).
- Horaires des messes : relevés chaque nuit par GitHub (`.github/workflows/releve-messes.yml`), qui enregistre `messes.json` sur `main` quand un horaire change. À la main : `python3 outils/releve_messes.py`.
- Mode de relecture : ajouter `#apercu` à l'adresse de la page pour ouvrir toutes les portes.
- Chaque jour a son adresse (`…/#6-decembre`) ; les liens de partage WhatsApp de la page s'appuient dessus.
- `partage/` : texte WhatsApp, QR code, affichette (`node outils/affichette.mjs` la refabrique).
- En ligne : https://avent-en-provence.vercel.app (projet Vercel `avent-en-provence`, relié au dépôt GitHub). Publier = pousser sur `main` ; les autres branches ont une prévisualisation. Secours manuel : `SITE_URL=https://avent-en-provence.vercel.app/ node build.mjs`, puis `VERCEL_TEAM_ID=… python3 outils/deployer.py`.
