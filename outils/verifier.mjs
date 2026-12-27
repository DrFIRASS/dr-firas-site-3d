#!/usr/bin/env node
// Vérifie l'ordinateur et installe les 2 dépendances des outils si besoin.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ici = dirname(fileURLToPath(import.meta.url));
if (+process.versions.node.split('.')[0] < 20) { console.error(`Node ${process.versions.node} est trop ancien : installer Node 20 ou plus sur https://nodejs.org`); process.exit(1); }
if (!existsSync(join(ici, 'node_modules', 'playwright-core')) || !existsSync(join(ici, 'node_modules', 'ffmpeg-static'))) {
  console.log('Installation des outils (une seule fois)...');
  const r = spawnSync('npm', ['install', '--no-fund', '--no-audit'], { cwd: ici, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) { console.error('npm install a échoué. Vérifier la connexion internet.'); process.exit(1); }
}
const { navigateur, ffmpeg } = await import('./commun.mjs');
await ffmpeg(); const n = await navigateur(), page = await n.newPage();
const gpu = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return null; const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'WebGL 2'; });
await n.close();
if (!gpu) { console.error('WebGL 2 est absent : le rendu 3D ne peut pas se faire sur cet ordinateur.'); process.exit(1); }
console.log(`Prêt. Node ${process.versions.node}, navigateur et ffmpeg trouvés.\nCarte graphique : ${gpu}`);
if (/swiftshader|llvmpipe/i.test(gpu)) console.log('Attention : rendu sans carte graphique, beaucoup plus lent. Utiliser --rapide pour les essais.');
