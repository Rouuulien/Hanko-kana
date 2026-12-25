// Icônes de l'appli (logo « La plaque de nuit », docs/logo/guide.md) : bonnes tailles, plaque à 69 % pour les icônes
// masquables (Android coupe hors de la zone sûre) et à 84 % pour iOS, qui ne masque pas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url).pathname;
/** Largeur et hauteur lues dans l'en-tête IHDR d'un PNG. */
const taille = f => {
  const b = readFileSync(ROOT + f);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

test('chaque icône a sa taille', () => {
  for (const [f, n] of [
    ['icons/icon-512.png', 512],
    ['icons/icon-192.png', 192],
    ['icons/apple-touch-icon.png', 180],
    ['icons/favicon-32.png', 32],
  ])
    assert.deepEqual(taille(f), [n, n], f);
});

test('la plaque occupe 69 % des icônes masquables et 84 % de l’icône iOS', () => {
  assert.match(
    readFileSync(ROOT + 'icons/icon.svg', 'utf8'),
    /translate\(256 256\) scale\(1\.38\) translate\(-128 -128\)/,
  );
  assert.match(
    readFileSync(ROOT + 'icons/icon-ios.svg', 'utf8'),
    /translate\(256 256\) scale\(1\.68\) translate\(-128 -128\)/,
  );
});

test('la plaque de l’ouverture vient du générateur du logo, avec et sans Koï', () => {
  const [plaque, vide] = readFileSync(ROOT + 'docs/logo/svg/ouverture.txt', 'utf8').split('\n');
  assert.ok(readFileSync(ROOT + 'index.html', 'utf8').includes(`<svg viewBox="0 0 256 256">${plaque}</svg>`));
  assert.ok(readFileSync(ROOT + 'src/ui/logo.js', 'utf8').includes(`'${vide}'`));
  assert.match(plaque, /class="logo-k"/);
  assert.doesNotMatch(vide, /logo-[kt]/);
});
