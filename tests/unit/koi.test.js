// Koï vue du dessus (src/ui/koi.js) : dessin de référence et chemins SVG déformés le long de la colonne de nage
// (src/ui/swim.js), produits en chaîne, sans DOM. La Koï de profil est retirée ; le sceau Koï ne change pas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as K from '../../src/ui/koi.js';
import { N, SEG, createSwim, spineOf, stepSwim } from '../../src/ui/swim.js';

const ROOT = new URL('../../', import.meta.url).pathname;
const walk = d =>
  readdirSync(ROOT + d, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(d + '/' + e.name) : e.name.endsWith('.js') ? [d + '/' + e.name] : [],
  );

// Sortie de koiSeal(28) avant la nouvelle Koï du bassin (main, 28/11/2026) : le sceau et l'icône ne bougent pas.
const SCEAU_28 =
  '<svg class="seal" viewBox="0 0 256 256" width="28" height="28" aria-hidden="true"><circle class="seal-c" cx="128" cy="128" r="120"/><g class="seal-k" transform="translate(128 128) rotate(35) scale(0.92) translate(-60 -104)"><path d="M60 148 C50 164 37 178 32 197 C45 191 54 184 60 175 C66 184 75 191 88 197 C83 178 70 164 60 148 Z"/><path d="M39 60 C21 57 9 74 13 94 C24 85 33 79 42 76 Z"/><path d="M81 60 C99 57 111 74 107 94 C96 85 87 79 78 76 Z"/><path d="M60 10 C79 10 87 40 86 70 C85 104 75 134 60 158 C45 134 35 104 34 70 C33 40 41 10 60 10 Z"/></g></svg>';

test('koi.js exporte la Koï du bassin et le sceau Koï, inchangé', () => {
  assert.deepEqual(Object.keys(K).sort(), ['KOI_BOX', 'koiPaths', 'koiSeal', 'koiShadow', 'koiTop']);
  assert.equal(K.koiSeal(28), SCEAU_28);
  assert.equal(K.KOI_BOX, 300);
});

const classe = c => new RegExp(`class="[^"]*\\bkt-${c}\\b`);

test('koiTop : l’ombre au fond du bassin, puis la carpe et toutes ses parties', () => {
  const s = K.koiTop();
  assert.ok(s.indexOf('class="kt-shadow"') < s.indexOf('class="koi-top"'), 'l’ombre passe sous la carpe');
  for (const a of [
    'class="kt-shadow"',
    'class="koi-top"',
    'id="kt-clip"',
    'viewBox="0 0 300 300"',
    'aria-hidden="true"',
  ])
    assert.ok(s.includes(a), a);
  for (const c of ['sh', 'clip']) assert.match(s, classe(c), c);
  // ordre de dessin : nageoires sous le corps, taches et écailles sur le corps, puis les détails
  const ordre = ['tail', 'pel', 'pec', 'ray', 'body', 'patch', 'scale', 'gill', 'dorsal', 'eye', 'barbel'];
  for (const c of ordre) assert.match(s, classe(c), c);
  assert.deepEqual(
    [...ordre].sort((a, b) => s.search(classe(a)) - s.search(classe(b))),
    ordre,
  );
});

