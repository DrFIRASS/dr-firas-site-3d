#!/usr/bin/env node
// Prépare dist/ : seulement ce que les visiteurs doivent recevoir. N'envoie rien.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { options, projet, lireJson, echec } from './commun.mjs';
const o = options(), p = projet(o), site = lireJson(join(p, 'site.json')), html = readFileSync(join(p, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/(og:image" content=")film\/[^"]*/, `$1film/${site.plans[0].id}-bureau.jpg`), d = join(p, 'dist');
if (site.publication === 'interdite') echec(`publication bloquée pour ce projet : ${site.raison ?? 'maquette non officielle'}. Il reste en local.`);
const reste = (html.match(/\sdata-exemple/g) ?? []).length; if (reste) echec(`${reste} texte(s) d'exemple à remplacer dans index.html (attribut data-exemple).`);
const conf = [...html.replace(/<[^>]+>/g, '\n').matchAll(/.*À CONFIRMER.*/g)].map((m) => m[0].trim()); if (conf.length && !o['accepter-a-confirmer']) echec(`${conf.length} information(s) « À CONFIRMER » encore visibles. Les compléter, les retirer, ou relancer avec --accepter-a-confirmer si le client est d'accord.`);
for (const f of ['film/film.json', 'film/bureau.mp4', 'film/mobile.mp4']) if (!existsSync(join(p, f))) echec(`fichier absent : ${f}`);
const partage = html.match(/og:image" content="([^"]+)/)?.[1]; if (partage && !/^https?:/.test(partage) && !existsSync(join(p, partage))) echec(`image de partage absente : ${partage}`);
rmSync(d, { recursive: true, force: true }); mkdirSync(d);
for (const f of ['index.html', 'base.css', 'style.css', 'film.js', 'polices', 'film', 'images']) if (existsSync(join(p, f))) cpSync(join(p, f), join(d, f), { recursive: true });
for (const m of new Set([...html.matchAll(/(?:src|href)="(sources\/[^"]+)"/g)].map((x) => x[1]))) { mkdirSync(join(d, 'sources'), { recursive: true }); cpSync(join(p, m), join(d, m)); }
// L'aperçu de partage (WhatsApp, LinkedIn...) demande une adresse d'image complète.
const domaine = typeof o.domaine === 'string' ? o.domaine.replace(/^https?:\/\//, '').replace(/\/.*$/, '') : '';
const final = domaine ? html.replace(/(property="og:image" content=")(?!https?:)/, `$1https://${domaine}/`).replace('</head>', `<link rel="canonical" href="https://${domaine}/">\n<meta property="og:url" content="https://${domaine}/">\n</head>`) : html;
if (!domaine) console.log("Conseil : ajouter --domaine mon-site.fr pour que l'aperçu de partage affiche l'image.");
writeFileSync(join(d, 'index.html'), final.replace(/^\s*\n/gm, ''));
writeFileSync(join(d, '.htaccess'), `Options -Indexes\nAddType video/mp4 .mp4\nAddType font/woff2 .woff2\n<IfModule mod_headers.c>\n  Header set X-Content-Type-Options "nosniff"\n  Header set Referrer-Policy "strict-origin-when-cross-origin"\n  <FilesMatch "\\.(woff2)$">\n    Header set Cache-Control "public, max-age=31536000, immutable"\n  </FilesMatch>\n  <FilesMatch "\\.(html|css|js|json|mp4|jpg)$">\n    Header set Cache-Control "no-cache"\n  </FilesMatch>\n</IfModule>\n`);
const poids = (x) => statSync(x).isDirectory() ? readdirSync(x).reduce((s, f) => s + poids(join(x, f)), 0) : statSync(x).size, mo = (n) => (n / 1048576).toFixed(1).replace('.', ',') + ' Mo';
console.log(`Prêt à publier : ${d}\nPoids total ${mo(poids(d))}, film bureau ${mo(poids(join(d, 'film/bureau.mp4')))}, film mobile ${mo(poids(join(d, 'film/mobile.mp4')))}.`);
