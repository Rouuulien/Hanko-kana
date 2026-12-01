# Pinceau : une reconnaissance du tracé juste et pédagogue

Date : 01/12/2026. Statut : validée par Julien le 01/12 (« Oui ça me va »), sur les mesures faites avec ses propres tracés.

## Intention

Chantier 2 de la vague « Fiabiliser » (rapport `reports/`, non publié). Julien a dessiné 66 kana au doigt dans un carnet (artifact privé, ses tracés ne vont pas dans le dépôt public) : 29 bien tracés, 4 formes manuscrites, 18 sosies, 6 erreurs de dakuten/handakuten, 6 traits à l'envers, 3 ordres faux. La reconnaissance actuelle (`src/draw/recognize.js`) se trompe sur 19 d'entre eux :

- elle **refuse des tracés justes dont l'ordre des traits est faux** (が, ガ, ふ, ネ, た, ト, ナ) : elle compare le 1er trait au 1er, le 2e au 2e… ;
- elle **accepte des sosies** : れ pour わ, ス pour ヌ, ぱ pour ば, ば pour ぱ.

Règle pédagogique de Julien : « La pédagogie avant tout. » Un trait à l'envers est accepté avec un conseil qui dit pourquoi c'est important ; Julien a étendu la règle à l'ordre des traits.

## Objectifs

- Juger la **forme** : un tracé juste est accepté quels que soient l'ordre et le sens de ses traits.
- **Conseiller** sans refuser : ordre faux ou trait à l'envers → accepté, avec un conseil qui nomme le trait et dit pourquoi c'est important.
- **Refuser les sosies** : quand un autre kana colle nettement mieux (わ/れ, ヌ/ス, シ/ツ, ン/ソ…), et quand le signe en haut à droite ne correspond pas (か/が, は/ば/ぱ). Le message explique la différence.
- Accepter deux traits **liés** en un seul (écriture manuscrite), avec une remarque sur le nombre de traits.
- Rester rapide sur iPhone : de l'ordre de la version actuelle (≈ 70 ms par tracé dans Node, 0,1 s visé au pire).

## Hors sujet

- Pas d'apprentissage automatique ni de dépendance : même principe géométrique, sans build.
- Pas de changement du format de sauvegarde ni de la notation (un tracé accepté reste juste, refusé reste faux).
- L'interface du Pinceau et des leçons ne change pas, seuls les textes de conseil changent.

## Approches envisagées

1. **Régler les seuils de la version actuelle.** Ne corrige ni l'ordre (comparaison trait n à trait n) ni les sosies proches : écartée.
2. **Reconnaissance par apprentissage (modèle entraîné).** Demande des milliers de tracés, un modèle à embarquer, et rend les conseils (quel trait, quel sens) opaques : écartée.
3. **Appariement des traits + arbitrage des sosies (retenue).** Même géométrie, trois ajouts ci-dessous. Prototype mesuré : 64/66 justes sur les tracés de Julien, et sur les 834 tracés de synthèse aucun tracé juste refusé, 12/12 sosies refusés (5 acceptés aujourd'hui), 127/127 ordres inversés acceptés avec conseil (tous refusés aujourd'hui).

## Conception

1. **Appariement des traits.** À nombre de traits égal, chaque trait du joueur est associé au trait du modèle le plus proche (meilleure permutation, sens libre ; 6 traits au plus soit 720 essais). On en tire : l'écart moyen (forme), l'écart du pire trait, les traits déplacés (ordre) et les traits inversés (sens).
2. **Traits liés.** Si le joueur a moins de traits que le modèle, on fusionne des traits consécutifs du modèle (chaque morceau dans un sens ou l'autre) ; s'il en a plus, on fusionne les siens. Le résultat est comparé comme au point 1, avec une petite pénalité par trait d'écart.
3. **Présélection.** Le nuage de points (comparaison globale actuelle) classe tous les kana de l'écriture ; l'appariement détaillé ne porte que sur les 12 plus proches, plus la cible et sa famille de signes.
4. **Décision.** Accepté si l'écart moyen < 0,16, si aucun kana de la même famille (même kana de base, autre signe) ne colle mieux, et si aucun autre kana ne colle mieux avec un pire trait nettement meilleur (écart du pire trait de la cible > 1,2 × celui du sosie). Un sosie évalué par fusion de traits ne peut pas battre une cible évaluée à nombre de traits égal.
5. **Conseils (tracé accepté).**
   - Traits liés : « Ce kana se trace normalement en N traits (tu en as fait M). »
   - Ordre : nomme le premier trait mal placé, par exemple « Ordre des traits : trace le trait 1 avant le trait 2. Le bon ordre garde les proportions justes et rend ton écriture lisible quand tu écris vite. »
   - Sens : nomme le trait et son sens, par exemple « Le trait 2 se trace en montant vers la droite. » Pour ン, ソ, シ et ツ, on dit que c'est le sens qui les distingue ; sinon : « Le bon sens donne au trait sa forme, avec un départ appuyé et une fin effilée. »
6. **Messages de refus.**
   - Signe : « Pour ば (ba), le signe en haut à droite est ゛ (deux petits traits). Ton tracé ressemble à ぱ (pa). » Pour un signe manquant : « Il manque le signe ゛ en haut à droite : sans lui, c'est か (ka). » Pour un signe en trop : « Pas de signe en haut à droite : avec, ce serait が (ga). »
   - Sosie : « Ton tracé ressemble plutôt à ソ (so). » suivi de l'astuce de confusion existante (`NOTE_S`) quand elle existe.
   - Sinon, le message actuel (nombre de traits ou « La forme ne correspond pas encore. »).

Choix de Julien sur les deux cas restants : son ン tracé comme ソ (grand trait qui descend) est refusé avec l'explication de la différence ; り d'un seul trait est refusé (lié, il ressemble à な ou う), avec le message sur les 2 traits.

## Tests

- Référence de synthèse `tests/golden/trace.json` régénérée (`npm run golden`) : changement voulu. Les garde-fous de `tests/logique/trace.spec.js` deviennent : sosies tous refusés, ordres inversés acceptés avec conseil d'ordre, traits inversés acceptés avec conseil de sens.
- Nouveaux cas de synthèse : signe en trop ou manquant (か pour が, ぱ pour ば…), traits liés (modèle aux traits fusionnés), ordre inversé sur un kana à signe.
- Les tracés de Julien restent hors du dépôt : ils servent de contrôle local avant la PR.

## Laissé au constructeur

Les seuils exacts (0,16 ; 1,2 ; 12 candidats ; pénalité de trait) peuvent bouger d'un cran si le temps de calcul ou les tests le demandent. Toute modification est revérifiée sur les 66 tracés de Julien et les 834 de synthèse.
