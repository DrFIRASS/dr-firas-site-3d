// Fonctions partagées : options, serveur local, navigateur, encodage du film.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

export const options = (args = process.argv.slice(2)) => { const o = { _: [] }; for (let i = 0; i < args.length; i++) { const a = args[i]; if (!a.startsWith('--')) o._.push(a); else { const s = args[i + 1]; if (s === undefined || s.startsWith('--')) o[a.slice(2)] = true; else { o[a.slice(2)] = s; i++; } } } return o; };
export const echec = (m) => { console.error(`ERREUR : ${m}`); process.exit(1); };
export const lireJson = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch (e) { echec(`${f} : ${e.message}`); } };
export const projet = (o) => { const p = resolve(o.projet ?? '.'); if (!existsSync(join(p, 'site.json'))) echec(`pas de site.json dans ${p}. Lancer depuis le dossier du projet ou ajouter --projet.`); return p; };

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
// Sert un seul dossier, sur cet ordinateur seulement (127.0.0.1).
export function servir(racine, port = 0) {
  racine = resolve(racine);
  const s = createServer((req, res) => {
    let f; try { f = normalize(join(racine, decodeURIComponent(new URL(req.url, 'http://x').pathname))); } catch { res.writeHead(400).end(); return; }
    if (f !== racine && !f.startsWith(racine + sep)) { res.writeHead(403).end(); return; }
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { res.writeHead(404).end('Introuvable'); return; }
    const taille = statSync(f).size, h = { 'Content-Type': TYPES[extname(f).toLowerCase()] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (m && (m[1] || m[2])) {
      const a = m[1] ? +m[1] : Math.max(0, taille - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], taille - 1) : taille - 1;
      if (a > b) { res.writeHead(416, { 'Content-Range': `bytes */${taille}` }).end(); return; }
      res.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${taille}`, 'Content-Length': b - a + 1 }); createReadStream(f, { start: a, end: b }).pipe(res);
    } else { res.writeHead(200, { ...h, 'Content-Length': taille }); createReadStream(f).pipe(res); }
  });
  return new Promise((ok, ko) => { s.once('error', ko); s.listen(port, '127.0.0.1', () => ok({ serveur: s, port: s.address().port, adresse: `http://localhost:${s.address().port}` })); });
}

export async function navigateur(opt = {}) {
  const { chromium } = await import('playwright-core');
  const args = ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])];
  const essais = process.env.CHROME_PATH ? [{ executablePath: process.env.CHROME_PATH }] : [{ channel: 'chrome' }, { channel: 'msedge' }, { channel: 'chromium' }];
  for (const e of essais) { try { return await chromium.launch({ headless: true, args, ...e, ...opt }); } catch (err) { if (e === essais.at(-1)) echec(`aucun navigateur Chrome ou Edge trouvé. Installer Google Chrome. (${String(err.message).split('\n')[0]})`); } }
}

let ff;
export async function ffmpeg() {
  if (ff) return ff;
  const local = (await import('ffmpeg-static').catch(() => ({}))).default;
  for (const c of [local, 'ffmpeg']) if (c && spawnSync(c, ['-version']).status === 0) return (ff = c);
  echec('ffmpeg introuvable. Lancer « npm install » dans le dossier outils.');
}
export async function lancer(args, entree) {
  const p = spawn(await ffmpeg(), ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: [entree ? 'pipe' : 'ignore', 'inherit', 'inherit'] });
  const fin = new Promise((ok, ko) => { p.on('error', ko); p.on('close', (c) => (c === 0 ? ok() : ko(new Error(`ffmpeg a échoué (code ${c})`)))); });
  if (!entree) return fin;
  await entree(p.stdin); p.stdin.end(); return fin;
}
// Images clés très rapprochées : le navigateur peut sauter à n'importe quel instant sans attendre.
export const encodage = (crf = 21) => ['-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-g', '4', '-keyint_min', '4', '-sc_threshold', '0', '-bf', '0', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart'];

export function ecrireFilm(p, site, { source }) {
  let t = 0; const plans = site.plans.map((x) => ({ id: x.id, debut: +t.toFixed(3), fin: +(t += x.duree).toFixed(3) }));
  mkdirSync(join(p, 'film'), { recursive: true });
  writeFileSync(join(p, 'film', 'film.json'), JSON.stringify({ duree: +t.toFixed(3), source, bureau: 'film/bureau.mp4', mobile: 'film/mobile.mp4', plans }, null, 2));
}
export async function affiches(p, site) {
  let t = 0; for (const x of site.plans) { const a = Math.max(0, t + x.duree * 0.55);
    for (const f of ['bureau', 'mobile']) await lancer(['-ss', a.toFixed(3), '-i', join(p, 'film', `${f}.mp4`), '-frames:v', '1', '-q:v', '3', join(p, 'film', `${x.id}-${f}.jpg`)]); t += x.duree; }
  for (const f of ['bureau', 'mobile']) await lancer(['-i', join(p, 'film', `${f}.mp4`), '-frames:v', '1', '-q:v', '2', join(p, 'film', `debut-${f}.jpg`)]);
}
