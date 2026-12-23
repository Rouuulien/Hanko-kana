# Hanko pour iPhone

Le même jeu que le site, embarqué dans une vraie appli iPhone avec [Capacitor](https://capacitorjs.com) 8. Tout le code du jeu reste dans `src/` : ce dossier ne contient que l'enveloppe.

## Ce que l'appli a en plus du site

| Fonction | Code |
| --- | --- |
| Vibration légère à chaque réponse | `src/native/appareil.js` (`vibrer`) |
| Rappel quotidien à l'heure choisie, avec le nombre de kana à réviser ; rien si le joueur a déjà joué, plus rien après une semaine sans ouvrir l'appli | `src/core/rappel.js`, `src/native/appareil.js` |
| Progression recopiée dans les préférences de l'iPhone (jamais vidées par iOS, comprises dans la sauvegarde iCloud) | `src/native/coffre.js` |
| Partage du code de secours | `src/ui/events.js` (`partager`) |
| Écran d'ouverture, icône, fond « eau du bassin » jour et soir | `ios/App/App/` |

Ce qu'elle n'a pas : ni compte, ni serveur, ni bibliothèque de connexion. Sa politique de contenu n'autorise aucun serveur : elle ne peut rien envoyer. C'est ce qui permet de déclarer « Aucune donnée collectée » sur l'App Store.

## Construire

```sh
cd natif
npm ci --ignore-scripts
npm run sync        # copie le jeu dans l'appli (scripts/build-natif.mjs) et met à jour le projet Xcode
```

Avec un Mac et Xcode 26 ou plus (Xcode 27 exigé par Apple à partir d'avril 2027) : ouvrir `ios/App/App.xcodeproj` et lancer. Sans Mac : GitHub s'en charge.

- **Vérifier** : `.github/workflows/ios.yml` construit l'appli, la lance dans un simulateur et rend les captures d'écran (artefact `captures-iphone`), à chaque PR qui touche le jeu. Lancé à la main, il fait aussi les captures du grand écran.
- **Envoyer sur TestFlight** : `.github/workflows/ios-publier.yml`, à lancer à la main une fois les secrets ci-dessous enregistrés.

Images de l'appli (icône, logo d'ouverture) : `node scripts/icones-natif.mjs`, seulement si le logo change.

## Secrets pour TestFlight

Dépôt GitHub → Settings → Environments → créer `app-store`, puis y ajouter :

| Secret | Où le trouver |
| --- | --- |
| `APPLE_TEAM_ID` | developer.apple.com → Membership (10 caractères) |
| `ASC_KEY_ID`, `ASC_ISSUER_ID` | App Store Connect → Utilisateurs et accès → Intégrations → Clés d'API, clé d'équipe au rôle Admin |
| `ASC_KEY_P8` | le contenu du fichier `.p8` de cette clé (téléchargeable une seule fois) |

Ne jamais les mettre dans le dépôt.

## Identifiant

`io.github.rouuulien.hanko` (`capacitor.config.json` et `ios/App/App.xcodeproj/project.pbxproj`). Il devient définitif au premier envoi à Apple : le changer avant, ou jamais.

## Ajouter le compte plus tard

La synchronisation entre l'appli et le site demande d'abord un service d'e-mails (SMTP) et un projet Supabase qui ne se met pas en pause. Ensuite : retirer le retour anticipé `if (natif)` de `cloudInit()`, remettre `vendor/` et l'adresse Supabase dans `scripts/build-natif.mjs`, faire pointer les liens des e-mails vers le site (`redir`), et refaire la fiche « Confidentialité » de l'App Store et `PrivacyInfo.xcprivacy`. En attendant, on passe d'un appareil à l'autre avec le code de secours.

## Vers Android

Les réglages et le pont marchent aussi sous Android (`npx cap add android`) ; seuls les textes « iPhone » de `src/data/natif.js` sont à adapter.
