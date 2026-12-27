// Décor MARQUE : le logo, extrudé en verre fumé, flotte au-dessus d'une mer sombre à l'heure dorée.
import { THREE, reflets, DEG } from './studio.js';

const AMBIANCES = {
  or: { horizon: '#ff9d5c', haut: '#0b1424', milieu: '#5e3029', eau: '#06080b', accent: '#ffb072', force: 0.85 },
  bleu: { horizon: '#8fc7ff', haut: '#05070d', milieu: '#17334f', eau: '#05080c', accent: '#8fc7ff', force: 0.9 },
  rouge: { horizon: '#ff7a5c', haut: '#0b080b', milieu: '#571a1c', eau: '#080607', accent: '#ff7a5c', force: 0.95 },
  neutre: { horizon: '#dfe5ec', haut: '#07080a', milieu: '#2b3037', eau: '#060708', accent: '#e8edf2', force: 0.75 },
};

export async function decorMarque(studio, site) {
  const A = { ...(AMBIANCES[site.ambiance] ?? AMBIANCES.neutre), ...(site.couleursDecor ?? {}) };
  const scene = new THREE.Scene();
  const c = (h) => new THREE.Color(h);

  const ciel = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { h: { value: c(A.horizon) }, m: { value: c(A.milieu) }, t: { value: c(A.haut) }, f: { value: A.force } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 h,m,t; uniform float f;
      float n(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
      float b(vec2 p){ vec2 i=floor(p),u=fract(p); u=u*u*(3.-2.*u); return mix(mix(n(i),n(i+vec2(1,0)),u.x),mix(n(i+vec2(0,1)),n(i+vec2(1,1)),u.x),u.y); }
      float q(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*b(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); float az=atan(v.x,-v.z);
        vec3 k=mix(m,t,smoothstep(.02,.42,y)); k+=h*exp(-y*15.)*1.05*f*exp(-az*az*.8);
        vec2 p=v.xz/(y+.09)*.55; float nu=smoothstep(.42,.86,q(p*vec2(.55,1.5)+3.));
        k=mix(k, h*(.10+.85*exp(-y*7.))*f*exp(-az*az*.28)+t*.5, nu*.62*smoothstep(.015,.10,y)); 
        k+=h*2.2*f*exp(-(az*az*26.+(y-.012)*(y-.012)*2600.));
        float so=length(vec2(az,v.y-.019)); k+=mix(h,vec3(1.,.86,.66),.35)*4.2*smoothstep(.0335,.0305,so)*smoothstep(-.012,.012,v.y); k+=h*1.1*f*exp(-so*so*95.);
        gl_FragColor=vec4(k,1.); }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(180, 64, 32), ciel));

  // Reflets : le ciel lui-même, plus deux grandes lumières de studio pour dessiner les arêtes.
  const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24), ciel));
  const pan = (l, h, p, col, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: c(col).multiplyScalar(f), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); env.add(m); };
  pan(3, 16, [-13, 5, 7], '#fff1e4', 3.4); pan(1.4, 18, [13, 4, 5], A.horizon, 9); pan(14, 2, [0, 15, -2], '#ffffff', 5); pan(8, 1.2, [0, -7, 10], A.horizon, 2.5);
  const doux = (l, h, p, col, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: c(col).multiplyScalar(f) } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; void main(){ vec2 e=sin(u*3.14159); gl_FragColor=vec4(c*e.x*e.x*sqrt(e.y),1.); }' })); m.position.set(...p); m.lookAt(0, 0, 0); m.rotateZ(0.32); env.add(m); };
  const R = site.refletFaces ?? 1.3; doux(5, 44, [7.5, 2, 13], '#ffd9b8', R); doux(3, 44, [-8, 2, 13], '#c4d4f2', R * 0.7);
  const pm = new THREE.PMREMGenerator(studio.renderer); scene.environment = pm.fromScene(env, 0.01).texture;

  const vagues = new THREE.ShaderMaterial({
    uniforms: { miroir: { value: null }, ecran: { value: new THREE.Vector2(1, 1) }, temps: { value: 0 }, h: { value: c(A.horizon) }, m: { value: c(A.milieu) }, e: { value: c(A.eau) }, f: { value: A.force } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float temps,f; uniform vec3 h,m,e; uniform sampler2D miroir; uniform vec2 ecran;
      vec3 onde(vec2 p){ vec2 g=vec2(0.); float a=.062,k=.5; for(int i=0;i<9;i++){ float fi=float(i); vec2 di=vec2(cos(fi*2.4+.6),sin(fi*2.4+.6)); float ph=dot(di,p)*k+temps*sqrt(k)*1.1+fi*1.7; g+=di*cos(ph)*a; k*=1.62; a*=.85; } return normalize(vec3(-g.x,1.,-g.y)); }
      void main(){ vec3 v=normalize(cameraPosition-w); float dist=length(cameraPosition-w); vec3 n=onde(w.xz); n=normalize(mix(n,vec3(0.,1.,0.),smoothstep(6.,70.,dist)*.93));
        vec3 r=reflect(-v,n); r.y=abs(r.y); float az=atan(r.x,-r.z);
        vec3 s=m*exp(-r.y*3.2)*.7+h*exp(-r.y*12.)*.95*f*exp(-az*az*.8); s+=m*.30+h*.03; s+=h*3.4*f*exp(-(az*az*30.+(r.y-.03)*(r.y-.03)*380.));
        float fr=.035+.965*pow(1.-max(dot(n,v),0.),5.); vec3 k=e*.55+s*fr*1.1;
        vec2 uv=gl_FragCoord.xy/ecran; vec2 dec=vec2(n.x*.07,-n.z*.20)*min(1.,5./dist); vec4 mi=vec4(0.); float po=0.;
        for(int i=-14;i<=14;i++){ float t=float(i)/14.,g=1.-t*t*.9; mi+=texture2D(miroir,uv+dec*(1.+t*.5)+vec2(0.,t*.014))*g; po+=g; } mi/=po;
        k=mix(k,k*.30,mi.a*.85)+mi.rgb*(.22+.9*fr);
        k=mix(k,m*.75+h*.55*f*exp(-pow(atan(-v.x,v.z),2.)*.55),smoothstep(60.,175.,dist)*.85);
        gl_FragColor=vec4(k,1.); }`,
  });
  const mer = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), vagues); mer.rotation.x = -90 * DEG; mer.position.y = site.niveauMer ?? -1.36; scene.add(mer);

  // Le logo : ses vrais tracés, jamais une forme redessinée de mémoire.
  const svg = new THREE.SVGLoader().parse(await (await fetch(site.logo)).text());
  const formes = svg.paths.flatMap((p) => THREE.SVGLoader.createShapes(p));
  if (!formes.length) throw new Error('Logo sans surface pleine : convertir les traits et les textes en tracés remplis.');
  const boite = new THREE.Box2(); formes.forEach((f) => f.getPoints(24).forEach((p) => boite.expandByPoint(p)));
  const t = boite.getSize(new THREE.Vector2()), m = boite.getCenter(new THREE.Vector2()), ech = 2.3 / Math.max(t.y, t.x * 0.8);
  const ep = (site.epaisseurLogo ?? 0.5) / ech, bi = 0.035 / ech;
  const verre = new THREE.MeshPhysicalMaterial({
    color: c('#74787f'), roughness: 0.06, metalness: 0, transmission: 1, ior: 1.46, thickness: 0.7, dispersion: 2.2,
    attenuationColor: c(site.teinteVerre ?? '#35302f'), attenuationDistance: 0.5, specularIntensity: 1, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.02, side: THREE.FrontSide,
  });
  const arete = new THREE.MeshPhysicalMaterial({ color: c('#cfd3d8').lerp(c(A.accent), 0.25), roughness: 0.22, metalness: 1, envMapIntensity: 3.6 });
  const logo = new THREE.Group();
  for (const f of formes) {
    const g = new THREE.ExtrudeGeometry(f, { depth: ep, bevelEnabled: true, bevelThickness: bi, bevelSize: bi, bevelOffset: -bi, bevelSegments: 5, curveSegments: 28 });
    g.translate(-m.x, -m.y, -ep / 2);
    logo.add(new THREE.Mesh(g, verre));
    // Un filet de métal suit chaque arête avant et arrière : la silhouette reste lisible dans la pénombre.
    for (const z of [-ep / 2 - bi, ep / 2 + bi]) for (const trace of [f, ...f.holes]) {
      const pts = trace.getSpacedPoints(260).map((p) => new THREE.Vector3(p.x - m.x, p.y - m.y, z));
      const courbe = new THREE.CatmullRomCurve3(pts.slice(0, -1), true, 'catmullrom', 0.1);
      logo.add(new THREE.Mesh(new THREE.TubeGeometry(courbe, 900, 0.017 / ech, 8, true), arete));
    }
  }
  logo.scale.set(ech, -ech, ech);
  // Le même logo, retourné sous la surface : vu par la même caméra, c'est exactement son reflet.
  const NIVEAU = mer.position.y, sceneMiroir = new THREE.Scene(); sceneMiroir.environment = scene.environment;
  const verreMiroir = new THREE.MeshStandardMaterial({ color: c('#0d0b0b'), roughness: 0.12, metalness: 0.6, transparent: true, opacity: 0.85, envMapIntensity: 0.9 });
  const double = logo.clone(); double.traverse((o) => { if (o.isMesh && o.material === verre) o.material = verreMiroir; });
  const pivotMiroir = new THREE.Group(), bascule = new THREE.Group(); pivotMiroir.add(double); bascule.add(pivotMiroir); bascule.scale.y = -1; bascule.position.y = 2 * NIVEAU; sceneMiroir.add(bascule);
  const T = new THREE.WebGLRenderTarget(studio.l, studio.h, { type: THREE.HalfFloatType, depthBuffer: true }); vagues.uniforms.miroir.value = T.texture; vagues.uniforms.ecran.value.set(studio.l, studio.h);
  const imageMiroir = (renderer, cam) => { const avant = renderer.getRenderTarget(), a = renderer.getClearAlpha(); renderer.setRenderTarget(T); renderer.setClearAlpha(0); renderer.clear(); renderer.render(sceneMiroir, cam); renderer.setClearAlpha(a); renderer.setRenderTarget(avant); };
  scene.onBeforeRender = (renderer, _s, cam) => imageMiroir(renderer, cam);
  const pivot = new THREE.Group(); pivot.add(logo); scene.add(pivot);

  const contre = new THREE.DirectionalLight(A.horizon, 1.2); contre.position.set(1.5, 1.5, -9); scene.add(contre);

  return {
    scene, lumieres: [], reculPortrait: 1.75, montePortrait: 0.13,
    poser(p, numero, dt) {
      const s = numero / 24 + dt;
      vagues.uniforms.temps.value = s; pivot.rotation.y = p.tour * DEG; pivot.position.y = 0.12 + Math.sin(s * 0.8) * 0.035;
      pivotMiroir.rotation.copy(pivot.rotation); pivotMiroir.position.copy(pivot.position);
    },
  };
}
