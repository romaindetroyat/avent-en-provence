// Assemble src/* en une page unique.
//   dist/verriere-avent.html : fragment pour publication en Artifact (sans <html>/<head>/<body>)
//   site/index.html          : document complet, prêt à être hébergé tel quel
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
const lire = f => readFileSync(new URL('./src/' + f, import.meta.url), 'utf8');
// Adresse publique du site, avec la barre finale (ex. SITE_URL=https://exemple.fr/ node build.mjs).
// L'aperçu du lien dans les messageries exige une adresse d'image complète.
const SITE_URL = process.env.SITE_URL || '';
const DESCRIPTION = 'Un calendrier de l’Avent à ouvrir chaque jour jusqu’à Noël : l’Évangile, un saint, une prière, une église du Var à découvrir et les messes près de chez vous.';

const tete = `<title>Avent en Provence</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IM+Fell+DW+Pica:ital@0;1&family=IM+Fell+DW+Pica+SC&family=IM+Fell+French+Canon:ital@0;1&family=Cinzel+Decorative:wght@400;700&family=Texturina:ital,opsz,wght@0,12..72,400..800;1,12..72,400..800&display=swap">
<style>
${lire('style.css')}</style>`;
const scripts = `<script>
const ADRESSE_PUBLIQUE = ${JSON.stringify(SITE_URL || 'https://avent-en-provence.vercel.app/')};
${lire('communes.js')}
${lire('data.js')}
${lire('lieux.js')}
${lire('app.js')}</script>`;

mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
mkdirSync(new URL('./site/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/verriere-avent.html', import.meta.url), `${tete}\n${lire('corps.html')}\n${scripts}\n`);
writeFileSync(new URL('./site/index.html', import.meta.url), `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="${DESCRIPTION}">
<link rel="icon" href="icones/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="icones/favicon-32.png">
<link rel="apple-touch-icon" href="icones/icone-180.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0c1737">
<meta name="apple-mobile-web-app-title" content="Avent">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="Avent en Provence">
<meta property="og:description" content="${DESCRIPTION}">
<meta property="og:image" content="${SITE_URL}icones/apercu-partage.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<style>html{color-scheme:light}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
${tete}
</head>
<body>
${lire('corps.html')}
${scripts}
</body>
</html>
`);
cpSync(new URL('./photos/', import.meta.url), new URL('./site/photos/', import.meta.url), { recursive: true });
cpSync(new URL('./photos/', import.meta.url), new URL('./dist/photos/', import.meta.url), { recursive: true });
cpSync(new URL('./art/', import.meta.url), new URL('./site/art/', import.meta.url), { recursive: true });
cpSync(new URL('./art/', import.meta.url), new URL('./dist/art/', import.meta.url), { recursive: true });
for (const d of ['site', 'dist']) cpSync(new URL('./messes.json', import.meta.url), new URL('./' + d + '/messes.json', import.meta.url));
cpSync(new URL('./icones/', import.meta.url), new URL('./site/icones/', import.meta.url), { recursive: true });
// à partager : l'affichette à imprimer et le QR code du site
for (const [de, vers] of [['affichette-a4.pdf', 'affichette.pdf'], ['affichette-a4.jpg', 'affichette.jpg'], ['qr-code.png', 'qr-code.png'], ['qr-code.svg', 'qr-code.svg']])
  cpSync(new URL('./partage/' + de, import.meta.url), new URL('./site/' + vers, import.meta.url));
writeFileSync(new URL('./site/manifest.webmanifest', import.meta.url), JSON.stringify({
  name: 'Avent en Provence', short_name: 'Avent', description: DESCRIPTION, lang: 'fr',
  start_url: './', scope: './', display: 'standalone', background_color: '#0c1737', theme_color: '#0c1737',
  icons: [
    { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icones/icone-adaptable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
}, null, 2));
console.log('ok');
