# Polices

Polices hébergées avec l'appli (pour qu'elle s'affiche correctement hors ligne), réduites aux caractères qu'elle
affiche : latin, kana, ponctuation et tout caractère présent dans `src/`, `index.html` et `confidentialite.html`
(liste dans `charset.txt`).

- **Inter** (variable, graisses 400 à 700, taille optique 14 à 32 gardée) : interface, titres, marque.
- **Noto Sans JP** (variable, graisses 400 à 700) : japonais courant (mots, phrases, kana cités dans un texte).
- **Klee One** (400, 600) : seulement les kana à apprendre, en forme manuscrite (la même que dans Pinceau), et le 再
  du tampon de fin de leçon.

Source : dépôt [google/fonts](https://github.com/google/fonts), licence SIL Open Font License 1.1 (`OFL.txt`).

Quand un caractère nouveau apparaît (nouveau mot, nouvelle astuce), `npm test` le signale : relancer
`npm run fonts`, qui régénère ces fichiers (sources téléchargées une fois dans `.font-src/`, non versionné).
