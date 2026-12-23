// Fiche App Store (docs/app-store/fiche.md) : longueurs acceptées par App Store Connect, aucune autre plateforme
// citée (règle 2.3.10), et projet Xcode cohérent avec ce qu'elle déclare.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const fiche = lire('docs/app-store/fiche.md');
/** Le bloc cité qui suit un titre en gras. */
const bloc = titre => {
  const m = new RegExp(`\\*\\*${titre}\\*\\*[^\\n]*\\n((?:>.*\\n)+)`).exec(fiche);
  assert.ok(m, titre);
  return m[1].replace(/^> ?/gm, '').trim();
};

test('textes de la fiche : longueurs maximales d’App Store Connect', () => {
  for (const [titre, max] of [
    ['Nom', 30],
    ['Sous-titre', 30],
    ['Texte promotionnel', 170],
    ['Mots-clés', 100],
    ['Description', 4000],
  ])
    assert.ok([...bloc(titre)].length <= max, `${titre} : ${[...bloc(titre)].length} > ${max}`);
  assert.doesNotMatch(bloc('Mots-clés'), /, /, 'pas d’espace après les virgules');
  assert.doesNotMatch(
    ['Nom', 'Sous-titre', 'Texte promotionnel', 'Description'].map(bloc).join(' '),
    /android|google|safari/i,
  );
});

test('chiffres de la description : ceux du jeu', async () => {
  const { TOTAL } = await import('../../src/data/kana.js');
  assert.ok(bloc('Description').includes(`${TOTAL} kana`));
});

test('projet Xcode : identifiant, iPhone seul, version d’iOS, confidentialité et chiffrement déclarés', () => {
  const p = lire('natif/ios/App/App.xcodeproj/project.pbxproj'),
    id = JSON.parse(lire('natif/capacitor.config.json')).appId;
  assert.ok(fiche.includes('`' + id + '`') && p.includes(`PRODUCT_BUNDLE_IDENTIFIER = ${id};`));
  assert.deepEqual([...new Set([...p.matchAll(/IPHONEOS_DEPLOYMENT_TARGET = ([\d.]+)/g)].map(m => m[1]))], ['16.4']);
  assert.deepEqual([...new Set([...p.matchAll(/TARGETED_DEVICE_FAMILY = ([^;]+)/g)].map(m => m[1]))], ['1']);
  assert.match(p, /PrivacyInfo\.xcprivacy in Resources/);
  const privacy = lire('natif/ios/App/App/PrivacyInfo.xcprivacy');
  assert.match(privacy, /NSPrivacyTracking<\/key>\s*<false\/>/);
  assert.match(privacy, /NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/);
  assert.match(lire('natif/ios/App/App/Info.plist'), /ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/);
});
