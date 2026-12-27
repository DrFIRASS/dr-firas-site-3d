#!/usr/bin/env node
// Mode Découverte : calcule le film et les images du site en 3D sur l'ordinateur. 0 crédit.
//   node outils/rendre.mjs --vues            une image par vue clé (planche de validation)
//   node outils/rendre.mjs --film            film bureau (16:9) et mobile (vertical)
//   node outils/rendre.mjs --images          images des sections (site.json, liste « images »)
//   --rapide : moins de passes, pour un essai
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { options, projet, lireJson, servir, navigateur, lancer, encodage, ecrireFilm, affiches, echec } from './commun.mjs';

const o = options(), p = projet(o), site = lireJson(join(p, 'site.json'));
if (!(o.vues || o.film || o.images)) echec('choisir --vues, --film ou --images.');
if (site.vues?.length !== site.plans?.length + 1) echec(`il faut une vue de plus que de plans : ${site.vues?.length} vues pour ${site.plans?.length} plans.`);
const { serveur, adresse } = await servir(p), nav = await navigateur(), ips = 24;
const ouvrir = async (l, h, passes) => {
  const page = await nav.newPage({ viewport: { width: Math.min(l, 1600), height: Math.min(h, 1600) } });
  page.on('console', (m) => { if (m.type() === 'error') console.error('  page :', m.text().slice(0, 400)); });
  await page.goto(`${adresse}/scene3d/scene.html?l=${l}&h=${h}&passes=${passes}`);
  await page.waitForFunction('window.pret || window.erreur', null, { timeout: 120000 });
  const e = await page.evaluate('window.erreur'); if (e) echec(e);
  return page;
};
// site.json, "rendu": { "passes": 40 } : image plus fine, calcul plus long. --rapide garde la priorité.
const passes = (essai, final) => (o.rapide ? essai : Math.max(final, site.rendu?.passes ?? 0));
const octets = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
const debut = Date.now();
try {
  if (o.vues) {
    const d = join(p, 'travail', 'vues'); mkdirSync(d, { recursive: true });
    const n = site.vues.length;
    for (const [nom, l, h, taille, c] of [['vue', 1920, 1080, 800, Math.ceil(n / Math.ceil(n / 3))], ['mobile', 720, 1280, 340, n]]) {
      const page = await ouvrir(l, h, passes(8, 24));
      for (const [i, v] of site.vues.entries()) writeFileSync(join(d, `${nom}-${i + 1}.png`), octets(await page.evaluate(([x, f]) => window.photo(x, f), [v, site.finition])));
      await page.close();
      await lancer(['-i', join(d, `${nom}-%d.png`), '-vf', `scale=${taille}:-1,tile=${c}x${Math.ceil(n / c)}:padding=12:margin=12:color=0x111111`, '-frames:v', '1', '-q:v', '2', join(p, 'travail', nom === 'vue' ? 'planche-vues.jpg' : 'planche-mobile.jpg')]);
    }
    console.log(`Vues : ${n} images, planches travail/planche-vues.jpg et travail/planche-mobile.jpg`);
  }
  if (o.images) {
    const d = join(p, 'images'); mkdirSync(d, { recursive: true });
    const tailles = {}; for (const im of site.images ?? []) (tailles[`${im.largeur ?? 1600}x${im.hauteur ?? 1000}`] ??= []).push(im);
    for (const [t, liste] of Object.entries(tailles)) { const [l, h] = t.split('x').map(Number), page = await ouvrir(l, h, passes(8, 32));
      for (const im of liste) { const tmp = join(p, 'travail', 'tmp.png'); mkdirSync(join(p, 'travail'), { recursive: true }); writeFileSync(tmp, octets(await page.evaluate(([x, f]) => window.photo(x, f), [im.vue, im.finition ?? site.finition]))); await lancer(['-i', tmp, '-q:v', '3', join(d, `${im.nom}.jpg`)]); }
      await page.close(); }
    console.log(`Images : ${(site.images ?? []).length} dans images/`);
  }
  if (o.film) {
    mkdirSync(join(p, 'film'), { recursive: true });
    for (const [nom, l, h, crf] of [['bureau', 1920, 1080, 23], ['mobile', 720, 1280, 25]]) {
      const page = await ouvrir(l, h, passes(4, site.parcours === 'produit' ? 32 : 12)), total = Math.round((await page.evaluate('window.duree')) * ips);
      await lancer(['-f', 'image2pipe', '-framerate', String(ips), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_color_matrix=bt601:in_range=full:out_range=tv:out_color_matrix=bt709', ...encodage(crf), join(p, 'film', `${nom}.mp4`)], async (flux) => {
        for (let n = 0; n < total; n++) { const im = octets(await page.evaluate(([a, b]) => window.film(a, b), [n, ips])); if (!flux.write(im)) await new Promise((r) => flux.once('drain', r)); if (n % 48 === 0) console.log(`  ${nom} : ${n}/${total}`); }
      });
      await page.close();
    }
    ecrireFilm(p, site, { source: 'decouverte' }); await affiches(p, site);
    console.log('Film : film/bureau.mp4 et film/mobile.mp4');
  }
  console.log(`Terminé en ${Math.round((Date.now() - debut) / 1000)} s, 0 crédit.`);
} finally { await nav.close(); serveur.close(); }
