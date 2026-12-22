# Bibliothèques extérieures

| Fichier | Origine | Licence |
| --- | --- | --- |
| `supabase-2.45.4.js` | `@supabase/supabase-js` 2.45.4, `dist/umd/supabase.js` du paquet npm, sans modification | MIT (`supabase-LICENSE.txt`) |

Hébergée avec le site : aucun code n'est chargé depuis un autre serveur, et la connexion marche dès que le site est là.
Chargée seulement quand elle sert (session enregistrée, retour d'un lien reçu par e-mail, formulaire de connexion envoyé) :
voir `ouvrirSb()` dans `src/sync/cloud.js`.

Mettre à jour : `npm pack @supabase/supabase-js@X.Y.Z`, copier `dist/umd/supabase.js` ici sous son numéro de version,
changer `SB_LIB` dans `src/sync/cloud.js`, puis tester connexion, synchro et suppression de compte avec un vrai compte.
