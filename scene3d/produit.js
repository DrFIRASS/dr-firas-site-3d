// Décor PRODUIT : un studio photo courbe, clair ou sombre. L'objet vient d'un module de scene3d/objets/.
import { THREE, reflets, DEG } from './studio.js';

export async function decorProduit(studio, site) {
  const clair = site.theme !== 'sombre', scene = new THREE.Scene();
  const module = await import(new URL(site.objet, location.href));
  const objet = await module.creer(THREE, { finition: site.finition });
  const fond = new THREE.Color(site.fond ?? (clair ? '#b9bdc3' : '#17191d'));
  scene.background = fond.clone().multiplyScalar(clair ? 0.93 : 0.4);

  // Cyclorama : le sol remonte en courbe, aucune ligne d'horizon.
  const bordSol = site.rayonStudio ?? 9, pts = [[0, 0], [bordSol, 0]]; for (let i = 1; i <= 18; i++) { const a = i / 18 * 90 * DEG; pts.push([bordSol + Math.sin(a) * 9, 9 - Math.cos(a) * 9]); } pts.push([bordSol + 9, 40]);
  const cyc = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 96),
    new THREE.MeshPhysicalMaterial({ color: fond, roughness: clair ? 0.62 : 0.72, metalness: 0, side: THREE.DoubleSide, envMapIntensity: clair ? 0.34 : 0.55, clearcoat: 0, clearcoatRoughness: 0.3 }));
  cyc.receiveShadow = true; scene.add(cyc);

  // Réglages facultatifs du projet : halo de lumière au sol et sol brillant (reflet de l'objet, plus fort en vue rasante).
  const brillant = site.solBrillant ?? 0, halo = site.haloSol;
  if (brillant || halo) {
    cyc.material.transparent = brillant > 0;
    cyc.material.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying vec3 vMonde;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vMonde = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = 'varying vec3 vMonde;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb *= ${(halo ? halo.bord : 1).toFixed(3)} + ${(halo ? 1 - halo.bord : 0).toFixed(3)} * (1. - smoothstep(${(halo?.de ?? 1).toFixed(2)}, ${(halo?.a ?? 9).toFixed(2)}, length(vMonde)));
        gl_FragColor.rgb += vec3(${new THREE.Color(site.haloMur ?? '#000000').toArray().map((v) => v.toFixed(5)).join(', ')}) * smoothstep(2.5, 11., length(vMonde.xz)) * exp(-max(vMonde.y, 0.) / 4.5);
        gl_FragColor.a = 1. - ${brillant.toFixed(3)} * (.25 + .75 * pow(1. - abs(dot(normalize(vViewPosition), normalize(vNormal))), 2.)) * (1. - smoothstep(5.5, 8.8, length(vMonde.xz)));`);
    };
  }
  let miroir = null;
  if (brillant) {
    miroir = await module.creer(THREE, { finition: site.finition }); const g = new THREE.Group(); g.scale.y = -1; g.add(miroir.racine); scene.add(g); miroir.groupe = g;
    const lampes = []; miroir.racine.traverse((o) => { if (o.isLight) lampes.push(o); }); lampes.forEach((o) => o.parent.remove(o));
  }
  let tirage = 0; const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

  scene.environment = reflets(studio.renderer, site.panneaux ?? (clair
    ? [{ taille: [12, 7], position: [0, 12, 2], force: 3.4 }, { taille: [3, 11], position: [-12, 4, 4], force: 4.5 }, { taille: [2, 11], position: [12, 4, -2], force: 3.4 }, { taille: [15, 2], position: [0, 3, 13], force: 1.3 }]
    : [{ taille: [9, 2.4], position: [0, 12, 0], force: 7 }, { taille: [1.4, 12], position: [-12, 4, 3], force: 10 }, { taille: [1, 12], position: [12, 4, -4], force: 10, couleur: site.accentLumiere ?? '#ffffff' }, { taille: [12, 0.8], position: [0, 2, 13], force: 1.6 }]),
    site.fondReflets ?? (clair ? '#aeb3ba' : '#020303'));
  scene.environmentIntensity = site.intensiteReflets ?? (clair ? 0.8 : 1.7);

  const lumiere = (coul, f, pos, ombre) => {
    const l = new THREE.DirectionalLight(coul, f); l.position.set(...pos); scene.add(l);
    if (ombre) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.012; }
    return l;
  };
  const dessus = lumiere('#ffffff', (clair ? 2.5 : 2.6) * (site.forceLumiere ?? 1), site.lumiere ?? [2.2, 9, 2.4], true), cote = lumiere(clair ? '#ffffff' : '#cfe0ff', clair ? 0.45 : 0.5, [-7, 5, -3], true);

  objet.racine.traverse((o) => { if (o.isMesh) { o.castShadow = !o.userData.vitre; o.receiveShadow = true; } });
  // Une intensité de reflets propre à une matière n'agit que si la matière porte elle-même la carte de reflets.
  for (const o of [objet, miroir]) o?.racine.traverse((x) => { const m = x.material; if (m?.isMeshStandardMaterial && m.envMapIntensity !== 1 && !m.envMap) { m.envMap = scene.environment; m.envMapIntensity *= scene.environmentIntensity; } });
  scene.add(objet.racine);
  return {
    scene, lumieres: [{ lumiere: dessus, rayon: 1.7 }, { lumiere: cote, rayon: 2.2 }], reculPortrait: site.reculPortrait ?? 1.9, montePortrait: 0.1,
    finition: (n) => objet.finition?.(n),
    poser(p, numero, dt) {
      objet.racine.rotation.y = p.tour * DEG; objet.poser?.(p.etat, numero / 24 + dt, p);
      if (miroir) { // Le reflet tremble un peu d'une passe à l'autre : plus la pièce est haute, plus il est flou.
        miroir.racine.rotation.y = p.tour * DEG; miroir.poser?.(p.etat, numero / 24 + dt, p); tirage = tirage % 24 + 1;
        miroir.groupe.rotation.x = (halton(tirage, 2) - 0.5) * 0.04; miroir.groupe.rotation.z = (halton(tirage, 3) - 0.5) * 0.04; miroir.groupe.position.y = -0.002;
      }
    },
  };
}
