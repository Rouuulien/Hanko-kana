# Les mots avec leur sens

Conception du 23/12/2026. Maquette validée par Julien (« Go »).

## Intention

Audit des fonctionnalités du 23/12, chantier « Comprendre ». Hanko affichait 210 mots avec leur traduction, sans jamais demander ce qu'ils veulent dire ni les faire revenir. 50 des 67 mots des dialogues n'étaient pas dans la liste.

## Ce que voit le joueur

- **Onglet Dialogues, face Mots** : une carte « 5 nouveaux mots » et 21 thèmes au lieu d'une liste de 210 mots. Un thème s'ouvre sur ses mots, avec leur niveau.
- **Une séance** (5 mots, environ 2 minutes) : découvrir chaque mot (écriture, romaji, sens, son, et une phrase de Hanko où il sert quand il y en a une), retrouver son sens en le lisant, puis à l'oreille. Sans son possible, la deuxième question part du français. Une erreur est expliquée (le sens du mot demandé, le mot du sens choisi) et revient en fin de séance.
- **Révisions** : un mot appris revient avec les kana, aux mêmes intervalles (4 h à 35 jours). Niveau 1 : lire. Niveau 2 : écouter. Ensuite : lire, écouter ou partir du français.
- **Accueil** : le nombre à réviser compte kana et mots ; une ligne propose les nouveaux mots, sauf si plus de 20 révisions attendent (réviser d'abord).

## Règles

- **Seulement les mots lisibles** : tous leurs kana sont appris. Un thème sans mot lisible dit ce qui l'ouvre.
- **Tous les mots commencent à zéro** : leur sens n'a jamais été vérifié. Rien ne change aux kana.
- **Choisir, jamais taper du français** : un synonyme ne doit pas être compté faux.
- **Pas de question ambiguë** : un choix n'est jamais un autre sens acceptable du mot demandé (ミルク et ぎゅうにゅう veulent dire « lait » ; « café » et « café (le lieu) »). `memeSens` compare les sens sans leurs parenthèses.
- **Le thème proposé** : le premier de la liste qui a au moins 3 mots à apprendre ; sinon le premier qui en a.
- **Sauvegarde** : champ ajouté `S.vocab`, une entrée par mot écrit en kana, de même forme que `S.learned` (`box`, `due`, `lapse`), fusionnée par la même règle. L'écriture d'un mot est donc une clé : ne jamais la changer. き, め et て sont à la fois un kana et un mot : les deux champs restent séparés, et une question sur un mot est reconnue à son type (`vsens`, `vson`, `vmot`), jamais à son texte.

## Contenu

- 22 mots des dialogues ajoutés à `src/data/words.js` : 232 mots.
- `src/data/themes.js` : chaque mot dans un seul thème.
- おねがいします est poli : « s'il vous plaît », comme dans les dialogues (« s'il te plaît » avant).
- Sons des nouveaux mots : enregistrement Lingua Libre s'il existe, sinon Kokoro.

## Écarté

- Garder aussi la liste complète : deux entrées pour la même chose.
- Demander un mot dont un kana n'est pas appris, avec son romaji : Hanko apprend à lire.
- Un mode de plus dans Entraîner : les révisions font revenir les mots.
