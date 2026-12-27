#!/usr/bin/env node
// Crée le dossier d'un site : node outils/nouveau.mjs --parcours marque|produit --dossier mon-site --nom "Nom" [--logo fichier.svg]
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { options, echec } from './commun.mjs';
const o = options(), racine = join(dirname(fileURLToPath(import.meta.url)), '..');
if (!['marque', 'produit'].includes(o.parcours) || typeof o.dossier !== 'string') echec('usage : --parcours marque|produit --dossier mon-site --nom "Nom" [--logo fichier.svg]');
const d = resolve(o.dossier); if (existsSync(d) && readdirSync(d).length) echec(`${d} existe déjà et n'est pas vide. Choisir un autre nom.`);
for (const s of ['sources', 'images', 'film', 'travail']) mkdirSync(join(d, s), { recursive: true });
cpSync(join(racine, 'gabarits', 'commun'), d, { recursive: true }); cpSync(join(racine, 'gabarits', o.parcours), d, { recursive: true }); cpSync(join(racine, 'scene3d'), join(d, 'scene3d'), { recursive: true });
const f = join(d, 'site.json'), site = JSON.parse(readFileSync(f, 'utf8')); site.nom = typeof o.nom === 'string' ? o.nom : ''; writeFileSync(f, JSON.stringify(site, null, 2));
if (typeof o.logo === 'string') { if (!/\.svg$/i.test(o.logo) || !existsSync(o.logo)) echec('--logo attend un fichier SVG existant.'); cpSync(o.logo, join(d, 'sources', 'logo.svg')); }
console.log(`Projet créé : ${d}`);
