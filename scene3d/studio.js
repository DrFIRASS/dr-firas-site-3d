// Studio 3D de Dr. Firas : calcule un film image par image, en local, sans crédit.
// Chaque image finale est la moyenne de plusieurs passes légèrement décalées :
// bords lisses, ombres douces, flou de profondeur et flou de mouvement, sans matériel particulier.
import * as THREE from './vendor/three.studio.min.js';

export { THREE };
export const DEG = Math.PI / 180;
export const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const doux = (t) => { t = borne(t); return t * t * (3 - 2 * t); };

// Suite de Halton : des décalages répartis, toujours les mêmes d'un rendu à l'autre.
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

const spline = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t
  + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);

const CHAMPS = { az: 0, el: 0, dist: 6, x: 0, y: 0, z: 0, focale: 38, ouverture: 0, tour: 0, etat: 0, decalage: 0, hauteur: 0 };

// vues : les positions clés ; plans : la durée de chaque trajet entre deux vues.
export function camera(vues, plans, temps) {
  let t = temps, i = 0;
  while (i < plans.length - 1 && t > plans[i].duree) { t -= plans[i].duree; i++; }
  // arrivee (0.6 par exemple) : la caméra se pose avant la fin du plan, puis dérive lentement pendant la lecture du texte.
  const brut = borne(t / plans[i].duree), a0 = plans[i].arrivee, u = a0 ? 0.12 * brut + 0.88 * doux(brut / a0) : brut;
  // Les autres nombres d'une vue (batterie, capot...) arrivent jusqu'à poser() de l'objet.
  const libres = {}; for (const w of vues) for (const [k, x] of Object.entries(w)) if (typeof x === 'number' && !(k in CHAMPS)) libres[k] = 0;
  const v = (k) => ({ ...CHAMPS, ...libres, ...vues[borne(k, 0, vues.length - 1)] });
  const [a, b, c, d] = [v(i - 1), v(i), v(i + 1), v(i + 2)];
  const r = {};
  for (const k of Object.keys(CHAMPS)) r[k] = spline(a[k], b[k], c[k], d[k], u);
  for (const k of ['etat', ...Object.keys(libres)]) r[k] = mix(b[k], c[k], a0 ? u : doux(u));
  r.ouverture = Math.max(0, r.ouverture); r.dist = Math.max(0.3, r.dist);
  return r;
}

