#!/usr/bin/env node
// Contrôle le site dans un vrai navigateur, sur ordinateur et sur mobile. Captures dans travail/controle/.
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { options, projet, servir, navigateur, lancer } from './commun.mjs';
const o = options(), p = projet(o), d = join(p, 'travail', 'controle'); rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true });
const { serveur, adresse } = await servir(p), nav = await navigateur(), soucis = [], note = (f, m) => soucis.push(`[${f}] ${m}`);
for (const [f, l, h, mobile] of [['bureau', 1440, 900, false], ['mobile', 390, 844, true]]) {
  const page = await nav.newPage({ viewport: { width: l, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) note(f, `console : ${m.text().slice(0, 200)}`); }); page.on('pageerror', (e) => note(f, `erreur : ${e.message}`));
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(adresse) && !/^(data|blob):/.test(u)) note(f, `appel extérieur : ${u}`); }); page.on('response', (r) => { if (r.status() >= 400) note(f, `${r.status()} : ${r.url()}`); });
  await page.goto(adresse); await page.waitForSelector('.film-pret', { timeout: 30000 }).catch(() => note(f, 'le film ne se charge pas'));
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' }); await page.waitForTimeout(3600);
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) note(f, 'la page déborde en largeur');
  const plans = await page.$$eval('.plan', (e) => e.map((x) => ({ id: x.dataset.plan, y: x.offsetTop, h: x.offsetHeight }))), temps = [];
  const course = await page.evaluate(() => { const s = document.querySelector('.film'); return { h: s.offsetHeight, vh: innerHeight }; });
  let n = 0; const photo = () => page.screenshot({ path: join(d, `${f}-${String(++n).padStart(2, '0')}.png`) });
  for (const [i, x] of plans.entries()) {
    await page.evaluate((y) => scrollTo(0, y), i ? (x.y + x.h * 0.5) / course.h * (course.h - course.vh) : 0); await page.waitForTimeout(1100);
    temps.push(await page.evaluate(() => document.querySelector('.film video').currentTime)); await photo();
    // Une image presque unie veut dire que le sujet est sorti du cadre ou que la caméra est derrière un mur.
    const relief = await page.evaluate(() => { const v = document.querySelector('.film video'), c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(v, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data, l = []; for (let k = 0; k < d.length; k += 4) l.push(0.3 * d[k] + 0.6 * d[k + 1] + 0.1 * d[k + 2]); const m = l.reduce((x, y) => x + y) / l.length; return Math.sqrt(l.reduce((x, y) => x + (y - m) ** 2, 0) / l.length); });
    if (relief < 4) note(f, `plan « ${x.id} » : l'image du film est presque unie, le sujet a sans doute disparu`);
    const vu = await page.evaluate((id) => { const t = document.querySelector(`[data-plan="${id}"] .plan-texte`), b = document.querySelector('.bande')?.getBoundingClientRect(), e = document.querySelector('.entete').getBoundingClientRect(); const r = [...t.children].map((c) => c.getBoundingClientRect()); return { o: getComputedStyle(t).opacity, haut: r[0].top - e.bottom, bas: (b?.top ?? innerHeight) - r.at(-1).bottom, droite: innerWidth - Math.max(...r.map((c) => c.right)) }; }, x.id);
    if (vu.o < 0.9) note(f, `le texte du plan « ${x.id} » n'apparaît pas`); if (vu.haut < 0) note(f, `plan « ${x.id} » : le texte passe sous l'en-tête`); if (vu.bas < 6) note(f, `plan « ${x.id} » : le texte touche la bande de montage`); if (vu.droite < 0) note(f, `plan « ${x.id} » : le texte sort de l'écran`);
  }
  if (temps.some((t, i) => i && t <= temps[i - 1] + 0.3)) note(f, `le film ne suit pas le défilement (${temps.map((t) => t.toFixed(1)).join(', ')})`);
  await page.evaluate((y) => scrollTo(0, y), plans[1].y); await page.waitForTimeout(900); if (await page.evaluate(() => document.querySelector('.film video').currentTime) > temps.at(-1) - 1) note(f, 'le film ne revient pas en arrière');
  for (const s of await page.$$('main > section:not(.film)')) { await s.evaluate((e) => { const cible = e.querySelector('h2') ?? e; scrollTo(0, cible.getBoundingClientRect().top + scrollY - 140); }); await page.waitForTimeout(350); await photo(); }
  const avant = await page.evaluate(() => scrollY); await page.evaluate(() => scrollTo(0, 1e7)); await page.waitForTimeout(300); if (await page.evaluate(() => scrollY) > avant + 20) await photo();
  for (const b of await page.$$('[data-choix] button')) { await b.click(); await page.waitForTimeout(120); if (!(await b.evaluate((e) => { const i = e.closest('[data-choix]').querySelector('[data-vue]'); return i.decode().then(() => i.naturalWidth > 0, () => false); }))) note(f, `image absente : ${await b.textContent()}`); }
  for (const m of await page.$$eval('a[href^="#"]', (a) => a.map((x) => x.getAttribute('href')).filter((x) => x.length > 1 && !document.querySelector(x)))) note(f, `lien mort : ${m}`);
  if (await page.$$eval('h1', (e) => e.length) !== 1) note(f, 'il faut un seul titre h1'); if (await page.$$eval('img', (e) => e.some((i) => !i.hasAttribute('alt')))) note(f, 'une image n\'a pas de texte alternatif');
  await page.close();
  await lancer(['-i', join(d, `${f}-%02d.png`), '-vf', `scale=${mobile ? 300 : 720}:-1,tile=${mobile ? 6 : 3}x${Math.ceil(n / (mobile ? 6 : 3))}:padding=8:color=0x808080`, '-frames:v', '1', '-q:v', '3', join(d, `planche-${f}.jpg`)]);
}
const calme = await nav.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } }); await calme.goto(adresse); await calme.waitForTimeout(600);
if (!(await calme.$('.film-calme'))) note('mouvement réduit', 'le film devrait laisser place aux images fixes');
await nav.close(); serveur.close();
if (soucis.length) { console.log(`${soucis.length} point(s) à corriger :\n- ${[...new Set(soucis)].join('\n- ')}`); process.exitCode = 1; } else console.log('Contrôle réussi : bureau, mobile et mouvement réduit.');
console.log('À regarder : travail/controle/planche-bureau.jpg et planche-mobile.jpg');
