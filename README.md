# dr-firas-site-3d

Un skill pour Claude Code, par **Docteur Firas**. Il crée un site web 3D dont le film avance avec le défilement, puis il le met en ligne.

![Site Novrel](exemples/apercu-novrel.jpg)
![Page produit Velnor One](exemples/apercu-velnor.jpg)

Ces 2 images viennent de sites créés avec ce skill, en qualité Découverte, pour 0 crédit. Novrel et Velnor sont des marques fictives.

## Ce qu'il fait

| Parcours | Résultat |
|---|---|
| **Marque** | Le logo devient un objet 3D en verre fumé. Chaque service a son plan de caméra. |
| **Produit** | Le produit s'ouvre ou se déplie, puis montre ses détails, ses finitions et sa fiche technique. |

| Qualité | Comment | Coût |
|---|---|---|
| **Découverte** | 3D calculée sur votre ordinateur | 0 crédit |
| **Cinéma** | Images et vidéos IA avec [Higgsfield](https://higgsfield.ai?fpr=firas-6dff1f) | Crédits Higgsfield, devis avant chaque dépense |

Rien n'est payé ni publié sans votre accord.

## Ce qu'il faut

- Claude Code, avec un abonnement Claude payant
- [Node.js](https://nodejs.org) 20 ou plus, et Google Chrome
- Pour la mise en ligne : un hébergement [Hostinger avec Hostinger Connector](https://www.hostinger.fr/goconnector)

## Installer

Le plus simple, dans Claude Code :

```text
Installe ce skill pour que je puisse l'utiliser dans tous mes projets : https://github.com/DrFIRASS/dr-firas-site-3d
Montre-moi d'abord ce qu'il contient, copie-le dans mon dossier de skills Claude, puis lance outils/verifier.mjs.
```

Ou dans le terminal, sur Mac et Linux :

```bash
git clone https://github.com/DrFIRASS/dr-firas-site-3d.git ~/.claude/skills/dr-firas-site-3d && node ~/.claude/skills/dr-firas-site-3d/outils/verifier.mjs
```

Sur Windows, dans PowerShell :

```powershell
git clone https://github.com/DrFIRASS/dr-firas-site-3d.git "$HOME\.claude\skills\dr-firas-site-3d"; node "$HOME\.claude\skills\dr-firas-site-3d\outils\verifier.mjs"
```

Ouvrez ensuite une nouvelle conversation.

## Utiliser

```text
Utilise le skill dr-firas-site-3d pour créer le site de mon entreprise. Le logo SVG est joint.
```

Il pose au plus 3 formulaires, montre un plan avec 2 directions, puis les images clés. Vous validez, il construit, il contrôle, il ouvre le site.

## Bon à savoir

- Le logo doit être un SVG en tracés remplis, sans texte ni fond.
- La première utilisation installe `playwright-core` et `ffmpeg-static` dans le dossier du skill.
- Testé sur Mac. Les commandes Windows et Linux sont prévues, mais pas encore testées.
- La qualité Cinéma dépend des modèles disponibles dans votre compte Higgsfield.

## Transparence et licence

Les liens Higgsfield et Hostinger sont des liens d'affiliation : si vous vous abonnez par ces liens, Docteur Firas peut recevoir une commission.

Code sous licence [MIT](LICENSE). three.js : MIT. Polices Bricolage Grotesque et Instrument Sans : SIL Open Font License, textes dans `gabarits/commun/polices/`.
