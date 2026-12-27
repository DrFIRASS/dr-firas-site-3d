# Dépannage

| Ce qui se passe | Quoi faire |
|---|---|
| `node: command not found` | Installer Node 20 ou plus depuis nodejs.org, puis rouvrir Claude. |
| Aucun navigateur trouvé | Installer Google Chrome, ou donner son chemin dans la variable `CHROME_PATH`. |
| `npm install` échoue | Vérifier la connexion, puis relancer `verifier.mjs`. Sur un ordinateur d'entreprise, un proxy peut bloquer. |
| Rendu très lent | Pas de carte graphique utilisable. Ajouter `--rapide` pour les essais. |
| « Logo sans surface pleine » | Le SVG contient du texte ou des traits. Le faire exporter avec « convertir en tracés » ou « vectoriser le texte ». |
| Le logo est un rectangle plein | Le SVG contient un fond. Retirer ce rectangle dans une copie, dans `sources/logo.svg`. |
| Le film ne bouge pas en ouvrant `index.html` par double-clic | Le navigateur bloque les fichiers locaux. Utiliser `serveur.mjs`. |
| Le film saccade | Vérifier que le film vient de `rendre.mjs` ou `monter.mjs` : une vidéo ordinaire a trop peu d'images clés. |
| Le port est occupé | `serveur.mjs` prend le port libre suivant : lire l'adresse affichée. |
| L'ancienne version s'affiche en ligne | Vider le cache du site dans Hostinger, puis recharger la page avec Maj. |
