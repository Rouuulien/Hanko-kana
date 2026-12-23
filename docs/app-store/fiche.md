# Fiche App Store de Hanko

Tout ce qu'App Store Connect demande, prêt à copier. Longueurs vérifiées par `tests/unit/app-store.test.js`.

## Textes

**Nom** (30 au plus)
> Hanko : hiragana et katakana

**Sous-titre** (30 au plus)
> Lire, écrire, écouter les kana

**Texte promotionnel** (170 au plus, modifiable sans nouvelle version)
> Apprends à lire et à écrire le japonais, quelques minutes par jour : fiches, tracé au doigt, écoute, dialogues du quotidien et révisions au bon moment.

**Mots-clés** (100 au plus, séparés par des virgules)
> japonais,kana,apprendre,alphabet,jlpt,n5,écriture,japon,voyage,vocabulaire,tracé,particules,révision

**Description** (4 000 au plus)
> Hanko t'apprend les hiragana et les katakana, les deux écritures par lesquelles commence le japonais.
>
> UN PARCOURS COMPLET
> 224 kana, des voyelles aux sons étrangers, puis le petit っ, les voyelles longues et les particules. Chaque leçon commence par des fiches et finit par un quiz court.
>
> ÉCRIRE AU DOIGT
> L'ordre des traits s'anime, tu traces, Hanko vérifie la forme, l'ordre et le sens, et t'explique ce qui cloche.
>
> ÉCOUTER
> Chaque kana, chaque mot et chaque réplique se fait entendre, avec des duels à l'oreille pour distinguer les sons proches.
>
> DES RÉPLIQUES DU QUOTIDIEN
> Se saluer, faire connaissance, acheter au konbini, commander au restaurant, demander un prix et le comprendre à l'oreille : écoute, complète, réponds.
>
> DES MOTS UTILES
> 242 mots par thèmes, dès que tu sais les lire : découvre leur sens, retrouve-le à la lecture, puis à l'oreille.
>
> RETENIR
> Les révisions reviennent au bon moment, de quelques heures à plusieurs semaines. Tes confusions deviennent des duels. Le romaji s'efface à mesure que tu progresses.
>
> S'ENTRAÎNER AUTREMENT
> Rafale pour la vitesse, Pinceau pour l'écriture, Duels, Particules.
>
> SANS PUBLICITÉ, SANS COMPTE
> Tout marche hors ligne. Rien n'est collecté : ta progression reste sur ton iPhone.

**Nouveautés de la version 1.0**
> Première version.

## Réglages

| Champ | Valeur |
| --- | --- |
| Identifiant | `io.github.rouuulien.hanko` |
| UGS (SKU) | `hanko-ios` |
| Langue principale | Français |
| Catégorie | Éducation ; secondaire : Voyages |
| Appareils | iPhone, iOS 16.4 et plus |
| Classification par âge | tout à « Aucun » → 4+ ; ne pas choisir la catégorie Enfants |
| Chiffrement | aucun (déjà déclaré dans l'appli) |
| Page d'assistance | https://github.com/Rouuulien/Hanko-kana/issues |
| Confidentialité | https://rouuulien.github.io/Hanko-kana/confidentialite.html |
| Droits | contient des contenus de tiers autorisés : KanjiVG (CC BY-SA 3.0), Lingua Libre (CC BY 4.0, CC BY-SA 4.0, CC0), Kokoro (Apache 2.0) |

## Confidentialité de l'app

« Collectez-vous des données ? » → **Non**. L'étiquette affichera « Aucune donnée collectée ».

## Notes pour l'examen (en anglais, l'équipe d'examen n'est pas francophone)

> Hanko teaches French speakers the two Japanese syllabaries. No account, no network: everything works offline and nothing leaves the device.
>
> On first launch, choose "Je débute" (I'm a beginner) and finish the first lesson, about 2 minutes: it opens the training modes. To reach every lesson and dialogue at once, tap the gear (top right) and turn on "Tout débloquer" (unlock all). Then:
> - "Parcours": lessons with cards, stroke tracing and quizzes.
> - "Tableau": press and hold a character to open its card.
> - "Dialogues": everyday scenes with audio.
> - "Entraîner": speed typing (Rafale), handwriting (Pinceau), look-alike and sound-alike duels (Duels).
>
> Native features: handwriting recognition on device, haptic feedback, an optional daily reminder (gear > "Rappel quotidien"; permission is asked only then) with the number of characters due, progress kept in the app's preferences and in iCloud backups, share sheet for the backup code.
>
> All text, drawings and game design are original. Stroke data: KanjiVG. Voices: Lingua Libre contributors and Kokoro. Credits and licences are in the settings screen.

## Captures d'écran

Produites par le vrai simulateur : artefact `captures-iphone` du workflow « Appli iPhone ». Une série est obligatoire (écran 6,3 pouces, 1206 × 2622) ; la série 6,9 pouces (1320 × 2868) est conseillée. Ordre : `1-accueil`, `2-carte`, `3-quiz`, `4-pinceau`, `5-dialogue`, `6-tableau`.

## Étiquette d'accessibilité

À déclarer après essai sur ton iPhone : interface sombre, contraste suffisant, texte agrandi (jusqu'à 200 %), animations réduites, différenciation sans couleur. VoiceOver : seulement si les parcours principaux passent à l'essai, le tracé au doigt restant désactivable (Réglages → Exercices de dessin).
