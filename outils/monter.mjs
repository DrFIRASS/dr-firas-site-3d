#!/usr/bin/env node
// Mode Cinéma : assemble les clips générés en un film qui suit le défilement.
//   Clips attendus : travail/clips/plan-1.mp4, plan-2.mp4... dans l'ordre de site.json.
//   Facultatif : plan-1-mobile.mp4 (vertical). Sinon le cadrage vertical suit le décalage des vues.
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { options, projet, lireJson, lancer, ffmpeg, encodage, ecrireFilm, affiches, echec } from './commun.mjs';
const o = options(), p = projet(o), site = lireJson(join(p, 'site.json')), src = join(p, 'travail', 'clips'), tmp = join(p, 'travail', 'montage'), ff = await ffmpeg();
const manque = site.plans.map((_, i) => `plan-${i + 1}.mp4`).filter((f) => !existsSync(join(src, f))); if (manque.length) echec(`clips absents dans travail/clips : ${manque.join(', ')}`);
const duree = (f) => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(spawnSync(ff, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr); if (!m) echec(`durée illisible : ${f}`); return +m[1] * 3600 + +m[2] * 60 + +m[3]; };
rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true }); mkdirSync(join(p, 'film'), { recursive: true });
for (const [nom, l, h, crf] of [['bureau', 1920, 1080, 23], ['mobile', 720, 1280, 25]]) {
  const liste = [];
  for (const [i, plan] of site.plans.entries()) {
    const m = join(src, `plan-${i + 1}-mobile.mp4`), f = nom === 'mobile' && existsSync(m) ? m : join(src, `plan-${i + 1}.mp4`), sortie = join(tmp, `${nom}-${i + 1}.mp4`);
    const dec = ((site.vues?.[i]?.decalage ?? 0) + (site.vues?.[i + 1]?.decalage ?? 0)) / 2, x = nom === 'mobile' && f !== m ? plan.mobileX ?? 0.5 + dec : 0.5;
    // La première image d'un clip répète la dernière du précédent : elle est retirée pour éviter un arrêt visible.
    const k = plan.duree / (duree(f) - (i ? 1 / 24 : 0)), images = Math.round(plan.duree * 24);
    await lancer(['-i', f, '-vf', `fps=24,${i ? 'trim=start_frame=1,' : ''}setpts=(PTS-STARTPTS)*${k.toFixed(5)},fps=24,scale=${l}:${h}:force_original_aspect_ratio=increase,crop=${l}:${h}:'max(0,min(iw-${l},iw*${x}-${l / 2}))':(ih-${h})/2,tpad=stop_mode=clone:stop_duration=1`, '-frames:v', String(images), ...encodage(crf), sortie]);
    liste.push(`file '${sortie.replaceAll("'", "'\\''")}'`);
  }
  const l2 = join(tmp, `${nom}.txt`); writeFileSync(l2, liste.join('\n'));
  await lancer(['-f', 'concat', '-safe', '0', '-i', l2, '-c', 'copy', '-movflags', '+faststart', join(p, 'film', `${nom}.mp4`)]);
}
ecrireFilm(p, site, { source: 'cinema' }); await affiches(p, site); rmSync(tmp, { recursive: true, force: true });
console.log('Film monté : film/bureau.mp4 et film/mobile.mp4');