const PLEIN = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export class Studio {
  constructor({ largeur, hauteur, passes = 12, exposition = 1, grain = 0.006, vignette = 0.35, halo = 0.12 }) {
    this.l = largeur; this.h = hauteur; this.passes = passes;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.setSize(largeur, hauteur, true);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NoToneMapping;
    document.body.appendChild(r.domElement);
    const cible = (type, l = largeur, h = hauteur) => new THREE.WebGLRenderTarget(l, h, { type, depthBuffer: true });
    this.passe = cible(THREE.HalfFloatType);
    this.somme = [cible(THREE.FloatType), cible(THREE.FloatType)];
    this.lueur = [0, 1].map(() => cible(THREE.HalfFloatType, largeur >> 2, hauteur >> 2));
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.sceneQuad = new THREE.Scene(); this.sceneQuad.add(this.quad);
    this.camQuad = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: PLEIN, fragmentShader, depthTest: false, depthWrite: false });
    this.mMoyenne = mat({ a: { value: null }, b: { value: null }, k: { value: 1 } },
      'varying vec2 vUv; uniform sampler2D a,b; uniform float k; void main(){ vec4 n=min(texture2D(b,vUv),vec4(40.)); gl_FragColor = mix(texture2D(a,vUv), n, k); }');
    this.mSeuil = mat({ a: { value: null } },
      'varying vec2 vUv; uniform sampler2D a; void main(){ vec3 c=texture2D(a,vUv).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.9,2.4,l),1.); }');
    this.mFlou = mat({ a: { value: null }, d: { value: new THREE.Vector2() } },
      'varying vec2 vUv; uniform sampler2D a; uniform vec2 d; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-12;i<=12;i++){ float g=exp(-float(i*i)/50.); s+=texture2D(a,vUv+d*float(i)).rgb*g; w+=g; } gl_FragColor=vec4(s/w,1.); }');
    this.mFinal = mat({ a: { value: null }, lueur: { value: null }, expo: { value: exposition }, grain: { value: grain }, vig: { value: vignette }, halo: { value: halo }, n: { value: 0 } }, `
      varying vec2 vUv; uniform sampler2D a, lueur; uniform float expo, grain, vig, halo, n;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec3 c = texture2D(a,vUv).rgb + texture2D(lueur,vUv).rgb*halo;
        vec2 q = vUv-.5; c *= 1. - vig*smoothstep(.25,.95,length(q*vec2(1.15,1.)));
        c = aces(c*expo);
        c = mix(c*12.92, 1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055, step(.0031308,c));
        c += (h(gl_FragCoord.xy+n*17.)-.5)*grain;
        gl_FragColor = vec4(c,1.);
      }`);
  }

  plein(materiau, cible) {
    this.quad.material = materiau;
    this.renderer.setRenderTarget(cible);
    this.renderer.render(this.sceneQuad, this.camQuad);
  }

  // decor : { scene, lumieres: [{ lumiere, rayon }], poser(pose, temps) }
  image(decor, pose, { numero = 0, bouge = null, duree = 1 / 48 } = {}) {
    const { l, h, passes } = this, cam = new THREE.PerspectiveCamera(pose.focale ? 2 * Math.atan(12 / pose.focale) / DEG : 35, l / h, 0.05, 400);
    const bases = decor.lumieres.map((o) => o.lumiere.position.clone());
    let [avant, apres] = this.somme;
    for (let i = 0; i < passes; i++) {
      const p = bouge ? bouge((i + 0.5) / passes * duree) : pose;
      decor.poser(p, numero, (i + 0.5) / passes * duree);
      const cible = new THREE.Vector3(p.x, p.y, p.z), az = p.az * DEG, el = p.el * DEG;
      const portrait = l < h ? decor.reculPortrait ?? 1.7 : 1, dist = p.dist * portrait;
      const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      cam.fov = 2 * Math.atan(12 / p.focale) / DEG;
      cam.position.copy(cible).addScaledVector(dir, dist);
      cam.lookAt(cible); cam.updateMatrixWorld();
      // Flou de profondeur : la caméra bouge un peu autour du point net.
      const rr = Math.sqrt(halton(i + 1, 2)) * p.ouverture, aa = halton(i + 1, 3) * Math.PI * 2;
      const droite = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), haut = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      cam.position.addScaledVector(droite, Math.cos(aa) * rr).addScaledVector(haut, Math.sin(aa) * rr);
      cam.lookAt(cible);
      const dx = halton(i + 1, 5) - 0.5, dy = halton(i + 1, 7) - 0.5;
      // Décalage du cadre : place l'objet à droite (texte à gauche) ou plus haut sur mobile.
      const ox = l < h ? 0 : -p.decalage * l, oy = l < h ? (decor.montePortrait ?? 0.12) * h : p.hauteur * h;
      cam.setViewOffset(l, h, ox + dx, oy + dy, l, h);
      cam.updateProjectionMatrix();
      decor.lumieres.forEach((o, k) => {
        const s = o.rayon ?? 0, r2 = Math.sqrt(halton(i + 1 + k, 2)) * s, a2 = halton(i + 1 + k, 3) * Math.PI * 2;
        o.lumiere.position.copy(bases[k]).add(new THREE.Vector3(Math.cos(a2) * r2, 0, Math.sin(a2) * r2));
      });
      this.renderer.setRenderTarget(this.passe);
      this.renderer.render(decor.scene, cam);
      this.mMoyenne.uniforms.a.value = avant.texture; this.mMoyenne.uniforms.b.value = this.passe.texture;
      this.mMoyenne.uniforms.k.value = 1 / (i + 1);
      this.plein(this.mMoyenne, apres);
      [avant, apres] = [apres, avant];
    }
    decor.lumieres.forEach((o, k) => o.lumiere.position.copy(bases[k]));
    this.mSeuil.uniforms.a.value = avant.texture; this.plein(this.mSeuil, this.lueur[0]);
    for (let k = 0; k < 2; k++) {
      this.mFlou.uniforms.a.value = this.lueur[0].texture; this.mFlou.uniforms.d.value.set((1 + k) * 4 / l, 0); this.plein(this.mFlou, this.lueur[1]);
      this.mFlou.uniforms.a.value = this.lueur[1].texture; this.mFlou.uniforms.d.value.set(0, (1 + k) * 4 / h); this.plein(this.mFlou, this.lueur[0]);
    }
    this.mFinal.uniforms.a.value = avant.texture; this.mFinal.uniforms.lueur.value = this.lueur[0].texture; this.mFinal.uniforms.n.value = numero;
    this.plein(this.mFinal, null);
  }
}

// Éclairage de studio : de grands panneaux lumineux, vus seulement dans les reflets.
export function reflets(renderer, panneaux, fond = '#050607') {
  const s = new THREE.Scene(); s.background = new THREE.Color(fond);
  for (const { taille, position, couleur = '#ffffff', force = 6 } of panneaux) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...taille), new THREE.MeshBasicMaterial({ color: new THREE.Color(couleur).multiplyScalar(force), side: THREE.DoubleSide }));
    m.position.set(...position); m.lookAt(0, 0, 0); s.add(m);
  }
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.015).texture; g.dispose();
  return t;
}
