# Modéliser un produit pour la scène

Pars de `scene3d/objets/gabarit.js`. Le module exporte `creer(THREE, { finition })` et renvoie `{ racine, finitions, finition(nom), poser(etat, temps, vue) }`.

## Observer avant de coder
Regarde toutes les photos et note : proportions (largeur, hauteur, profondeur), volumes principaux, ce qui bouge, matières, 5 détails qui rendent l'objet reconnaissable. Ce sont ces détails qui font croire à l'objet, plus que le nombre de pièces.

## Construire
- Sol à `y = 0`, avant vers `+z`, objet centré, taille entre 1 et 3 unités.
- Pour un objet moulé ou usiné, uniquement des formes à bords arrondis : `THREE.RoundedBoxGeometry(l, h, p, segments, rayon)`, `CylinderGeometry` avec 64 segments ou plus, `LatheGeometry` pour un flacon ou une lampe, `ExtrudeGeometry` avec biseau, `TubeGeometry` pour un câble ou une branche. Une arête vive paraît fausse, car elle n'accroche pas la lumière.
- Pour de la tôle plane (voiture, électroménager, meuble en métal), importe `creerTole` de `scene3d/objets/tole.js` : chaque plaque reçoit un biseau fin, un jour et une tranche sombre. Des bords ronds y paraissent mous.
- Du grand vers le petit : volume, puis joints et rainures (fines pièces sombres), puis vis, voyants, grilles.
- 3 à 5 matières `MeshPhysicalMaterial`. Plastique : `roughness` 0.45. Métal : `metalness` 1, `roughness` 0.25. Laque : `clearcoat` 1. Verre sombre : couleur presque noire et `roughness` 0.10 (plus lisse, des points blancs scintillent pendant le film). Verre transparent : `transmission` 1, `thickness` 0.4.
- Le blanc pur et le noir pur perdent leurs détails : reste entre `#15171a` et `#dcdee0`.
- Ce qui s'ouvre tourne autour d'un `THREE.Group` placé sur la charnière. `poser(etat)` règle l'angle. Pour une deuxième animation (une batterie qui sort, un capot), ajoute un nombre de ton choix dans les vues, par exemple `"batterie": 1`, et lis `vue.batterie` dans `poser`. `drone.js` le montre.
- Une pièce de verre transparente reçoit `userData.vitre = true` : elle ne projette pas d'ombre noire.
- Les photos ne montrent pas tout. Signale à la personne ce que tu as imaginé (intérieur, dessous, logement), et n'en fais pas un argument de vente.
- Aucun logo de marque tierce, aucun texte illisible.

## Éclairer
Le studio convient à la plupart des objets. Si une grande face sort noire ou brûlée, règle ces champs facultatifs de `site.json` :
- `forceLumiere` (0.6 à 1), `intensiteReflets` (0.8 clair, 1.7 sombre), `fondReflets` (couleur entre les panneaux) ;
- `panneaux` : liste de `{ "taille": [l, h], "position": [x, y, z], "force": 3 }`. Un métal ne montre que ce qu'il reflète : place un panneau en face de chaque grande face, avec des forces différentes ;
- `solBrillant` (0.3 à 0.4) pour un sol qui reflète l'objet, `haloSol` (`{ "bord": 0.25, "de": 1.2, "a": 11 }`) pour une flaque de lumière ;
- `rayonStudio` (9) et `reculPortrait` (1.9) pour un objet long : augmente les 2 ensemble, sinon la caméra passe derrière le mur.

## Sans photo
Si la personne demande un objet connu sans photo, cherche ses cotes officielles et regarde des photos de référence avant de modéliser. Dis d'où viennent les chiffres écrits sur la page. Si la page officielle refuse la lecture, n'écris pas de chiffre.

## Vérifier
Rends les vues avec `--vues` et compare-les aux photos. Contrôle les proportions, les pièces qui flottent, celles qui se traversent à `etat` 0, 0.5 et 1, et le contact avec le sol. Fais au moins 2 passes de correction. Si une forme organique (visage, tissu, plante) résiste, dis-le et propose la qualité Cinéma, qui part des photos.
