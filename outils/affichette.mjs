// Fabrique l'affichette à imprimer (PDF A4 et image) à partir de partage/affichette.html.
//   node outils/affichette.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const fichier = f => fileURLToPath(new URL('../partage/' + f, import.meta.url));

const navigateur = await chromium.launch();
const page = await navigateur.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
await page.goto('file://' + fichier('affichette.html'), { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: fichier('affichette-a4.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
await page.screenshot({ path: fichier('affichette-a4.jpg'), type: 'jpeg', quality: 90 });
await navigateur.close();
console.log('ok');
