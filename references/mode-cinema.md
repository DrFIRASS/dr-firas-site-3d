# Qualité Cinéma, avec Higgsfield

Même site, même moteur. Seuls le film et les images changent. La scène 3D sert de plan de tournage : ses vues donnent le cadrage exact, l'IA apporte la matière et la lumière.

Les outils Higgsfield viennent du connecteur de la personne. S'ils sont absents, explique comment le connecter (site Higgsfield, page MCP, choisir Claude) ou propose la Découverte. Les noms et les prix changent : lis toujours le catalogue et le devis en direct, ne cite jamais un prix de mémoire.

## 1. Images clés
1. Rends les vues : `rendre.mjs --vues`. Lis le solde (`balance`).
2. Envoie en référence chaque `travail/vues/vue-N.png`, plus le logo ou 1 à 3 photos du produit : `media_upload`, envoi par `curl`, `media_confirm`.
3. Demande le devis de **toutes** les images clés (`estimate_image_cost`, 16:9, 2K), annonce-le et attends l'accord.
4. Génère la vue 1 seule. Montre-la. Si elle convient, elle devient la référence de style des suivantes.
5. Génère les autres. Consigne type : « Photorealistic version of the first reference. Keep exactly the same camera angle, framing, object position and proportions. Same object as the product photos. [matière, lumière, décor]. No text, no watermark. »
6. Range-les dans `travail/cles/cle-1.png`, etc. Compare-les entre elles : même objet, même nombre de pièces, même lumière. Refais une image ratée avant de passer à la vidéo, car une vidéo coûte bien plus.

## 2. Validation 2 : images et devis
Montre les images clés. Donne le devis exact de la vidéo (`estimate_video_cost`) pour tous les plans, le solde, et le prix d'une reprise. **Attends un oui clair.** S'il manque des crédits, dis combien et arrête-toi là.

## 3. Vidéos
Un clip par plan, avec un modèle qui accepte une image de départ et une image de fin (rôles `start_image` et `end_image`, à vérifier avec `models_explore`), 16:9, 1080p, durée du plan arrondie à la seconde.
- Plan N : départ clé N, fin clé N+1. Ce raccord exact rend le film continu.
- Consigne : un seul mouvement de caméra lent et constant, ce qui bouge dans l'objet, et « one continuous shot, no cut, no text, no people ».
- Génère le plan 1, regarde-le, puis lance les autres ensemble. En cas d'erreur réseau, cherche la tâche existante avant de relancer : relancer paie une seconde fois.
- Télécharge en `travail/clips/plan-1.mp4`, `plan-2.mp4`…

## 4. Monter
```bash
node "SKILL/outils/monter.mjs" --projet mon-site
```
Le montage retire l'image en double à chaque raccord et fabrique la version mobile en recadrant sur le sujet. Pour décaler ce cadrage sur un plan, ajoute `"mobileX": 0.6` (0 à gauche, 1 à droite) à ce plan dans `site.json`.

Remplace aussi les fichiers de `images/` par des images Cinéma si leur devis a été accepté, sinon garde les rendus 3D. Mets `"mode": "cinema"` dans `site.json`, puis reprends à l'étape 6 du skill. Dans le bilan, donne les crédits réellement dépensés.
