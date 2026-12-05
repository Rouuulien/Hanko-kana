# Carte d'un kana (depuis le Tableau)

Maquette manipulable validée par Julien le 2026-12-05 (animation « parfaite », deux pages) : https://claude.ai/artifact/GYzY174ETwXYqpiq5QF2qk. Une première maquette plein écran a été écartée.

## Pourquoi

Le Tableau montre où on en est, mais tout ce qu'on sait d'un kana est éparpillé : astuces et ordre des traits dans les fiches de leçon (qu'on ne revoit plus une fois la leçon faite), aides des sosies dans les Duels. La carte réunit au même endroit ce qui aide à reconnaître et à écrire un kana, et ajoute ce qui manque pour le retenir : une phrase mnémotechnique, celle de l'appli ou la sienne.

## Objectifs, non-objectifs

- Un appui long sur une case du Tableau ouvre la carte de ce kana ; un toucher simple garde son rôle (son et lecture 2 s).
- Deux pages : « Le kana » (lecture, son, ordre des traits, tracé, astuces) et « Mémo » (phrase de l'appli, sa propre phrase, sosies).
- Une phrase suggérée originale pour chacun des 92 kana de base ; une phrase personnelle possible sur les 224 kana, sauvegardée et synchronisée.
- Non-objectifs : les mots (retirés par Julien, pas pertinents ici), la date de la prochaine révision, ouvrir la carte depuis Mots ou depuis un quiz, lancer un Duel depuis la carte.
- Anti-objectifs : une carte qui modifie la progression (rien n'est noté, ni XP ni révision : seule la phrase personnelle s'enregistre) ; une animation qui saccade sur iPhone ; perdre une phrase personnelle à la synchronisation.

## Approches considérées

- **Présentation.** A. Écran plein (première maquette) : écartée par Julien. **B. Carte qui sort de la case, se retourne et se feuillette, le Tableau assombri derrière (choisie).**
- **Contenu.** Cinq pages (le kana, mémo, tracé, sosies, toi et ce kana) dans la maquette ; **Julien a choisi deux pages** pour mieux utiliser la place et retiré les mots.
- **Couche technique.** (a) La carte dans le rendu de l'écran (`render()`) : simple, mais chaque réaffichage (une synchronisation qui arrive, par exemple) la recréerait et casserait l'animation. **(b) Une couche à part, hors de `#app`, gérée par son propre module (choisie).**
- **Tracé.** **Dessin libre sur le modèle en filigrane, comme dans la maquette validée (choisi)** : on compare soi-même son tracé au modèle. Le même exercice que la fiche de leçon, avec vérification, a été envisagé : il ne marche aujourd'hui que dans une leçon (aides, vérification et zone de dessin liées à la session de leçon et à `#app`), le sortir de là serait la plus grosse part du travail, et la vérification existe déjà dans Pinceau.

## Conception

### Le geste

- Appui sur une case : elle s'enfonce doucement (échelle 0,95 en 450 ms, `cubic-bezier(.3,.1,.3,1)`). À 120 ms, la carte est préparée, invisible ; à 450 ms elle sort.
- Doigt qui bouge de plus de 10 px, ou relâché avant 450 ms : rien ne s'ouvre et la carte préparée est jetée. Relâché avant 450 ms sans bouger : toucher simple (son et lecture 2 s, comme aujourd'hui). Après la sortie de la carte, le relâchement ne joue pas le son.
- Clic droit et touche de menu contextuel (Maj+F10) ouvrent aussi la carte (événement `contextmenu`) ; sur ordinateur, un clic maintenu fait comme l'appui long. Pas de menu du navigateur ni de loupe sur les cases (`-webkit-touch-callout: none`, pas de sélection, pas de surbrillance au toucher).
- Phrase du haut du Tableau, complétée : « Plus la case est verte, mieux tu maîtrises le kana. Le romaji s’efface quand tu le connais bien : touche-le pour l’entendre et revoir sa lecture. Appuie longuement sur un kana pour ouvrir sa carte. »

### Le mouvement (valeurs de la maquette validée)

- **Départ** : la carte est posée exactement sur la case, à la même taille. Son recto est une copie du contenu de la case (kana, romaji visible ou caché, même fond de niveau), agrandie dans la carte de façon qu'au départ elle coïncide au pixel près avec la case. La case elle-même devient invisible tant que la carte est sortie (elle « a quitté » sa place).
- **Vol** : translation et échelle **égale** (jamais d'étirement : la carte est haute, la case presque carrée). Le recto est découpé à la forme de la case (`clip-path: inset(… round …)`, coins de la case) et s'ouvre à la forme de la carte en 320 ms (`cubic-bezier(.3,.7,.3,1)`). Durée du vol 620 ms, courbe de ressort amorti (amortissement 0,86), échantillonnée en `linear()` ; repli `cubic-bezier(.2,.9,.3,1)` si `linear()` n'est pas pris en charge.
- **Retournement** : pendant le vol, `rotateY` de 0 à 180°, 720 ms, départ décalé de 80 ms, ressort amorti 0,78 (léger dépassement), la carte se soulève à mi-course (`translateZ(60px)`), perspective 1400 px. On voit le kana grandir, puis la carte se retourner et se poser.
- **Voile** : le Tableau s'assombrit en 350 ms.
- **Fermeture** : croix (44 px), toucher à côté de la carte, Échap, ou barre du haut glissée vers le bas de plus de 90 px (la carte suit le doigt ; en dessous de 90 px elle remonte en 260 ms). Retour en un seul mouvement de 500 ms (`cubic-bezier(.45,0,.2,1)`) : retournement de 180 à 0° en 400 ms, le recto reprend la forme de la case pendant la seconde moitié, la carte se pose sur la case, la case réapparaît au même instant.
- **Fluidité** : tout le contenu est construit pendant l'appui, jamais au moment du départ ; seules `transform`, `opacity` et le découpage du recto s'animent ; `will-change: transform` sur la carte. Mesure de la maquette, processeur ralenti six fois : aucune image perdue au départ (contre 8 à 9 avant).
- **Réduire les animations** : pas de vol ni de retournement, un fondu de 200 ms à l'ouverture et de 160 ms à la fermeture.

### La carte

- Taille `min(360px, 90vw)` × `min(560px, 86vh)`, coins 22 px, ombre, centrée.
- Barre du haut : titre de la leçon du kana et niveau, en petites capitales (« Ligne S · niveau 2 sur 6 », « Ligne T · pas encore appris ») ; croix à droite. Un kana pas encore appris s'ouvre aussi.
- Bas de carte : « Le kana » et « Mémo », touchables (44 px), la page courante sur fond sable. On passe de l'une à l'autre en glissant (défilement horizontal aimanté) ou en touchant. La carte s'ouvre toujours sur « Le kana ».

### Page 1 : « Le kana »

- En haut : le kana (Klee One, 80 px ; 64 px si l'écran fait moins de 600 px de haut), sa lecture, « se dit « ké » » quand la prononciation à la française diffère (`fr(r) !== r`), bouton Écouter (si un son est disponible).
- Au centre : l'ordre des traits (modèle KanjiVG animé et numéroté). Il commence à se tracer une fois la carte retournée et occupe la place libre (de 150 à 250 px de côté). Dessous : « 3 traits », Revoir, Tracer.
- **Tracer** : le modèle laisse la place à une zone de dessin de même taille, le modèle en filigrane dessous ; « Effacer » vide la zone, « Modèle » revient au modèle animé. Dessin libre, sans vérification, aucun effet sur la progression.
- Dessous : les astuces de la fiche de leçon, sauf la prononciation (déjà en haut) et celles qui citent un sosie (elles vont dans Mémo) : composition d'une combinaison, h soufflé (`NOTE_H`), voyelle longue (`NOTE_L`), prononciation (`NOTE_P`), forme (`NOTE_S`), « En hiragana : … » pour un katakana.
- **Combinaisons** (きゃ, ファ…, 81 cases) : pas de modèle de traits (KanjiVG n'a pas les petits kana). À la place du dessin, la composition en grand : « き + ゃ », le second plus petit, chacun avec sa lecture. **ヴ** et tout kana sans tracé : pas de zone de dessin. Tracés pas encore chargés : ils sont chargés à l'ouverture (`loadKS`) et apparaissent dès qu'ils arrivent ; hors ligne sans tracés, la page reste utilisable sans dessin.

### Page 2 : « Mémo »

- **La suggestion** : la phrase de l'appli.
- **Ta phrase** : un champ prêt à écrire (« Écris ce que ce kana t’évoque… », 200 caractères au plus). « Enregistrer » et le compteur apparaissent dès qu'on touche le champ. Enregistrée, la phrase s'affiche avec « Modifier » et « Effacer » ; en modification, « Annuler ». Un court message dans la carte confirme (« Ta phrase est enregistrée. », « Ta phrase est effacée. »). Enregistrer un champ vide efface la phrase.
- **Pour ne pas confondre** (seulement si le kana a des sosies) : un bloc par groupe de `LOOKALIKE` qui contient le kana, la paire en grand et l'aide des Duels.

### Les phrases suggérées

- **92 kana de base** (46 hiragana, 46 katakana, ん, を, ン, ヲ compris) : une phrase en français, écrite pour Hanko, qui relie la forme au son, en une ou deux phrases courtes. Pour un katakana, elle peut s'appuyer sur le hiragana ou sur le kanji d'origine.
- **Originalité (choix A de Julien, 2026-12-05)** : des images à nous, avec des jeux de mots sur les sons français. Jamais une phrase recopiée ou traduite d'une méthode existante (Tofugu et autres : leurs textes et dessins sont protégés), ni leur suite d'images reprise kana par kana. Une ressemblance évidente que d'autres utilisent aussi (し comme un hameçon) est permise, dite avec nos mots. Les 20 exemples de la maquette sont jetés (plusieurs reprenaient des images de Tofugu).
- Les phrases sont dans leur propre fichier ; Julien les relit dans la PR, avec une liste facile à lire des 92.
- **Dérivées** (gabarits, pas de phrase à écrire à la main) :
  - son voisé : « C’est か avec deux petits traits : « ka » devient « ga ». », suivi de la phrase de か ;
  - son en p : « C’est は avec un petit rond : « ha » devient « pa ». », suivi de la phrase de は ;
  - combinaison et son étranger : « き (ki) + petit ゃ (ya) → « kya ». » ;
  - ヴ : « C’est ウ avec deux petits traits : « u » devient « vu ». ».
- Tous les textes (phrases, gabarits, libellés de la carte) vont dans `src/data/` (traduction anglaise prévue plus tard).

### Sauvegarde : la phrase personnelle

- Nouveau champ `S.memo: Record<string, { t: string, at: number }>` (clé : le kana), `{}` dans `fresh()`, ajouté à `OBJECT_FIELDS` et à l'interface `State`. Aucun champ existant ne change, clé `hanko-kana-v1` inchangée.
- Effacer une phrase garde l'entrée avec `t: ''` et la date, pour que l'effacement gagne aussi sur les autres appareils.
- Fusion (`merge`) : union des kana ; kana des deux côtés → l'entrée au `at` le plus récent ; une entrée invalide (pas un objet, `t` pas une chaîne) est ignorée. Une sauvegarde sans `memo` (ancienne version) ne perd rien.
- Affichage toujours échappé (`esc`), texte coupé à 200 caractères à l'enregistrement.
- « Effacer ma progression » (Réglages) efface aussi les phrases : c'est un retour à zéro complet.
- Confidentialité : ajouter « tes phrases pour retenir les kana » à la liste des données de progression (`confidentialite.html`).

### La carte pendant un réaffichage

- La carte vit hors de `#app` : un réaffichage du Tableau (synchronisation reçue, par exemple) ne la ferme pas. La case d'où elle sort reste vide après ce réaffichage (l'état « carte ouverte sur さ » est gardé dans l'objet d'interface `ui`, jamais sauvegardé).
- Une phrase en cours d'écriture n'est pas remplacée par une synchronisation ; la version fusionnée s'affiche à la prochaine ouverture.
- À la fermeture, la case est recherchée à nouveau ; si elle n'est plus à l'écran, la carte disparaît en fondu.

### Accessibilité

- `role="dialog"`, `aria-modal="true"`, nom « Carte de さ » ; le focus va à la croix à l'ouverture, reste dans la carte (Tab), revient à la case à la fermeture.
- Le `aria-label` des cases garde la lecture (le lecteur d'écran l'annonce). VoiceOver : toucher deux fois et maintenir fait l'appui long ; la touche de menu contextuel aussi.
- Zones touchables de 44 px au moins ; textes à 4,5:1 en clair et en sombre (test de contraste).

## Tests

- Unitaires : fusion de `memo` (union, plus récent gagnant, effacement qui gagne, entrées invalides ignorées, sauvegarde sans `memo`) ; `readSave` répare un `memo` invalide en `{}` ; `fresh()` contient `memo: {}` ; une suggestion non vide pour chacun des 224 kana (92 écrites, les autres dérivées) ; aucune suggestion de base ne dépasse la longueur fixée.
- Parcours : appui long sur une case → carte ouverte (dialog, case invisible), deux pages, « Le kana » d'abord ; toucher simple → son et lecture, pas de carte ; appui puis glissement → rien ; clic droit → carte ; Échap, croix, toucher à côté → fermée, case visible, focus sur la case ; phrase enregistrée → toujours là après rechargement ; effacée → absente ; Tracer → zone de dessin, un trait dessiné, Effacer le vide, Modèle revient au modèle ; réaffichage pendant que la carte est ouverte → carte toujours là ; réduire les animations → ouverture sans vol ; combinaison → composition, pas de Tracer.
- Tests qui figent l'état neuf (`tests/logique`, `tests/parcours/synchro.spec.js`, `tests/unit/etat.test.js`) : ajouter `memo: {}`. Références `tests/golden/` régénérées si la phrase du Tableau les change (changement voulu).
- Vérification à la main sur iPhone (Safari et appli installée) : fluidité, appui long sans menu du système, clavier au-dessus du champ de phrase.

## Laissé à l'implémentation

Noms des fonctions et du module de la carte, découpage des fichiers, reprise du code de la maquette (ressort échantillonné, calcul du départ sur la case, préparation pendant l'appui), façon de brancher la zone de dessin hors de `#app`, longueur maximale exacte des phrases suggérées, rendu de la composition des combinaisons.

## Arbitrages à vérifier (pris par Claude, pas demandés par Julien)

- Sosies dans « Mémo » (ils aident à retenir) plutôt que supprimés.
- Niveau dans la barre du haut ; date de la prochaine révision retirée.
- Tracé libre (comme la maquette), sans la vérification des fiches de leçon.
- Combinaisons : composition en grand à la place du dessin des traits.
- « Effacer ma progression » efface aussi les phrases personnelles.
- Le mot « carte » (et non « fiche », déjà pris par les fiches de leçon).
