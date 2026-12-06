// Contraste des couleurs de la charte (variables de :root dans styles.css), en clair et en sombre.
// Tout texte doit tenir 4,5:1 (WCAG 2, niveau AA) sur le fond où il est posé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const css = readFileSync(new URL('../../styles.css', import.meta.url), 'utf8');
const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
/** { nom: [clair, sombre] } pour chaque variable de couleur écrite en hexadécimal. */
const vars = {};
for (const [, nom, val] of root.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
  const ld = val.match(/^light-dark\(\s*(#[0-9a-f]{3,8})\s*,\s*(#[0-9a-f]{3,8})\s*\)$/i);
  if (ld) vars[nom] = [ld[1], ld[2]];
  else if (/^#[0-9a-f]{3,6}$/i.test(val.trim())) vars[nom] = [val.trim(), val.trim()];
}
const lum = hex => {
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  const [r, g, b] = [0, 2, 4].map(i => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const COUPLES = [
  ['ink', 'bg'],
  ['ink', 'card'],
  ['ink', 'sand'],
  ['mut', 'bg'],
  ['mut', 'card'],
  ['ac-ink', 'bg'],
  ['on-ac', 'ac'],
  ['on-bad', 'bad'],
  ['sage-ink', 'bg'],
  ['gold-ink', 'bg'],
  ['ok', 'card'],
  ['bad', 'card'],
];
for (const [t, f] of COUPLES)
  test(`contraste ${t} sur ${f} ≥ 4,5 en clair et en sombre`, () => {
    assert.ok(vars[t] && vars[f], `variables --${t} et --${f} définies dans :root`);
    for (const [i, theme] of ['clair', 'sombre'].entries()) {
      const r = ratio(vars[t][i], vars[f][i]);
      assert.ok(r >= 4.5, `${theme} : ${vars[t][i]} sur ${vars[f][i]} = ${r.toFixed(2)}`);
    }
  });

/** Couleur opaque d'un voile #rrggbbaa posé sur une couleur #rrggbb. */
const sur = (voile, fond) => {
  const a = parseInt(voile.slice(7, 9), 16) / 255;
  const c = i => Math.round(parseInt(voile.slice(i, i + 2), 16) * a + parseInt(fond.slice(i, i + 2), 16) * (1 - a));
  return '#' + [1, 3, 5].map(i => c(i).toString(16).padStart(2, '0')).join('');
};
/** Les textes posés sur le voile du contenu, au-dessus d'une couleur de Koï `sous`, tiennent 4,5:1 (thème i). */
const lisibleSurVoile = (sous, i, theme, quoi) => {
  for (const t of ['ink', 'mut', 'ac-ink']) {
    const fond = sur(vars['pond-veil'][i], sous),
      r = ratio(vars[t][i], fond);
    assert.ok(r >= 4.5, `${theme}, ${quoi} : --${t} sur ${fond} = ${r.toFixed(2)}`);
  }
};
for (const f of ['pond-body', 'pond-fin', 'pond-patch', 'pond-line', 'pond-eye'])
  test(`textes lisibles quand Koï (${f}) passe sous le voile du contenu`, () => {
    assert.ok(vars[f], `variable --${f} définie dans :root`);
    for (const [i, theme] of ['clair', 'sombre'].entries()) lisibleSurVoile(vars[f][i], i, theme, f);
  });

test('ombre de Koï sous le voile', () => {
  assert.ok(vars['pond-shadow'], 'variable --pond-shadow définie dans :root');
  for (const [i, theme] of ['clair', 'sombre'].entries())
    lisibleSurVoile(sur(vars['pond-shadow'][i], vars.bg[i]), i, theme, 'ombre sur le fond');
});

test('écailles de Koï sous le voile', () => {
  assert.ok(vars['pond-scale'], 'variable --pond-scale définie dans :root');
  for (const [i, theme] of ['clair', 'sombre'].entries())
    for (const f of ['pond-body', 'pond-patch'])
      lisibleSurVoile(sur(vars['pond-scale'][i], vars[f][i]), i, theme, `écailles sur ${f}`);
});

test('plus aucune trace de l’ancienne charte', () => {
  const ROOT = new URL('../../', import.meta.url).pathname;
  const fichiers = ['styles.css', 'index.html', 'confidentialite.html', 'manifest.webmanifest'];
  const walk = d =>
    readdirSync(ROOT + d, { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? walk(d + '/' + e.name) : e.name.endsWith('.js') ? [d + '/' + e.name] : [],
    );
  fichiers.push(...walk('src'));
  const ANCIEN =
    /Zen Maru Gothic|Outfit|#e3402a|#1d1b20|#f2b33d|#fbfaf8|#f7f5ef|#1b1a17|#c64b3c|Zen Old Mincho|f-title/i;
  const restes = fichiers.filter(f => ANCIEN.test(readFileSync(ROOT + f, 'utf8')));
  assert.deepEqual(restes, []);
});

test('les couleurs du navigateur et de l’icône sont l’eau du bassin', () => {
  const ROOT = new URL('../../', import.meta.url).pathname;
  const lire = f => readFileSync(ROOT + f, 'utf8');
  const [clair, sombre] = vars.bg;
  for (const f of ['index.html', 'confidentialite.html']) {
    assert.match(
      lire(f),
      new RegExp(`theme-color" content="${clair}" media="\\(prefers-color-scheme: light\\)"`, 'i'),
      f,
    );
    assert.match(
      lire(f),
      new RegExp(`theme-color" content="${sombre}" media="\\(prefers-color-scheme: dark\\)"`, 'i'),
      f,
    );
  }
  const m = JSON.parse(lire('manifest.webmanifest'));
  assert.equal(m.theme_color.toLowerCase(), clair);
  assert.equal(m.background_color.toLowerCase(), clair);
  assert.match(lire('confidentialite.html'), new RegExp(`--bg:light-dark\\(${clair},${sombre}\\)`, 'i'));
  const svg = lire('icons/icon.svg');
  assert.match(svg, new RegExp(`<rect[^>]*fill="${clair}"`, 'i'), 'fond de l’icône');
  // logo « La plaque de nuit » (docs/logo/guide.md) : plaque d'eau de nuit, Koï blanche, taches kohaku
  assert.match(svg, /<circle cx="128" cy="128" r="127" fill="#102220"\/>/i, 'plaque d’eau de nuit');
  assert.match(svg, /<g fill="#ffffff"/i, 'Koï blanche sur la plaque');
  assert.match(svg, /fill="#e0664a"/i, 'taches kohaku');
  assert.ok(!/#c4412b/i.test(svg), 'plus de rond rouge dans l’icône');
});

test('plus de scène sombre : ni variables --st-*, ni zone de dessin .pad.dark', () => {
  const css = readFileSync(new URL('../../styles.css', import.meta.url), 'utf8');
  assert.ok(!css.includes('--st-'), 'variables --st-* encore présentes');
  assert.ok(!css.includes('.pad.dark'), 'règle .pad.dark encore présente');
});
