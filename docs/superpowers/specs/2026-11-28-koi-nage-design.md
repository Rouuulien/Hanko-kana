# Koï nage pour de vrai : dessin détaillé et nage souple

Date : 28/11/2026. Statut : validée par Julien le 28/11, sur la maquette en direct (https://claude.ai/artifact/VsR4wnPH7giDm2JrfV1jGz).

## Intention

Julien veut une Koï plus belle et plus vivante, sans changer le principe du bassin (`2026-11-24-koi-bassin-design.md`) : une carpe vue du dessus nage derrière les onglets. Il demande trois choses : une nage plus fluide, un plus beau dessin et plus de détails.

L'actuelle est une amande plate, sans tête distincte, avec trois taches rondes. Son corps rigide pivote d'un bloc pendant que la queue bat comme une charnière, sur un circuit fixe (courbe de Lissajous).

## Objectifs

- **Dessin.** Une vraie silhouette de koï vue du dessus : tête ronde, épaules pleines, pédoncule fin, queue en éventail à deux lobes.
  - Détails : yeux, barbillons, opercules, nageoire dorsale, nageoires pectorales et pelviennes translucides nervurées, fines écailles.
  - Taches kohaku (rouge sur blanc) aux bords irréguliers : tête, épaule qui enveloppe un flanc, arrière décalé.
  - Même esthétique : aplats, trait vectoriel propre, pas de dégradé.
- **Nage.** Le corps ondule de la tête à la queue (onde qui court le long d'une colonne souple) au lieu de pivoter d'un bloc.
  - Allures enchaînées au hasard : croisière, flânerie, petite accélération, glissade, pause. Le battement suit l'allure.
  - Virages : le corps se courbe et la tête reste raide.
  - Nageoires pectorales ouvertes quand elle ralentit, plaquées quand elle file, et asymétriques en virage.
  - Plus de circuit fixe : elle flâne et fait demi-tour avant les bords, sans jamais sortir de l'écran.
- **Profondeur.** Une ombre douce au fond du bassin, qui s'écarte et pâlit quand Koï remonte. En clair, c'est l'ombre qui détache la carpe blanche du papier.

## Hors sujet

- Le sceau Koï (en-tête, fin de leçon) et l'icône de l'appli ne changent pas.
- Les écrans où elle nage, le voile sous les textes et les cartes opaques restent ceux du bassin.
- Pas d'interaction : elle ne réagit pas au toucher.
- Pas de seconde carpe.

## À éviter

- Une Koï qui attire l'œil ou gêne la lecture : elle reste calme, c'est un décor.
- Une nage qui sort de l'écran ou se coince contre un bord.
- Un coût visible sur la batterie ou la fluidité de l'appli.

## Contraintes

- Contraste : toute couleur de Koï, sous le voile du contenu, laisse `--ink`, `--mut` et `--ac-ink` à 4,5:1 (`tests/unit/contraste.test.js`). Cela vaut aussi pour l'ombre et les écailles posées sur le corps ou les taches. C'est pourquoi le rouge reste un peu saumon en clair.
- Pas de dépendance ni de compilation : modules ES natifs, SVG.
- `prefers-reduced-motion` : Koï immobile, posée dans une pose naturelle.
- La nage s'arrête quand le bassin est masqué et reprend où elle en était.

## Approches envisagées

1. **Affiner les animations CSS actuelles** (images clés sur des groupes SVG). Simple, mais ne peut pas faire onduler un corps : le résultat reste un corps rigide qui pivote.
2. **Animation d'illustrateur (Rive ou Lottie).** Très belle si l'illustrateur est bon. Mais il faut un prestataire, une bibliothèque de plusieurs dizaines de Ko, et la nage reste en boucles préparées.
3. **Nage procédurale (retenue).** Le dessin de référence est posé à plat, tête en haut. À chaque image, il se déforme le long d'une colonne souple calculée par la simulation. Cette approche ne demande aucune dépendance et donne une nage qui ne se répète jamais. Elle a été validée sur la maquette ; le calcul prend moins de 1 ms par image sur ordinateur.

## Décidé sur la maquette

- Taille : environ 0,88 px par unité de dessin (corps de 132 px, 170 px queue comprise).
- Couleurs (clair, sombre) :

  | Élément | Clair | Sombre |
  | --- | --- | --- |
  | Corps | `#fffdf8` | `#8d877c` |
  | Nageoires | `#fffdf8` à 78 % | `#77726a` à 78 % |
  | Taches | `#dc8572` | `#b4503f` |
  | Traits | `#d8ccb8` | `#6e695f` |
  | Yeux | `#8a8174` | `#1d1c19` |
  | Ombre | `#28282426` | `#00000070` |
  | Écailles | `#28282414` | `#00000030` |

  Ajustables si le test de contraste l'exige.
- Flou léger sur la carpe (0,4 px), ombre floutée (5 px).

## Laissé au constructeur

- Découpage :
  - `src/ui/swim.js` : simulation pure, sans DOM, testée en unitaire ;
  - `src/ui/koi.js` : dessin de référence et chemins SVG calculés, sans DOM ;
  - `src/ui/pond.js` : montage, boucle d'animation, visibilité.
- Tests :
  - Koï ne sort jamais de l'écran (longues simulations, plusieurs tailles d'écran) ;
  - longueur du corps constante ;
  - dessin intact quand la colonne est droite ;
  - immobile en mouvement réduit ;
  - contraste des nouvelles couleurs.

## Correctif (28/11, sur iPhone)

Julien voit un trait sombre et rectiligne au bord de Koï, comme le cadre de son dessin, et la carpe paraît plus floue que prévu. La cause : sur iPhone (WebKit), un flou CSS (`filter: blur()`) posé sur un SVG redessiné à chaque image est calculé en basse résolution et coupé net au cadre du dessin. Il n'y a donc plus aucun filtre CSS sur Koï :
- la carpe est nette ;
- l'ombre est faite de disques au dégradé radial posés le long de la colonne de nage. Leurs opacités additionnées ne dépassent jamais la teinte `--pond-shadow`.

Un test interdit tout filtre CSS sur les règles du bassin.