test('aucun filtre CSS sur Koï : sur iPhone, un flou sur un SVG redessiné à chaque image sort flou et coupé net', () => {
  const css = readFileSync(ROOT + 'styles.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const regles = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel]) => /\.(kt-|koi-top|pond)/.test(sel));
  assert.ok(regles.length > 5, 'règles du bassin trouvées');
  assert.deepEqual(
    regles.filter(([, , corps]) => /(^|[\s;])filter\s*:/.test(corps)).map(([, sel]) => sel.trim()),
    [],
  );
});

/** Nombres d'un chemin SVG, par paires [x, y]. */
const points = d => {
  const n = d.match(/-?\d+(\.\d+)?/g).map(Number);
  return { xs: n.filter((_, i) => i % 2 === 0), ys: n.filter((_, i) => i % 2 === 1) };
};

test('colonne droite : le dessin garde ses proportions', () => {
  const k = 0.88;
  const st = { k, t: 0, w: 0, phase: 0, beat: 0, spread: 0.5 };
  const sp = {
    x: new Float64Array(N + 1).fill(150),
    y: Float64Array.from({ length: N + 1 }, (_, i) => 20 + i * SEG * k),
    nx: new Float64Array(N + 1).fill(1),
    ny: new Float64Array(N + 1).fill(0),
  };
  const { xs, ys } = points(K.koiPaths(st, sp, 0, 0).body);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  assert.ok(Math.abs(x1 - x0 - 2 * 20.9 * k) <= 1.5, `largeur ${x1 - x0}`);
  assert.ok(Math.abs(y0 - 20) <= 0.5, `museau en ${y0}`);
  assert.ok(Math.abs(y1 - (20 + 157.5 * k)) <= 1.5, `bout du corps en ${y1}`);
  assert.ok(Math.abs((x0 + x1) / 2 - 150) <= 0.6, `centre en ${(x0 + x1) / 2}`);
});

test('ombre douce sans filtre : des disques dégradés le long du corps, jamais plus sombres que --pond-shadow', () => {
  const k = 0.88;
  const st = { k, t: 0, w: 0, phase: 0, beat: 0, spread: 0.5 };
  const sp = {
    x: new Float64Array(N + 1).fill(150),
    y: Float64Array.from({ length: N + 1 }, (_, i) => 20 + i * SEG * k),
    nx: new Float64Array(N + 1).fill(1),
    ny: new Float64Array(N + 1).fill(0),
  };
  const disques = K.koiShadow(st, sp, 0, 0);
  assert.equal(disques.length, (K.koiTop().match(/class="kt-sh"/g) || []).length, 'un disque par cercle du SVG');
  assert.ok(disques.length >= 8, `${disques.length} disques`);
  for (const [x, y, r] of disques) assert.ok(Number.isFinite(x + y + r) && r > 0 && Math.abs(x - 150) < 0.01);
  assert.ok(disques[0][1] < 20 + 20 * k && disques.at(-1)[1] > 20 + 170 * k, 'du museau à la queue');
  // Opacités du dégradé (arrêts de #kt-shade) : en tout point, leur somme reste ≤ 1, donc l'ombre ne dépasse jamais la
  // teinte --pond-shadow que vérifie le test de contraste.
  const arrets = [...K.koiTop().matchAll(/<stop offset="([\d.]+)" stop-opacity="([\d.]+)"/g)].map(m => [+m[1], +m[2]]);
  assert.ok(arrets.length >= 2 && arrets.at(-1)[1] === 0, 'le dégradé s’éteint au bord');
  const opacite = d => {
    if (d >= 1) return 0;
    const i = arrets.findIndex(([o]) => o >= d);
    if (i <= 0) return arrets[0][1];
    const [[o0, a0], [o1, a1]] = [arrets[i - 1], arrets[i]];
    return a0 + ((a1 - a0) * (d - o0)) / (o1 - o0);
  };
  let pire = 0;
  for (let x = 100; x <= 200; x += 1)
    for (let y = 0; y <= 220; y += 1)
      pire = Math.max(
        pire,
        disques.reduce((s, [cx, cy, r]) => s + opacite(Math.hypot(x - cx, y - cy) / r), 0),
      );
  assert.ok(pire <= 1, `somme des opacités ${pire}`);
  assert.ok(pire >= 0.6, `ombre assez marquée (${pire})`);
});

test('aucun chemin invalide en pleine nage', () => {
  const st = createSwim({ W: 390, H: 844, seed: 8 });
  for (let i = 0; i < 60 * 30; i++) stepSwim(st, 1 / 60, 390, 844);
  const P = K.koiPaths(st, spineOf(st), st.chain[N] - 150, st.chain[N + 1] - 150);
  assert.deepEqual(Object.keys(P).sort(), [
    'barbel',
    'body',
    'dorsal',
    'eye',
    'gill',
    'patch',
    'pec',
    'pel',
    'ray',
    'scale',
    'tail',
  ]);
  for (const [cle, d] of Object.entries(P)) {
    assert.ok(d.length > 0, `${cle} vide`);
    assert.doesNotMatch(d, /NaN|Infinity/, cle);
  }
});

test('aucun texte ne fait parler Koï à la première personne', () => {
  const src = walk('src')
    .map(f => readFileSync(ROOT + f, 'utf8'))
    .join('\n');
  for (const r of [/Koï est /, /Il me faut/, /je le vérifie/, /class="bubble"/, /class="mascot"/])
    assert.doesNotMatch(src, r);
});

test('plus de Daru dans le code ni dans les métadonnées', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const ROOT = new URL('../../', import.meta.url).pathname;
  const walk = d =>
    readdirSync(ROOT + d, { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? walk(d + '/' + e.name) : e.name.endsWith('.js') ? [d + '/' + e.name] : [],
    );
  const fichiers = [...walk('src'), 'index.html', 'manifest.webmanifest', 'styles.css'];
  assert.deepEqual(
    fichiers.filter(f => /Daru|second œil/.test(readFileSync(ROOT + f, 'utf8'))),
    [],
  );
});
