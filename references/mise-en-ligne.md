# Mettre en ligne avec Hostinger Connector

## 1. Préparer
```bash
node "SKILL/outils/publier.mjs" --projet mon-site --domaine mon-site.fr
```
Seul `dist/` part en ligne. L'outil s'arrête s'il reste un texte d'exemple, un `À CONFIRMER` ou une maquette interdite de publication. Corrige la cause, ne contourne pas.

Pour une vraie entreprise en France, rappelle que les mentions légales sont obligatoires et propose d'ajouter la page. Demande les informations (nom, adresse, SIRET, hébergeur), n'en invente aucune.

## 2. Vérifier la connexion
Les outils Hostinger doivent être présents. Sinon, demande à la personne de brancher Hostinger Connector :
- commande officielle pour Claude Code : `claude mcp add --scope user --transport http hostinger https://mcp.hostinger.com` ;
- la connexion se fait dans le navigateur, avec son compte Hostinger. Ne demande ni mot de passe ni clé API ;
- si les outils n'apparaissent pas, elle redémarre Claude puis revient dans cette conversation.

## 3. Choisir l'adresse
Liste les sites du compte. Demande l'adresse si elle n'est pas dans le message. **Si un site existe déjà à cette adresse, dis que son contenu sera remplacé et attends un oui.** Si le site n'existe pas encore, crée-le sur l'offre d'hébergement de la personne, puis attends qu'il soit prêt. Sans nom de domaine, propose l'adresse gratuite temporaire de Hostinger. N'achète jamais rien à sa place.

## 4. Envoyer
Déploie le contenu de `dist/` comme site statique, avec l'outil de déploiement de Hostinger. N'envoie ni `travail/`, ni `sources/`, ni `scene3d/`.

## 5. Vérifier pour de vrai
Ouvre `https://le-domaine` : la page répond, le certificat est valide, le film se charge et suit le défilement, sur ordinateur et sur mobile. Un nouveau domaine peut prendre de quelques minutes à 24 h pour répondre partout. Dis « en ligne » seulement après l'avoir vu.
