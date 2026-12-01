// Reconnaissance du tracé (judgeDraw) sur des tracés de synthèse (tests/helpers/traces.js) construits à partir
// des modèles KanjiVG, convertis en pixels comme sur une zone de dessin de 300 px, avec du bruit reproductible.
// Référence enregistrée le 01/12/2026 (jugement sur la forme, ordre et sens libres) : tout écart signale un changement de comportement.
import { test, expect, expectGolden } from '../helpers/hanko.js';
import { jugerTraces } from '../helpers/traces.js';

test.setTimeout(120000);

const judgeAll = hanko => hanko.run(jugerTraces, 42);

test('tous les kana, 7 variantes de tracé (référence)', async ({ hanko }) => {
  await hanko.open();
  const res = await judgeAll(hanko);
  expect(res.length).toBeGreaterThan(500);
  expectGolden('trace', res);

  // Garde-fous lisibles, en plus de la référence.
  const of = v => res.filter(r => r.v === v);
  for (const v of ['exact', 'bruit', 'petit-decale'])
    expect(
      of(v)
        .filter(r => !r.ok)
        .map(r => r.c),
      `tracé ${v} refusé`,
    ).toEqual([]);
  // Sosies (ぬ/め, シ/ツ, ソ/ン, わ/れ, さ/き…) : tous refusés.
  expect(
    of('voisin')
      .filter(r => r.ok)
      .map(r => r.c + '←' + r.like),
    'kana voisin accepté',
  ).toEqual([]);
  // Trait à l'envers ou ordre inversé : accepté, avec un conseil.
  expect(of('trait-inverse').every(r => r.ok && !r.dir && r.tip)).toBe(true);
  expect(of('ordre-inverse').every(r => r.ok && !r.order && r.tip.includes('Ordre des traits'))).toBe(true);
  const pick = (c, v) => res.find(r => r.c === c && r.v === v);
  expect(pick('あ', 'trait-manquant')).toMatchObject({ need: 3, got: 2 });
  expect(pick('あ', 'trait-manquant').tip).toContain('3 traits');
});
