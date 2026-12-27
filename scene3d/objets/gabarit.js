// Point de départ pour modéliser un autre produit. Copier en scene3d/objets/produit.js.
// Règles : posé sur le sol (y = 0), l'avant vers +z, taille totale entre 1 et 3 unités.
// etat va de 0 (fermé, replié, éteint) à 1 (ouvert, déployé, allumé) : c'est l'animation du plan « ouverture ».
const FINITIONS = { noir: { coque: '#24262a', metal: '#9a9fa6' }, blanc: { coque: '#d9dbdd', metal: '#c2c6cb' }, vert: { coque: '#2f4a3e', metal: '#b0a78f' } };

export async function creer(THREE, { finition = 'noir' } = {}) {
  const racine = new THREE.Group();
  const coque = new THREE.MeshPhysicalMaterial({ roughness: 0.45, metalness: 0.2, clearcoat: 0.3 });
  const metal = new THREE.MeshPhysicalMaterial({ roughness: 0.22, metalness: 1 });
  const ajoute = (geo, mat, x, y, z, parent = racine) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  // Des bords toujours arrondis (RoundedBoxGeometry) : ce sont eux qui accrochent la lumière.
  ajoute(new THREE.RoundedBoxGeometry(1.1, 1.3, 1.1, 8, 0.16), coque, 0, 0.65, 0);
  const couvercle = new THREE.Group(); couvercle.position.set(0, 1.33, -0.5); racine.add(couvercle);
  ajoute(new THREE.RoundedBoxGeometry(1.1, 0.1, 1.1, 8, 0.045), metal, 0, 0.03, 0.5, couvercle);
  const regler = (n) => { const f = FINITIONS[n] ?? FINITIONS.noir; coque.color.set(f.coque); metal.color.set(f.metal); };
  regler(finition);
  return { racine, finitions: Object.keys(FINITIONS), finition: regler, poser(etat) { couvercle.rotation.x = -etat * 1.1; } };
}
