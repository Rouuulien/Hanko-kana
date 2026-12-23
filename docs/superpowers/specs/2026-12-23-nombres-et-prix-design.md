# Les nombres et les prix à l'oreille

Conception du 23/12/2026. Maquette validée par Julien (« Go, avec la référence »).

## Intention

Premier morceau du « Japon pratique » (audit du 23/12). En voyage, un prix s'entend : il ne se lit pas en kana. Hanko apprenait 6, 9, 100 et 1 000, mais pas 1, 2, 3, 4, 5, 7, 8 ni 10, et ne faisait jamais retrouver un prix entendu.

Règle retenue avec Julien pour ne pas surcharger l'appli : une nouveauté sert en voyage **et** tient dans un écran existant. Ici, ni onglet, ni mode, ni ligne d'Accueil en plus.

## Ce que voit le joueur

- **Thème « Compter »** : 20 mots au lieu de 10 (1 à 10 au complet, 800, 10 000). Leur sens s'affiche en chiffres, comme sur une étiquette. Le thème passe juste avant « Payer ».
- **Une note sur la fiche d'un nombre piégeux** : 4, 7 et 9 ont deux lectures ; 300, 600 et 800 changent de son ; 10 000 se dit いちまん.
- **« Quel prix entends-tu ? »** : une question de plus, la dernière, dans « Au konbini » et « Combien ça coûte ? ». Quatre prix au choix. Une erreur est expliquée : le prix est découpé (はっぴゃく 800, ろくじゅう 60), et le prix choisi est dit.
- **Révisions** : un prix peut être l'une des deux questions de dialogue de la fin. La séance ne s'allonge pas.

## Règles

- **Seulement des nombres connus** : ceux des mots appris (`S.vocab`), et ceux que disent la scène en cours et les scènes déjà faites. Sans rien savoir : 500, 1 000 et 1 500 dans « Combien ça coûte ? ». Un nombre régulier se déduit de ses morceaux (よん et ひゃく donnent よんひゃく) ; un nombre irrégulier (さんびゃく, ろっぴゃく, はっぴゃく) doit avoir été appris. 3 000 et 8 000, irréguliers et absents des mots, ne sont jamais la réponse.
- **Le même prix ne tombe pas deux fois de suite**, dès qu'un autre est possible.
- **Mauvais choix utiles** : deux chiffres échangés (680 et 860), un chiffre au son proche (360), un zéro de trop ou de moins (8 600).
- **Sans son possible** (ou écoute coupée dans les Réglages), la question n'est pas posée.
- **Aucun nouveau champ de sauvegarde** : une erreur pèse sur la réplique qui donne le prix, dans `S.dial`.

## Sons

- Nombres de 1 à 10 : enregistrements Lingua Libre (Fukujinzuke). に et ご ont déjà le son de leur kana.
- Prix : une phrase entière par prix (« はっぴゃくろくじゅうえんです。 »), dite par la voix de la personne de la scène, fabriquée par Kokoro et vérifiée par transcription.

## Écarté

- Un mode « Prix » dans Entraîner, un onglet, un carnet de phrases : des entrées de plus pour ce que les scènes et les révisions font déjà.
- Assembler les prix à partir de sons séparés : ろっぴゃく n'est pas ろく suivi de ひゃく, et l'intonation serait fausse.
- Les prix à l'unité (108, 162) : vrais en caisse, mais trop longs pour commencer.
