// Pour une carrosserie, un boîtier plié, un meuble en tôle : des plaques planes, un biseau fin, un jour entre elles.
//   import { creerTole } from './tole.js';
//   const tole = creerTole(THREE);
//   tole([[0, 0, 0], [0, 0, 2], [0, 1, 2], [0, 1, 0]], [1, 0, 0], M.acier, racine, { tranche: M.sombre });
// points : le contour dans l'espace. vers : le côté visible. Options : ep épaisseur, b biseau, jour espace autour,
// trous (vitres), recul enfoncement, tranche matière du bord.
export function creerTole(THREE) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const pose = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  const aire = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.y - b.x * a.y; }, 0) / 2;
  const rentrer = (p, d) => p.map((b, i) => {
    const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length];
    const u = b.clone().sub(a).normalize(), v = c.clone().sub(b).normalize(), n1 = new THREE.Vector2(-u.y, u.x), n2 = new THREE.Vector2(-v.y, v.x), k = 1 + n1.dot(n2);
    return b.clone().add(n1.add(n2).multiplyScalar(d / Math.max(0.12, k)));
  });
  // Une tôle : un polygone plan dans l'espace, une épaisseur, un bord biseauté, un jour autour.
  function tole(points, vers, mat, parent, { ep = 0.02, b = 0.003, jour = 0.0035, trous = [], seg = 3, bz = b, grain = V(0, 0, 1), recul = 0, tranche = null } = {}) {
    let P = points.map((q) => V(...q)); const n = V(0, 0, 0);
    P.forEach((a, i) => n.add(a.clone().cross(P[(i + 1) % P.length]))); n.normalize(); if (n.dot(V(...vers)) < 0) { n.negate(); P.reverse(); }
    const u = grain.clone().addScaledVector(n, -grain.dot(n)); if (u.length() < 0.1) u.set(1, 0, 0).addScaledVector(n, -n.x); u.normalize(); const v = n.clone().cross(u), o = P[0].clone();
    const plat = (q) => { const w = q.clone().sub(o); return new THREE.Vector2(w.dot(u), w.dot(v)); };
    const forme = new THREE.Shape(rentrer(P.map(plat), jour + b));
    for (const t of trous) { let h = t.map((q) => plat(V(...q))); if (aire(h) < 0) h.reverse(); forme.holes.push(new THREE.Path(rentrer(h, -(jour + b)))); }
    const g = new THREE.ExtrudeGeometry(forme, { depth: Math.max(0.0005, ep - 2 * bz), bevelEnabled: true, bevelSize: b, bevelThickness: bz, bevelSegments: seg, curveSegments: 24 });
    g.translate(0, 0, -(ep - bz) - recul);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(u, v, n).setPosition(o));
    if (!tranche) return pose(g, mat, parent);
    // La tranche est plus sombre que la face, pour des jours nets entre les tôles.
    const morceau = (k, m) => { const q = g.groups.filter((x) => x.materialIndex === k), h = new THREE.BufferGeometry(); for (const [nom, t] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = g.attributes[nom].array, l = []; for (const x of q) for (let i = x.start * t; i < (x.start + x.count) * t; i++) l.push(a[i]); h.setAttribute(nom, new THREE.Float32BufferAttribute(l, t)); } return pose(h, m, parent); };
    morceau(1, tranche); return morceau(0, mat);
  }
  return tole;
}
