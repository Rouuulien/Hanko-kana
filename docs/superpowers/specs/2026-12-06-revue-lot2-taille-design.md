# Revue de design, lot 2 : le texte suit la taille choisie sur l'iPhone

Ce lot traite le point 1 de la revue de design du 2026-12-05, le seul classé « critique ». Julien a dit « Go » le 2026-12-06 pour l'ordre proposé.

## Pourquoi

Quand on agrandit le texte dans Réglages → Affichage → Taille du texte, Hanko ne change pas. Dans l'appli installée, Safari n'offre pas non plus son menu « Aa ». La règle d'Apple (`accessibility.md › Vision`) demande de pouvoir agrandir le texte d'au moins 200 %.

Depuis la PR « Typographie » (#57), toutes les tailles de texte passent par les jetons `--t-*`, écrits en rem. Il reste à les relier au réglage de l'iPhone.

## Objectifs, non-objectifs, anti-objectifs

- **Objectifs :**
  - sur iPhone, le texte grossit et rétrécit avec le réglage « Taille du texte », jusqu'à 200 % ;
  - aux grandes tailles, rien ne déborde et aucune page ne défile de côté.
- **Non-objectifs :**
  - les grands kana, les grands romaji d'exercice et les chiffres des jeux en cours sont déjà grands : ils ne bougent pas ;
  - pas de nouvelle mise en page à la taille normale ;
  - le haut des écrans (points 4 à 6) reste pour le lot 3.
- **Anti-objectif :** que l'appli change d'aspect à la taille normale de l'iPhone. La planche de Julien doit rester exacte.

## Conception

1. **Le lien avec le réglage :**
   - le lien ne s'active que sur iOS, détecté par `@supports (font: -apple-system-body) and (-webkit-touch-callout: none)` ;
   - `html` prend alors `font: -apple-system-body`, et WebKit lui donne la taille choisie sur l'iPhone ;
   - Safari sur Mac comprend aussi `-apple-system-body`, mais pas `-webkit-touch-callout` : il n'est donc pas concerné.
2. **Une unité, `--u` :**
   - elle vaut 16 px à la taille normale, sur iPhone comme ailleurs ;
   - sur iPhone, la taille normale de `-apple-system-body` est de 17 px, d'où `--k: calc(16 / 17)` dans le bloc iOS et `--k: 1` ailleurs ;
   - `--u: min(calc(1rem * var(--k)), 32px)` plafonne à 200 %.

   Tous les jetons `--t-*` s'écrivent en `--u` (`--t-body` : `var(--u)` / `calc(var(--u) * 1.5)`…), avec les mêmes proportions qu'aujourd'hui. Hors iPhone, `--u` suit la taille de police choisie dans le navigateur.
3. **Ce qui ne grandit pas :** les libellés de la barre d'onglets (12/16), la marque « Hanko » (20 px) et la série de jours de l'en-tête (14/20) restent fixes (`--t-tab`, `--t-brand`, `--t-top`, en px). *Ajouté après le passage sur WebKit : à 200 %, la série grandissait à côté de la marque fixe et l'en-tête débordait.* Les onglets d'Apple font de même : leurs libellés ne suivent pas la taille du texte. À 200 %, « Entraîner » ne tiendrait plus dans un cinquième de l'écran.
4. **Les chiffres qui accompagnent un texte suivent `--u` :** chiffres de « Ta progression », nombre de kana à réviser (et sa case), chiffres des résultats. Aux tailles normales, rien ne change (19, 18, 28 et 20 px). *Mon choix, fait après les captures :* à 200 %, ces chiffres seraient restés plus petits que leurs libellés.
5. **Les grilles qui s'adaptent :**
   - les cartes de Mots ont une largeur minimale de `calc(var(--u) * 9.375)`, soit 150 px comme aujourd'hui à la taille normale ;
   - les chiffres de « Ta progression » se placent sur `repeat(auto-fit, minmax(calc(var(--u) * 5), 1fr))` : quatre colonnes à la taille normale sur un iPhone, deux quand le texte grandit. Chaque rangée commence au bord : le filet de gauche de chaque chiffre est masqué en bord de grille ;
   - *Mon choix :* sur un écran de 320 px, les chiffres passent à trois colonnes au lieu de quatre, ce qui corrige le débordement relevé là (19 px).

## Approches considérées

- **Point de départ à 17 px sur iPhone** (sans `--k`) : simple, mais toute l'échelle grandirait de 6 % sur iPhone. Non retenu, à cause de l'anti-objectif.
- **Pas de plafond :** aux tailles d'accessibilité (jusqu'à 310 %), les cartes ne tiendraient plus. Apple demande au moins 200 % : on plafonne là.
- **`--u` plafonné à 200 % (retenu).**

## Tests

Chromium ne connaît pas le réglage de l'iPhone. Les tests simulent donc une taille choisie en changeant la taille de police de `html`, ce qui fait la même chose que le bloc iOS.

- **`tests/unit/typo.test.js` :**
  - les jetons en `--u` ;
  - le bloc iOS (`-apple-system-body`, `--k: calc(16 / 17)`) ;
  - plus aucun rem hors de `--u`.
- **Playwright :**
  - à 150 %, le texte courant fait 24 px ;
  - à 300 %, il plafonne à 32 px ;
  - les onglets et la marque ne bougent pas ;
  - à 200 %, aucun débordement ni défilement de côté, sur chaque onglet.
- **Les tests de la taille normale restent verts** (`typo.spec.js`, mise en page, contraste).
- **À essayer sur l'iPhone de Julien :** c'est le seul vrai test du bloc iOS.
