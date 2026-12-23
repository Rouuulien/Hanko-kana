// Couleurs des navigateurs sans light-dark() (iPhone d'avant iOS 17.5) : le bloc de secours de styles.css suit
// exactement les couleurs du jour et du soir de :root.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../styles.css', import.meta.url), 'utf8');
/** Coupe « a, b » à la virgule qui n'est pas dans une parenthèse. */
const paire = v => {
  let d = 0;
  for (let i = 0; i < v.length; i++) {
    if (v[i] === '(') d++;
    else if (v[i] === ')') d--;
    else if (v[i] === ',' && !d) return [v.slice(0, i).trim(), v.slice(i + 1).trim()];
  }
  throw new Error(v);
};
const variables = bloc => Object.fromEntries([...bloc.matchAll(/(--[\w-]+): ([^;]+);/g)].map(m => [m[1], m[2]]));

test('sans light-dark() : chaque couleur double a sa valeur de jour et sa valeur du soir', () => {
  const i = css.indexOf('@supports not (color: light-dark('),
    j = css.indexOf('@media (prefers-color-scheme: dark)', i),
    k = css.indexOf('/* iOS : la taille du texte', j);
  assert.ok(i > 0 && j > i && k > j);
  const attendu = [...css.slice(0, i).matchAll(/(--[\w-]+): light-dark\((.*)\);/g)].map(m => [m[1], paire(m[2])]);
  assert.ok(attendu.length > 20);
  assert.deepEqual(variables(css.slice(i, j)), Object.fromEntries(attendu.map(([n, [jour]]) => [n, jour])));
  assert.deepEqual(variables(css.slice(j, k)), Object.fromEntries(attendu.map(([n, [, soir]]) => [n, soir])));
});

test('light-dark() reste dans :root : ailleurs, le bloc de secours ne le remplacerait pas', () => {
  assert.doesNotMatch(css.slice(css.indexOf('/* iOS : la taille du texte')), /light-dark\(/);
});
