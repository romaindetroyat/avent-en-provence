(function () {
  'use strict';

  /* ---------- Outils ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('avent26:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('avent26:' + k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  };
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) {
    let a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function melange(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
  const sansAccent = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  /* ---------- Dates (heure de Paris) ---------- */
  function aujourdhui() {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function dateLongue(iso) {
    const s = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z')).replace(/ 1 /, ' 1er ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function jourAnnee(iso) { const p = iso.split('-').map(Number); return Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(p[0], 0, 0)) / 864e5); }
  function semaineISO(iso) {
    const p = iso.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    const j = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - j);
    return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
  }

  /* ---------- État ---------- */
  const etat = {
    public: store.get('public', 'famille'),
    apercu: location.hash === '#apercu',
    ouverts: store.get('ouverts', []),
    courant: store.get('courant', null),
    niveau: store.get('niveau', 'facile'),
    commune: store.get('commune', null),
    jourJ: aujourdhui()
  };
  const SEM_IDX = [[0, 7], [7, 14], [14, 21], [21, 26]];
  const disponible = j => etat.apercu || j.d <= etat.jourJ;
  const estOuvert = j => etat.ouverts.indexOf(j.d) >= 0;
  const semaineDe = i => SEM_IDX.findIndex(s => i >= s[0] && i < s[1]);

  /* ---------- Enluminures ---------- */
  const art = (i, petit) => 'art/j' + String(i + 1).padStart(2, '0') + (petit ? '-p' : '') + '.webp';
  function couronne(allumees) {
    const xs = [25.3, 46.3, 60.6, 76.6];
    return '<div class="couronne-img" role="img" aria-label="Couronne de l’Avent : ' + allumees + ' bougie' + (allumees > 1 ? 's' : '') + ' sur 4 allumée' + (allumees > 1 ? 's' : '') + '">' +
      '<div class="couronne-fond"><div class="couronne-zone"><img src="art/couronne.webp" alt="">' + xs.map((x, i) => i < allumees ? '<span class="flamme" style="left:' + x + '%"></span>' : '').join('') + '</div></div></div>';
  }
  /* initiale enluminée : la première lettre devient une image, les deux premiers mots passent en petites capitales */
  function lettrine(txt) {
    const L = sansAccent(txt.charAt(0)).toUpperCase(), m = txt.slice(1).match(/^(\S*\s*\S*)([\s\S]*)$/);
    if ('AJSIDEULMZO'.indexOf(L) < 0 || !m) return '<p class="resume">' + esc(txt) + '</p>';
    return '<p class="resume"><span class="vh">' + esc(txt) + '</span><img class="lettrine" src="art/l-' + L + '.webp" alt="" aria-hidden="true">' +
      '<span aria-hidden="true"><span class="incipit">' + esc(m[1]) + '</span>' + esc(m[2]) + '</span></p>';
  }

  /* ---------- Éphéméride (calculée pour Toulon) ---------- */
  const TOULON = { lat: 43.1242, lon: 5.928 };
  function soleil(iso) {
    const g = 2 * Math.PI / 365 * (jourAnnee(iso) - 1);
    const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const la = TOULON.lat * Math.PI / 180;
    const ha = Math.acos(Math.cos(90.833 * Math.PI / 180) / (Math.cos(la) * Math.cos(dec)) - Math.tan(la) * Math.tan(dec)) * 180 / Math.PI;
    const lever = 720 - 4 * (TOULON.lon + ha) - eq + 60, coucher = 720 - 4 * (TOULON.lon - ha) - eq + 60; /* +60 : heure d'hiver de Paris */
    return { lever, coucher, duree: coucher - lever };
  }
  const hm = min => { const m = Math.round(min); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
  function lune(iso) {
    const p0 = iso.split('-').map(Number), jd = Date.UTC(p0[0], p0[1] - 1, p0[2], 20) / 864e5 + 2440587.5;
    let p = ((jd - 2451550.1) / 29.530588853) % 1; if (p < 0) p += 1;
    const ill = Math.round((1 - Math.cos(2 * Math.PI * p)) / 2 * 100);
    const nom = (p < .03 || p > .97) ? 'Nouvelle lune' : p < .22 ? 'Premier croissant' : p < .28 ? 'Premier quartier' : p < .47 ? 'Gibbeuse croissante' :
      p < .53 ? 'Pleine lune' : p < .72 ? 'Gibbeuse décroissante' : p < .78 ? 'Dernier quartier' : 'Dernier croissant';
    const q = p <= .5 ? p : 1 - p, rx = (Math.abs(Math.cos(2 * Math.PI * q)) * 9).toFixed(2);
    const svg = '<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle class="lune-ombre" r="9"/><path class="lune-clair" transform="scale(' + (p <= .5 ? 1 : -1) + ' 1)" d="M0 -9A9 9 0 0 1 0 9A' + rx + ' 9 0 0 ' + (q < .25 ? 0 : 1) + ' 0 -9z"/></svg>';
    const phrase = { 'Nouvelle lune': 'nouvelle', 'Pleine lune': 'pleine', 'Premier croissant': 'à son premier croissant', 'Premier quartier': 'à son premier quartier', 'Gibbeuse croissante': 'gibbeuse et croissante', 'Gibbeuse décroissante': 'gibbeuse et décroissante', 'Dernier quartier': 'à son dernier quartier', 'Dernier croissant': 'à son dernier croissant' }[nom];
    return { nom, ill, svg, phrase };
  }

  /* ---------- Sudoku ---------- */
  const NIVEAUX = [
    { id: 'petits', nom: 'Petits (4 × 4)', b: 2, indices: 6 },
    { id: 'facile', nom: 'Facile', b: 3, indices: 40 },
    { id: 'moyen', nom: 'Moyen', b: 3, indices: 32 },
    { id: 'difficile', nom: 'Difficile', b: 3, indices: 26 }
  ];
  function creerSudoku(b, indices, graine) {
    const N = b * b, r = rng(graine), g = new Array(N * N).fill(0);
    const ok = (g, i, v) => {
      const row = Math.floor(i / N), col = i % N;
      for (let k = 0; k < N; k++) if (g[row * N + k] === v || g[k * N + col] === v) return false;
      const br = row - row % b, bc = col - col % b;
      for (let y = 0; y < b; y++) for (let x = 0; x < b; x++) if (g[(br + y) * N + bc + x] === v) return false;
      return true;
    };
    (function remplir(i) {
      if (i === N * N) return true;
      const vals = melange(Array.from({ length: N }, (_, k) => k + 1), r);
      for (const v of vals) if (ok(g, i, v)) { g[i] = v; if (remplir(i + 1)) return true; g[i] = 0; }
      return false;
    })(0);
    const solution = g.slice();
    function compter(g, limite) {
      let best = -1, bestC = null;
      for (let i = 0; i < N * N; i++) if (!g[i]) {
        const c = []; for (let v = 1; v <= N; v++) if (ok(g, i, v)) c.push(v);
        if (!c.length) return 0;
        if (!bestC || c.length < bestC.length) { best = i; bestC = c; if (c.length === 1) break; }
      }
      if (best < 0) return 1;
      let n = 0;
      for (const v of bestC) { g[best] = v; n += compter(g, limite - n); g[best] = 0; if (n >= limite) break; }
      return n;
    }
    const grille = solution.slice(), ordre = melange(Array.from({ length: N * N }, (_, k) => k), r);
    let reste = N * N;
    for (const i of ordre) {
      if (reste <= indices) break;
      const v = grille[i]; grille[i] = 0;
      if (compter(grille.slice(), 2) !== 1) grille[i] = v; else reste--;
    }
    return { N, b, grille, solution };
  }
  const sdk = { jeu: null, vals: null, sel: -1, cle: '' };
  function chargerSudoku(j) {
    const niv = NIVEAUX.find(n => n.id === etat.niveau) || NIVEAUX[1];
    sdk.jeu = creerSudoku(niv.b, niv.indices, hash(j.d + '|' + niv.id));
    sdk.cle = 'sdk:' + j.d + ':' + niv.id;
    const sauve = store.get(sdk.cle, null);
    sdk.vals = (Array.isArray(sauve) && sauve.length === sdk.jeu.grille.length) ? sauve.map((v, i) => sdk.jeu.grille[i] || v) : sdk.jeu.grille.slice();
    sdk.sel = -1;
  }
  function conflits() {
    const { N, b } = sdk.jeu, v = sdk.vals, faux = new Set();
    for (let i = 0; i < N * N; i++) if (v[i]) for (let k = i + 1; k < N * N; k++) if (v[k] === v[i]) {
      const r1 = Math.floor(i / N), c1 = i % N, r2 = Math.floor(k / N), c2 = k % N;
      if (r1 === r2 || c1 === c2 || (Math.floor(r1 / b) === Math.floor(r2 / b) && Math.floor(c1 / b) === Math.floor(c2 / b))) { faux.add(i); faux.add(k); }
    }
    return faux;
  }
  function htmlSudoku() {
    const { N, b, grille, solution } = sdk.jeu, faux = conflits();
    const fini = sdk.vals.every((v, i) => v === solution[i]);
    const sr = sdk.sel < 0 ? -1 : Math.floor(sdk.sel / N), sc = sdk.sel < 0 ? -1 : sdk.sel % N;
    let s = '<div class="sdk-barre"><label for="sdk-niveau">Niveau</label><select id="sdk-niveau" class="commune-select sdk-niveau">' +
      NIVEAUX.map(n => '<option value="' + n.id + '"' + (n.id === etat.niveau ? ' selected' : '') + '>' + n.nom + '</option>').join('') +
      '</select><button type="button" class="lien" data-sdk="reset">Recommencer</button></div>';
    s += '<div class="sdk-grille n' + N + '" id="sdk-grille" role="grid" aria-label="Grille de sudoku" style="grid-template-columns:repeat(' + N + ',minmax(0,1fr))">';
    for (let i = 0; i < N * N; i++) {
      const r = Math.floor(i / N), c = i % N, fixe = !!grille[i], v = sdk.vals[i];
      const cls = ['sdk-c'];
      if (c && c % b === 0) cls.push('g'); if (r && r % b === 0) cls.push('h');
      if (fixe) cls.push('fixe'); if (i === sdk.sel) cls.push('sel'); else if (r === sr || c === sc) cls.push('lie');
      if (faux.has(i) && !fixe) cls.push('faux');
      s += '<button type="button" class="' + cls.join(' ') + '" data-i="' + i + '" aria-label="Ligne ' + (r + 1) + ', colonne ' + (c + 1) + ' : ' + (v || 'vide') + (fixe ? ', donnée' : '') + '">' + (v || '') + '</button>';
    }
    s += '</div><div class="sdk-pave" aria-label="Chiffres">';
    for (let v = 1; v <= N; v++) s += '<button type="button" class="btn" data-sdk="n' + v + '"' + (fini ? ' disabled' : '') + '>' + v + '</button>';
    s += '<button type="button" class="btn" data-sdk="n0"' + (fini ? ' disabled' : '') + ' aria-label="Effacer la case">Effacer</button></div>';
    s += '<p class="sdk-msg' + (fini ? ' ok' : '') + '" role="status">' + (fini ? 'Bravo, la grille est résolue.' :
      faux.size ? 'Un chiffre se répète dans une ligne, une colonne ou un carré.' : 'Touchez une case, puis un chiffre. Au clavier : chiffres, flèches et Retour arrière.') + '</p>';
    return s;
  }
  function majSudoku(garderFocus) {
    const zone = $('#sdk-zone'); if (!zone) return;
    zone.innerHTML = htmlSudoku();
    if (garderFocus && sdk.sel >= 0) { const c = zone.querySelector('[data-i="' + sdk.sel + '"]'); if (c) c.focus({ preventScroll: true }); }
  }
  function poser(v) {
    if (sdk.sel < 0 || sdk.jeu.grille[sdk.sel]) return;
    sdk.vals[sdk.sel] = v; store.set(sdk.cle, sdk.vals); majSudoku(true);
  }

  /* ---------- Rendu ---------- */
  function rendreEntete() {
    const dims = [0, 7, 14, 21].filter(i => etat.apercu || JOURS[i].d <= etat.jourJ).length;
    $('#couronne').innerHTML = couronne(dims) + '<p>' + (dims === 0 ? 'La première bougie s’allume le 29 novembre.' : dims === 4 ? 'Les quatre bougies sont allumées.' : dims + (dims > 1 ? ' bougies allumées' : ' bougie allumée') + ' sur quatre.') + '</p>';
    document.querySelectorAll('#public button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.public === etat.public)));
  }
  function rendreVerriere() {
    let s = '';
    SEM_IDX.forEach((sem, k) => {
      s += '<div class="semaine"><p class="semaine-titre"><b>' + SEMAINES[k].titre + '</b><span>' + SEMAINES[k].theme + '</span></p><div class="baies">';
      for (let i = sem[0]; i < sem[1]; i++) {
        const j = JOURS[i], dispo = disponible(j), ouv = dispo && estOuvert(j);
        const cls = ['porte', !dispo ? 'fermee' : ouv ? 'ouverte' : 'prete']; if (dispo && !ouv && j.d === etat.jourJ) cls.push('du-jour');
        const lib = dateLongue(j.d) + (!dispo ? ', porte encore fermée' : ouv ? ', ' + j.img : ', porte à ouvrir');
        s += '<button type="button" class="' + cls.join(' ') + '" data-jour="' + i + '" aria-label="' + esc(lib) + '"' +
          (!dispo ? ' aria-disabled="true"' : '') + (etat.courant === i ? ' aria-current="true"' : '') + '><span class="porte-cadre">' +
          '<img src="' + (ouv ? art(i, true) : 'art/porte.webp') + '" alt="" decoding="async"><span class="num">' + (+j.d.slice(8)) + '</span></span></button>';
      }
      if (k === 3) s += '<div class="noel' + (etat.jourJ >= '2026-12-25' ? '' : ' attente') + '" role="img" aria-label="Noël, le 25 décembre : la Nativité"><span class="porte-cadre">' +
        '<img src="art/noel.webp" alt="" decoding="async"><span class="noel-lib">' + (etat.jourJ >= '2026-12-25' ? 'Joyeux Noël' : 'Noël · 25 décembre') + '</span></span></div>';
      s += '</div></div>';
    });
    $('#verriere').innerHTML = s;
  }
  function rendreJour() {
    const zone = $('#jour'), i = etat.courant;
    if (i == null || !JOURS[i] || !disponible(JOURS[i]) || !estOuvert(JOURS[i])) {
      const du = JOURS.find(j => j.d === etat.jourJ);
      zone.innerHTML = '<div class="invite"><strong>' + (du ? 'La porte du ' + dateLongue(du.d).toLowerCase() + ' vous attend.' :
        etat.jourJ < JOURS[0].d ? 'L’Avent commence le dimanche 29 novembre.' : 'Toutes les portes sont ouvertes.') + '</strong>' +
        '<p>Touchez une porte pour l’ouvrir : vous y trouverez la Parole du jour, un Père de l’Église, un geste, une prière, le saint, un lieu du Var à découvrir, les messes du jour, l’almanach et un sudoku.</p>' +
        '<p class="fleuron" aria-hidden="true">❦<i>❦</i>❦</p></div>';
      return;
    }
    const j = JOURS[i], k = semaineDe(i), so = soleil(j.d), lu = lune(j.d);
    const prec = i > 0 ? JOURS[i - 1] : null, suiv = i < JOURS.length - 1 ? JOURS[i + 1] : null;
    const noel = Math.round((Date.UTC(2026, 11, 25) - Date.UTC(2026, +j.d.slice(5, 7) - 1, +j.d.slice(8))) / 864e5);
    const fam = etat.public === 'famille';
    const coul = j.coul === 'blanc' ? 'blancs' : j.coul === 'rouge' ? 'rouges' : j.coul === 'rose' ? 'roses' : 'violets';
    let s = '<div class="j-tete"><figure class="j-img"><div class="cadre"><img src="' + art(i) + '" alt="' + esc('Enluminure : ' + j.img) + '" decoding="async"></div><figcaption>' + esc(j.img) + '</figcaption></figure>' +
      '<div class="j-titres"><p class="surtitre">' + SEMAINES[k].titre + ' de l’Avent · jour ' + (i + 1) + ' sur ' + JOURS.length + '</p><h2>' + dateLongue(j.d) + '</h2>' +
      '<p class="lit"><span class="pastille ' + j.coul + '"></span><span>' + esc(j.lit) + ', ornements ' + coul + '</span></p>' +
      '<div class="j-nav"><button type="button" class="lien" data-aller="' + (i - 1) + '"' + (prec && disponible(prec) ? '' : ' disabled') + '>☜ La veille</button>' +
      '<button type="button" class="lien" data-aller="' + (i + 1) + '"' + (suiv && disponible(suiv) ? '' : ' disabled') + '>Le lendemain ☞</button></div></div></div>';

    s += '<section class="bloc"><h3>La Parole</h3>' + lettrine(j.parole) +
      '<p class="ref">Évangile : ' + esc(j.ref) + ' · <a href="https://www.aelf.org/' + j.d + '/romain/messe" target="_blank" rel="noopener">lire le texte entier sur AELF</a></p>' +
      '<p>' + esc(fam ? j.enf : j.med) + '</p>' +
      '<details><summary>' + (fam ? 'Pour les grands' : 'À raconter aux enfants') + '</summary><p>' + esc(fam ? j.med : j.enf) + '</p></details></section>';
    if (j.pere) s += '<section class="bloc"><h3>Avec les Pères</h3><p class="pere-qui">' + esc(j.pere.qui) + '<span>' + esc(j.pere.quoi) + '</span></p><p>' + esc(j.pere.texte) + '</p>' +
      '<p class="petit">C’est le texte que l’Église lit aujourd’hui à l’office des lectures.</p></section>';
    s += '<div class="duo"><section><h3>Un geste</h3><p>' + esc(j.geste) + '</p></section><section><h3>Une prière</h3><p class="priere">' + esc(j.priere) + '</p></section></div>';
    if (j.o) s += '<section class="antienne"><img class="antienne-o" src="art/l-O.webp" alt="" aria-hidden="true"><h3>La grande antienne du soir</h3><p class="lat">' + esc(j.o.lat) + '</p><p class="fr">' + esc(j.o.fr) + '</p>' +
      (j.o.note ? '<p class="note">' + esc(j.o.note) + '</p>' : '') + '</section>';
    s += '<section class="bloc"><h3>' + (/^(Saint|Sainte|Bienheureux)/.test(j.saint.nom) ? 'Le saint du jour' : 'La fête du jour') + '</h3><p class="saint-nom">' + esc(j.saint.nom) + '<span>' + esc(j.saint.dates) + '</span></p><p>' + esc(j.saint.vie) + '</p>' +
      (j.saint.aussi ? '<p class="aussi">' + esc(j.saint.aussi) + '</p>' : '') + '</section>';
    const lieu = LIEUX.find(l => l.id === j.lieu);
    if (lieu) s += '<section class="bloc"><h3>Le lieu du jour</h3>' + carteLieu(lieu) + '</section>';
    s += '<section class="bloc"><h3>Les messes du jour</h3><div id="messes-zone" class="messes-zone"></div></section>';
    s += '<section class="bloc"><h3>L’almanach</h3><p class="almanach">À Toulon, le soleil se lève à <b>' + hm(so.lever) + '</b> et se couche à <b>' + hm(so.coucher) + '</b> : le jour dure <b>' + hm(so.duree) + '</b>. ' +
      lu.svg + ' La lune est ' + lu.phrase + ', éclairée à <b>' + lu.ill + ' %</b>. C’est le <b>' + jourAnnee(j.d) + 'e</b> jour de l’année, et Noël ' + (noel === 1 ? 'est <b>demain</b>' : 'vient dans <b>' + noel + ' jours</b>') + '.</p>' +
      (j.dicton ? '<p class="dicton">' + esc(j.dicton) + '</p>' : '') + '</section>';
    s += '<section class="bloc"><h3>Le sudoku du jour</h3><div id="sdk-zone" class="sdk-zone"></div></section>';
    s += '<p class="partage"><a class="lien" href="' + esc(whatsapp(textePartageJour(j, lieu))) + '" target="_blank" rel="noopener">☞ Envoyer cette porte par WhatsApp</a></p>';
    s += '<p class="fleuron" aria-hidden="true">❦<i>❦</i>❦</p>';
    zone.innerHTML = s;
    chargerSudoku(j); majSudoku(false); majMesses();
  }
  /* ---------- Lieux et messes ---------- */
  let MESSES = null, messesEtat = 'attente';
  const idxMesses = {};                       /* date → commune → [[minutes, église, note]] */
  const heure = m => Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0');
  const dateCourte = iso => dateLongue(iso).toLowerCase();
  function indexerMesses() {
    Object.keys(MESSES.jours).forEach(d => {
      const parCommune = idxMesses[d] = {};
      MESSES.jours[d].forEach(m => { const c = MESSES.eglises[m[1]][1]; (parCommune[c] = parCommune[c] || []).push(m); });
    });
  }
  function ligneMesse(m, avecDate) {
    return '<li><span class="m-h">' + (avecDate ? '<i>' + esc(dateCourte(avecDate)) + '</i> ' : '') + heure(m[0]) + '</span><span class="m-e">' + esc(MESSES.eglises[m[1]][0]) +
      (m[2] ? '<i>' + esc(m[2]) + '</i>' : '') + '</span></li>';
  }
  function prochaines(apres, filtre, max) {     /* messes des jours suivants répondant au filtre */
    const out = [];
    Object.keys(MESSES.jours).sort().forEach(d => { if (d > apres && out.length < max) MESSES.jours[d].forEach(m => { if (out.length < max && filtre(m)) out.push([d, m]); }); });
    return out;
  }
  function htmlMessesLieu(l, d) {
    if (messesEtat === 'attente') return '<p class="petit">Chargement des horaires…</p>';
    if (messesEtat === 'erreur') return '';
    const ids = new Set(); MESSES.eglises.forEach((e, k) => { if ((l.eglises || []).indexOf(e[2]) >= 0) ids.add(k); });
    if (!ids.size) return '';
    const jour = (MESSES.jours[d] || []).filter(m => ids.has(m[1]));
    if (jour.length) return '<p class="m-titre">Messes en ce lieu ce jour-là</p><ul class="m-liste">' + jour.map(m => ligneMesse(m)).join('') + '</ul>';
    const suite = prochaines(d, m => ids.has(m[1]), 3);
    return suite.length ? '<p class="m-titre">Pas de messe ici ce jour-là. Les prochaines :</p><ul class="m-liste">' + suite.map(x => ligneMesse(x[1], x[0])).join('') + '</ul>' :
      '';
  }
  function htmlMessesCommune(j, lieu) {
    const aDesMesses = n => MESSES && MESSES.eglises.some(e => e[1] === n);
    const c = etat.commune || (lieu && aDesMesses(lieu.commune) ? lieu.commune : 'Toulon');
    let s = '<div class="m-choix"><label for="commune-jour">Commune</label><select id="commune-jour" class="commune-select">' +
      COMMUNES.map(x => '<option' + (x[0] === c ? ' selected' : '') + '>' + esc(x[0]) + '</option>').join('') + '</select></div>';
    if (messesEtat === 'attente') return s + '<p class="petit">Chargement des horaires…</p>';
    if (messesEtat === 'erreur') return s + '<p class="petit">Les horaires n’ont pas pu être chargés.</p>';
    const jour = (idxMesses[j.d] || {})[c] || [];
    if (jour.length) {
      s += '<p class="m-titre">' + jour.length + (jour.length > 1 ? ' célébrations annoncées' : ' célébration annoncée') + ' à ' + esc(c) + ' le ' + esc(dateCourte(j.d)) + '</p>' +
        '<ul class="m-liste">' + jour.map(m => ligneMesse(m)).join('') + '</ul>';
    } else {
      const suite = prochaines(j.d, m => MESSES.eglises[m[1]][1] === c, 4);
      s += '<p class="m-titre">Aucune messe n’est annoncée à ' + esc(c) + ' ce jour-là.</p>' + (suite.length ? '<p>Les prochaines dans la commune :</p><ul class="m-liste">' +
        suite.map(x => ligneMesse(x[1], x[0])).join('') + '</ul>' : '<p>Aucune n’y est annoncée d’ici Noël.</p>');
    }
    if (j.d === '2026-12-24') {
      const noel = (idxMesses['2026-12-25'] || {})[c] || [];
      if (noel.length) s += '<p class="m-titre">Et le jour de Noël, vendredi 25 décembre</p><ul class="m-liste">' + noel.map(m => ligneMesse(m)).join('') + '</ul>';
    }
    const total = (MESSES.jours[j.d] || []).length;
    if (total) s += '<p class="petit">Dans tout le Var, ' + total + ' célébrations sont annoncées ce jour-là.</p>';
    return s;
  }
  function majMesses() {
    const j = JOURS[etat.courant], z = $('#messes-zone'); if (!j || !z) return;
    const lieu = LIEUX.find(l => l.id === j.lieu);
    z.innerHTML = htmlMessesCommune(j, lieu);
    const zl = $('#lieu-messes'); if (zl && lieu) zl.innerHTML = htmlMessesLieu(lieu, j.d);
  }
  function carteLieu(l) {
    return '<figure class="lieu"><div class="cadre"><img src="photos/' + l.id + '.jpg" alt="' + esc(l.alt) + '" loading="lazy" decoding="async"></div>' +
      '<figcaption><span class="credit">Photo : ' + esc(l.auteur) + ', ' + esc(l.licence) + ' · <a href="' + l.page + '" target="_blank" rel="noopener">Wikimedia Commons</a></span>' +
      '<h4 class="lieu-nom">' + esc(l.nom) + ' <span>' + esc(l.commune) + '</span></h4><p>' + esc(l.texte) + '</p><div id="lieu-messes" class="lieu-messes"></div></figcaption></figure>';
  }
  function rendreCommuneTete() {
    $('#commune-tete').innerHTML = '<option value="">Choisir…</option>' + COMMUNES.map(x => '<option' + (x[0] === etat.commune ? ' selected' : '') + '>' + esc(x[0]) + '</option>').join('');
  }
  let minuterie = 0;
  function annoncer(txt) {
    const a = $('#annonce'); a.textContent = txt; a.hidden = false;
    clearTimeout(minuterie); minuterie = setTimeout(() => { a.hidden = true; }, 3500);
  }
  /* ---------- Adresses et partage ---------- */
  /* chaque jour a son adresse (…/#6-decembre), qui ouvre directement sa porte */
  const MOIS_ANCRE = { '11': 'novembre', '12': 'decembre' };
  const ancre = j => (+j.d.slice(8)) + '-' + MOIS_ANCRE[j.d.slice(5, 7)];
  const jourDeLAncre = h => JOURS.findIndex(j => '#' + ancre(j) === h);
  const whatsapp = texte => 'https://wa.me/?text=' + encodeURIComponent(texte);
  const TEXTE_PARTAGE = '🕯️ *Avent en Provence*\n\nUn calendrier de l’Avent à ouvrir chaque jour jusqu’à Noël. Derrière chaque porte, une enluminure et de quoi vivre la journée : l’Évangile, un saint, une prière, une église du Var à découvrir, les messes près de chez vous… et un sudoku.\n\nÀ ouvrir en famille, sur le téléphone :\n' + ADRESSE_PUBLIQUE;
  function textePartageJour(j, lieu) {
    return '🕯️ *Avent en Provence* · ' + dateLongue(j.d).toLowerCase() + '\n\n✨ ' + j.img + '\n🙏 ' + j.saint.nom +
      (lieu ? '\n⛪ ' + lieu.nom + ', ' + lieu.commune : '') + '\n\nLa porte du jour est ouverte :\n' + ADRESSE_PUBLIQUE + '#' + ancre(j);
  }
  function suivreAdresse(defiler) {
    if (location.hash === '#apercu' && !etat.apercu) { etat.apercu = true; rendreEntete(); rendreVerriere(); rendreJour(); }
    const i = jourDeLAncre(location.hash);
    if (i >= 0) ouvrir(i, defiler);
  }
  function ouvrir(i, defiler) {
    const j = JOURS[i]; if (!j) return;
    if (!disponible(j)) { annoncer('Cette porte s’ouvrira le ' + dateLongue(j.d).toLowerCase() + '.'); return; }
    const neuf = !estOuvert(j);
    if (neuf) { etat.ouverts.push(j.d); store.set('ouverts', etat.ouverts); }
    etat.courant = i; store.set('courant', i);
    if (!etat.apercu) { try { history.replaceState(null, '', '#' + ancre(j)); } catch (e) { /* adresse non modifiable ici */ } }
    rendreVerriere(); rendreJour();
    if (neuf) { const b = $('.porte[data-jour="' + i + '"]'); if (b) b.classList.add('vient-d-ouvrir'); }
    if (defiler) {
      const z = $('#jour'), doux = defiler !== 'net' && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      z.scrollIntoView({ behavior: doux ? 'smooth' : 'auto', block: 'start' }); z.focus({ preventScroll: true });
    }
  }

  /* ---------- Événements ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.jour != null) return ouvrir(+t.dataset.jour, true);
    if (t.dataset.aller != null) return ouvrir(+t.dataset.aller, true);
    if (t.dataset.public) { etat.public = t.dataset.public; store.set('public', etat.public); rendreEntete(); rendreJour(); return; }
    if (t.dataset.i != null) { sdk.sel = +t.dataset.i; majSudoku(true); return; }
    if (t.dataset.sdk === 'reset') { sdk.vals = sdk.jeu.grille.slice(); sdk.sel = -1; store.set(sdk.cle, sdk.vals); majSudoku(false); return; }
    if (t.dataset.sdk) return poser(+t.dataset.sdk.slice(1));
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'sdk-niveau') { etat.niveau = e.target.value; store.set('niveau', etat.niveau); chargerSudoku(JOURS[etat.courant]); majSudoku(false); }
    if (e.target.classList.contains('commune-select') && e.target.id !== 'sdk-niveau') { etat.commune = e.target.value || null; store.set('commune', etat.commune); rendreCommuneTete(); majMesses(); }
  });
  document.addEventListener('keydown', e => {
    if (!e.target.closest || !e.target.closest('#sdk-grille') || sdk.sel < 0) return;
    const N = sdk.jeu.N, pas = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N }[e.key];
    if (pas) {
      const n = sdk.sel + pas;
      if (n >= 0 && n < N * N && !(Math.abs(pas) === 1 && Math.floor(n / N) !== Math.floor(sdk.sel / N))) { sdk.sel = n; majSudoku(true); }
      e.preventDefault();
    } else if (/^[1-9]$/.test(e.key) && +e.key <= N) { poser(+e.key); e.preventDefault(); }
    else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { poser(0); e.preventDefault(); }
  });
  window.addEventListener('hashchange', () => suivreAdresse(true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    const d = aujourdhui(); if (d !== etat.jourJ) { etat.jourJ = d; rendreEntete(); rendreVerriere(); }
  });

  rendreEntete(); rendreCommuneTete(); rendreVerriere(); rendreJour();
  $('#partager').href = whatsapp(TEXTE_PARTAGE);
  $('#affichette').href = ADRESSE_PUBLIQUE + 'affichette.pdf';
  suivreAdresse('net');
  if (jourDeLAncre(location.hash) >= 0 && document.readyState !== 'complete') {
    /* arrivée par l'adresse d'un jour : une fois images et caractères chargés, la fiche a pu glisser ; on la remet sous les yeux */
    let touche = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => window.addEventListener(t, () => { touche = true; }, { once: true, passive: true }));
    Promise.all([new Promise(r => window.addEventListener('load', r, { once: true })), document.fonts ? document.fonts.ready : null])
      .then(() => { if (!touche) $('#jour').scrollIntoView({ block: 'start' }); });
  }
  fetch('messes.json').then(r => r.ok ? r.json() : Promise.reject(new Error('indisponible')))
    .then(d => { MESSES = d; indexerMesses(); messesEtat = 'ok'; majMesses(); })
    .catch(() => { messesEtat = 'erreur'; majMesses(); });
})();
