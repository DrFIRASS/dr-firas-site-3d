// Le film suit le défilement. Aucune dépendance.
// Chaque <article class="plan" data-plan="id"> correspond à un plan de film/film.json.
const section = document.querySelector('[data-film]');
if (section) demarrer(section).catch((e) => { console.warn('Film indisponible, les images fixes prennent le relais.', e); section.classList.add('sans-film'); });

async function demarrer(section) {
  const film = await (await fetch(section.dataset.film)).json();
  const video = section.querySelector('video'), affiche = section.querySelector('.film-affiche');
  const bande = document.querySelector('.bande'), tete = bande?.querySelector('.bande-tete'), liens = [...(bande?.querySelectorAll('a') ?? [])];
  const plans = [...section.querySelectorAll('.plan')].map((el) => ({ el, ...film.plans.find((p) => p.id === el.dataset.plan) }));
  if (plans.some((p) => p.debut === undefined)) throw new Error('un article .plan ne correspond à aucun plan de film.json');
  liens.forEach((a) => { const p = plans.find((x) => '#' + x.el.id === a.hash); if (p) a.style.flexGrow = p.fin - p.debut; });

  const vertical = matchMedia('(max-aspect-ratio: 4/5)');
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData === true;
  const format = () => (vertical.matches ? 'mobile' : 'bureau');
  let actif = -1, cible = 0, courant = 0, intro = 0, pret = false, debutIntro = 0, boucle = 0;

  function lire() {
    const r = section.getBoundingClientRect(), vh = innerHeight, course = Math.max(1, r.height - vh);
    const f = Math.min(1, Math.max(0, -r.top / course)), y = f * r.height;
    let i = plans.findIndex((p) => y < p.el.offsetTop + p.el.offsetHeight); if (i < 0) i = plans.length - 1;
    const p = plans[i], u = Math.min(1, Math.max(0, (y - p.el.offsetTop) / p.el.offsetHeight));
    cible = p.debut + u * (p.fin - p.debut);
    if (i !== actif) {
      actif = i; plans.forEach((q, k) => q.el.classList.toggle('actif', k === i));
      liens.forEach((a) => (a.hash === '#' + p.el.id ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
      if (calme) affiche.src = `film/${p.id}-${format()}.jpg`;
    }
    if (tete) tete.style.left = `${(cible / film.duree) * 100}%`;
    section.style.setProperty('--sortie', `${Math.min(0, r.bottom - vh)}px`);
    document.documentElement.classList.toggle('film-visible', r.bottom > vh * 0.6);
  }

  function image(t) {
    boucle = 0;
    // Au chargement, le premier plan se joue seul quelques secondes, une seule fois.
    if (pret && debutIntro === 0) debutIntro = t;
    if (pret) { const k = Math.min(1, (t - debutIntro) / 3200); intro = plans[0].debut + (plans[0].fin - plans[0].debut) * 0.5 * (1 - (1 - k) ** 3); }
    const but = Math.max(cible, intro), ecart = but - courant;
    courant = Math.abs(ecart) < 0.004 ? but : courant + ecart * 0.16;
    if (pret && !video.seeking && Math.abs(video.currentTime - courant) > 0.02) video.currentTime = Math.min(courant, film.duree - 0.04);
    if (courant !== but || intro < plans[0].fin * 0.499 || Math.abs(video.currentTime - courant) > 0.03) relancer();
  }
  const relancer = () => { if (!boucle && !calme) boucle = requestAnimationFrame(image); };

  let adresse = '';
  async function charger() {
    pret = false; section.classList.remove('film-pret');
    affiche.src = `film/debut-${format()}.jpg`;
    // Le fichier complet en mémoire : chaque saut est immédiat, même si l'hébergeur gère mal les requêtes partielles.
    const rep = await fetch(film[format()]); if (!rep.ok) throw new Error(`film ${rep.status}`);
    const url = URL.createObjectURL(await rep.blob());
    video.src = url; if (adresse) URL.revokeObjectURL(adresse); adresse = url;
    await new Promise((ok, ko) => { video.onloadeddata = ok; video.onerror = () => ko(new Error('film illisible')); video.load(); });
    pret = true; section.classList.add('film-pret'); relancer();
  }

  // Un lien vers un plan amène au tiers du plan, là où l'image et le texte sont en place.
  document.addEventListener('click', (e) => {
    const h = e.target.closest?.('a[href^="#"]')?.hash, i = plans.findIndex((p) => '#' + p.el.id === h); if (i < 0) return;
    e.preventDefault(); const p = plans[i].el, H = section.offsetHeight;
    scrollTo({ top: i ? section.offsetTop + (p.offsetTop + p.offsetHeight * 0.35) / H * (H - innerHeight) : 0 }); history.replaceState(null, '', h);
  });
  addEventListener('scroll', () => { lire(); relancer(); }, { passive: true });
  addEventListener('resize', () => { lire(); relancer(); });
  lire(); section.classList.add('film-actif');
  if (calme) { section.classList.add('film-calme'); vertical.addEventListener('change', () => { actif = -1; lire(); }); return; }
  vertical.addEventListener('change', () => charger().catch(() => section.classList.add('sans-film')));
  // iPhone : le décodeur ne s'éveille qu'après une lecture déclenchée par un geste.
  addEventListener('touchstart', () => { video.play().then(() => video.pause()).catch(() => {}); }, { once: true, passive: true });
  await charger();
}

// Finitions et angles : un bouton change l'image affichée.
for (const groupe of document.querySelectorAll('[data-choix]')) {
  const vue = groupe.querySelector('[data-vue]'), boutons = [...groupe.querySelectorAll('button[data-image]')];
  boutons.forEach((b) => b.addEventListener('click', () => {
    boutons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    vue.src = b.dataset.image; vue.alt = b.dataset.alt ?? b.textContent.trim();
  }));
}
