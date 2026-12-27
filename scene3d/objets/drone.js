// Exemple d'objet : un drone pliable inventé, avec une batterie qui sort (champ libre « batterie » des vues). 1 unité = 20 cm environ, avant vers +z, sol à y = 0.
// etat 0 = replié, etat 1 = déployé.
const FINITIONS = {
  graphite: { coque: '#3b3f46', metal: '#8d9299' },
  argent: { coque: '#b9bec4', metal: '#d4d8dc' },
  nuit: { coque: '#1b2a44', metal: '#8fa0b8' },
};

export async function creer(THREE, { finition = 'graphite' } = {}) {
  const racine = new THREE.Group(), D = Math.PI / 180;
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const M = {
    coque: phys({ color: FINITIONS.graphite.coque, roughness: 0.42, metalness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
    metal: phys({ color: FINITIONS.graphite.metal, roughness: 0.24, metalness: 1 }),
    noir: phys({ color: '#0b0c0e', roughness: 0.5, metalness: 0.1 }),
    laque: phys({ color: '#040506', roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 }),
    gomme: phys({ color: '#121315', roughness: 0.85 }),
    verre: phys({ color: '#0a1020', roughness: 0.1, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.7, iridescenceIOR: 1.8 }),
    oeil: phys({ color: '#0b1a38', roughness: 0.12, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.09, iridescence: 0.5, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 180] }),
    vitre: phys({ color: '#0d1424', roughness: 0.1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.09, transparent: true, opacity: 0.22, iridescence: 0.35, iridescenceIOR: 1.5, iridescenceThicknessRange: [260, 260], depthWrite: false }),
    pale: phys({ color: '#15171a', roughness: 0.38, metalness: 0.1, clearcoat: 0.4, side: THREE.DoubleSide }),
    pack: phys({ color: '#23262b', roughness: 0.5, metalness: 0.25, clearcoat: 0.2 }),
    voyant: new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveIntensity: 2.6 }),
  };
  const bloc = (l, h, p, r = 0.03) => new THREE.RoundedBoxGeometry(l, h, p, 6, r);
  const cyl = (r1, r2, h, n = 72) => new THREE.CylinderGeometry(r1, r2, h, n);
  const pose = (geo, mat, x = 0, y = 0, z = 0, parent = corps, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; };

  const corps = new THREE.Group(); corps.position.y = 0.586; racine.add(corps);
  // Coque : volume arrondi, effilé vers l'avant et vers le haut.
  const effile = (g, haut, avant, plonge) => {
    const p = g.attributes.position; g.computeBoundingBox(); const b = g.boundingBox;
    for (let i = 0; i < p.count; i++) { const ty = (p.getY(i) - b.min.y) / (b.max.y - b.min.y), tz = Math.max(0, p.getZ(i) / b.max.z); p.setX(i, p.getX(i) * (1 - haut * ty * ty) * (1 - avant * tz * tz)); p.setY(i, p.getY(i) - plonge * tz * tz * ty * ty * (3 - 2 * ty)); }
    g.computeVertexNormals(); return g;
  };
  const dalle = (l, h, p, r, plonge = 0) => effile(new THREE.RoundedBoxGeometry(l, h, p, 20, r), 0.16, 0.16, plonge);
  // Logement de la batterie : la coque supérieure est percée, un bac sombre apparaît dessous.
  const LOGE = { l: 0.47, p: 0.83, z: -0.33 };
  M.dessus = M.coque.clone();
  M.dessus.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vLoc;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLoc = position;');
    sh.fragmentShader = 'varying vec3 vLoc;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { vec2 q = abs(vec2(vLoc.x, vLoc.z - (${LOGE.z}))) - vec2(${LOGE.l / 2}, ${LOGE.p / 2}) + .03; if (vLoc.y > 0. && length(max(q, 0.)) + min(max(q.x, q.y), 0.) < .03) discard; }`);
  };
  pose(dalle(0.78, 0.2, 1.72, 0.09, 0.07), M.dessus, 0, 0.12, 0);
  const bac = phys({ color: '#17191c', roughness: 0.55, metalness: 0.2, side: THREE.BackSide });
  pose(new THREE.BoxGeometry(LOGE.l, 0.16, LOGE.p), bac, 0, 0.135, LOGE.z);
  pose(dalle(0.75, 0.026, 1.66, 0.012), M.metal, 0, 0.012, 0);
  pose(dalle(0.76, 0.2, 1.64, 0.08, 0.03), M.coque, 0, -0.085, 0);
  // Batterie, bouton, rainures, prises d'air.
  // La batterie sort par le haut, en pivotant sur son bord avant.
  const or = phys({ color: '#c79a4b', roughness: 0.3, metalness: 1 });
  for (const s of [-1, 1]) pose(bloc(0.014, 0.02, 0.74, 0.006), M.metal, s * (LOGE.l / 2 - 0.004), 0.15, LOGE.z);
  pose(bloc(0.24, 0.03, 0.07, 0.01), M.noir, 0, 0.07, LOGE.z + 0.3);
  for (let i = 0; i < 6; i++) pose(bloc(0.018, 0.012, 0.05, 0.003), or, -0.075 + i * 0.03, 0.087, LOGE.z + 0.3);
  const batterie = new THREE.Group(); batterie.position.set(0, 0.237, 0.1); corps.add(batterie);
  const B = (geo, mat, x, y, z, ...r) => pose(geo, mat, x, y - 0.237, z - 0.1, batterie, ...r);
  B(bloc(0.5, 0.05, 0.86, 0.022), M.coque, 0, 0.212, -0.33);
  B(bloc(0.44, 0.14, 0.79, 0.03), M.pack, 0, 0.133, LOGE.z);
  B(bloc(0.445, 0.02, 0.795, 0.008), M.metal, 0, 0.165, LOGE.z);
  for (const s of [-1, 1]) B(bloc(0.008, 0.045, 0.5, 0.003), M.noir, s * 0.2205, 0.115, LOGE.z);
  B(bloc(0.5, 0.004, 0.012, 0.002), M.noir, 0, 0.2375, -0.02);
  for (let i = 0; i < 4; i++) B(cyl(0.011, 0.011, 0.006, 24), i < 3 ? M.voyant : M.noir, -0.066 + i * 0.044, 0.2385, -0.6);
  B(cyl(0.042, 0.042, 0.01, 48), M.metal, 0, 0.2375, -0.48);
  B(new THREE.TorusGeometry(0.047, 0.004, 12, 60), M.noir, 0, 0.238, -0.48, 90 * D);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) pose(bloc(0.02, 0.05, 0.012, 0.005), M.noir, s * 0.371, -0.07, -0.18 + i * 0.045);
  // Visière avant : 2 capteurs optiques derrière une laque noire.
  pose(bloc(0.56, 0.17, 0.1, 0.05), M.laque, 0, 0.045, 0.822);
  for (const s of [-1, 1]) { pose(cyl(0.05, 0.05, 0.02), M.metal, s * 0.17, 0.05, 0.872, corps, 90 * D); 
    pose(cyl(0.043, 0.043, 0.022), M.noir, s * 0.17, 0.05, 0.8735, corps, 90 * D);
    pose(new THREE.TorusGeometry(0.047, 0.004, 14, 72), M.metal, s * 0.17, 0.05, 0.883, corps);
    pose(new THREE.TorusGeometry(0.031, 0.0025, 12, 60), M.metal, s * 0.17, 0.05, 0.886, corps);
    const d = pose(new THREE.SphereGeometry(0.05, 56, 28, 0, Math.PI * 2, 0, 0.62), M.oeil, s * 0.17, 0.05, 0.8475, corps, 90 * D); d.scale.y = 0.95; }
  pose(bloc(0.1, 0.008, 0.01, 0.003), M.voyant, 0, 0.05, 0.873);
  // Arrière : 2 capteurs et la bande lumineuse.
  pose(bloc(0.5, 0.12, 0.06, 0.03), M.laque, 0, 0.02, -0.835); pose(bloc(0.36, 0.01, 0.01, 0.004), M.voyant, 0, 0.02, -0.867);

  // Nacelle et caméra.
  const nacelle = new THREE.Group(); nacelle.position.set(0, -0.2, 0.68); corps.add(nacelle);
  pose(cyl(0.078, 0.078, 0.07), M.gomme, 0, 0.022, -0.01, nacelle); pose(cyl(0.062, 0.062, 0.07), M.metal, 0, -0.03, 0, nacelle);
  for (const s of [-1, 1]) pose(bloc(0.034, 0.22, 0.09, 0.015), M.coque, s * 0.178, -0.15, 0.01, nacelle);
  pose(bloc(0.39, 0.036, 0.09, 0.015), M.coque, 0, -0.055, 0.01, nacelle);
  const cam = new THREE.Group(); cam.position.set(0, -0.19, 0.03); nacelle.add(cam);
  pose(bloc(0.3, 0.23, 0.24, 0.055), M.coque, 0, 0, 0, cam);
  const tube = (r1, r2, h) => new THREE.CylinderGeometry(r1, r2, h, 96, 1, true);
  const interieur = phys({ color: '#0c0d10', roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide });
  pose(tube(0.1, 0.106, 0.1), M.metal, 0, 0, 0.15, cam, 90 * D);
  for (let i = 0; i < 60; i++) { const t = i / 60 * Math.PI * 2; pose(bloc(0.0045, 0.006, 0.034, 0.0015), M.noir, Math.cos(t) * 0.1035, Math.sin(t) * 0.1035, 0.15, cam, 0, 0, t + 90 * D); }
  pose(new THREE.TorusGeometry(0.093, 0.0085, 20, 110), M.metal, 0, 0, 0.202, cam);
  pose(tube(0.086, 0.06, 0.075), interieur, 0, 0, 0.164, cam, 90 * D);
  for (const [rr, z, e] of [[0.078, 0.193, 0.004], [0.07, 0.174, 0.0035], [0.062, 0.155, 0.003]]) pose(new THREE.TorusGeometry(rr, e, 14, 90), M.noir, 0, 0, z, cam);
  pose(new THREE.TorusGeometry(0.052, 0.003, 14, 80), M.metal, 0, 0, 0.142, cam);
  pose(cyl(0.064, 0.064, 0.01), M.noir, 0, 0, 0.128, cam, 90 * D);
  const coeur = pose(new THREE.SphereGeometry(0.07, 72, 36, 0, Math.PI * 2, 0, 0.8), M.verre, 0, 0, 0.089, cam, 90 * D); coeur.scale.y = 0.95;
  const L = pose(new THREE.SphereGeometry(0.13, 72, 36, 0, Math.PI * 2, 0, 0.7), M.vitre, 0, 0, 0.098, cam, 90 * D); L.castShadow = false; L.renderOrder = 2; L.userData.vitre = true;
  for (const s of [-1, 1]) pose(cyl(0.045, 0.045, 0.02), M.metal, s * 0.2, 0, 0, cam, 0, 0, 90 * D);

  // Pale : profil effilé et vrillé.
  const pale = () => {
    const g = new THREE.PlaneGeometry(1, 1, 40, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i), lg = 0.075 * Math.pow(Math.sin(Math.min(1, 0.1 + u * 0.92) * Math.PI), 0.55) + 0.012, a = (24 - 17 * u) * D, w = v * lg; p.setXYZ(i, 0.035 + u * 0.44, w * Math.sin(a) + 0.018 * u * u + 0.012 * (0.25 - v * v), w * Math.cos(a) + 0.012 * u); }
    g.computeVertexNormals(); return g;
  };
  const bras = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const avant = sz > 0, g = new THREE.Group(); g.position.set(sx * 0.425, avant ? 0.045 : -0.075, avant ? 0.5 : -0.52); corps.add(g);
    pose(bloc(0.2, 0.1, 0.13, 0.03), M.coque, sx * 0.335, avant ? 0.045 : -0.075, avant ? 0.5 : -0.52);
    pose(cyl(0.085, 0.085, 0.15), M.metal, 0, 0, 0, g); pose(cyl(0.06, 0.06, 0.156), M.coque, 0, 0, 0, g);
    const lg = 0.92, poutre = new THREE.RoundedBoxGeometry(lg, 0.075, 0.105, 8, 0.034), pp = poutre.attributes.position;
    for (let i = 0; i < pp.count; i++) { const u = pp.getX(i) / lg + 0.5; pp.setZ(i, pp.getZ(i) * (1.12 - 0.32 * u)); }
    poutre.computeVertexNormals(); pose(poutre, M.coque, lg / 2, 0, 0, g);
    pose(bloc(0.5, 0.008, 0.012, 0.003), M.metal, 0.47, 0.037, 0, g);
    const mot = new THREE.Group(); mot.position.set(lg, 0, 0); g.add(mot);
    pose(cyl(0.098, 0.088, 0.12), M.coque, 0, 0, 0, mot); pose(cyl(0.092, 0.095, 0.075), M.metal, 0, 0.095, 0, mot); pose(cyl(0.05, 0.08, 0.02), M.noir, 0, 0.142, 0, mot);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; pose(bloc(0.009, 0.05, 0.006, 0.002), M.noir, Math.cos(a) * 0.0935, 0.095, Math.sin(a) * 0.0935, mot, 0, -a + 90 * D); }
    pose(bloc(0.014, 0.012, 0.05, 0.004), M.voyant, 0.094, -0.02, 0, mot);
    const pied = pose(bloc(0.05, avant ? 0.6 : 0.48, 0.07, 0.022), M.coque, 0, avant ? -0.33 : -0.27, 0, mot);
    pose(bloc(0.054, 0.05, 0.075, 0.02), M.gomme, 0, avant ? -0.305 : -0.245, 0, pied); pied.scale.set(1, 1, 1);
    const rot = new THREE.Group(); rot.position.y = 0.165; mot.add(rot); pose(cyl(0.032, 0.036, 0.034), M.metal, 0, 0, 0, rot);
    const pales = [0, 1].map((k) => { const q = new THREE.Group(); rot.add(q); pose(pale(), M.pale, 0, 0, 0, q); q.userData.k = k; return q; });
    bras.push({ g, rot, pales, pied, sx, sz, avant });
  }
  const finitionFn = (n) => { const f = FINITIONS[n] ?? FINITIONS.graphite; M.coque.color.set(f.coque); M.dessus.color.set(f.coque); M.metal.color.set(f.metal); };
  finitionFn(finition);

  return {
    racine, finitions: Object.keys(FINITIONS), finition: finitionFn,
    poser(etat, temps, p = {}) {
      const h = p.batterie ?? 0; batterie.position.y = 0.237 + 0.3 * h; batterie.rotation.x = 0.2 * h; batterie.position.z = 0.1 - 0.05 * h;
      const s = (a, b) => { const t = Math.min(1, Math.max(0, (etat - a) / (b - a))); return t * t * (3 - 2 * t); };
      for (const b of bras) {
        const k = b.avant ? s(0, 0.7) : s(0.18, 0.9);
        // Déployé : les bras partent en diagonale. Replié : ils longent le corps.
        const ouvert = b.avant ? 38 : -32, ferme = b.avant ? -80 : 78;
        const a = ferme + (ouvert - ferme) * k; b.g.rotation.y = b.sx > 0 ? -a * D : (180 + a) * D;
        const alignement = b.g.rotation.y, tourne = s(0.85, 1) * temps * 0.9 * (b.sx * b.sz);
        b.rot.rotation.y = -alignement + (b.avant ? 0.5 : 0.9) * k * b.sx + tourne + Math.PI / 2;
        b.pales.forEach((q) => { q.rotation.y = q.userData.k * (0.12 + (Math.PI - 0.12) * s(0.5, 1)); });
        b.pied.rotation.z = 0;
      }
    },
  };
}
