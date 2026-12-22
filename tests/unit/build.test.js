// Construction du site publié (scripts/build.mjs) : contenu, liste hors ligne, version du cache.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, PUBLISHED } from '../../scripts/build.mjs';
import { buildClaude } from '../../scripts/build-claude.mjs';
import { buildNatif } from '../../scripts/build-natif.mjs';

const ROOT = new URL('../../', import.meta.url).pathname;
const copie = () => {
  const d = mkdtempSync(join(tmpdir(), 'hanko-'));
  for (const f of [...PUBLISHED, 'sw.js']) cpSync(join(ROOT, f), join(d, f), { recursive: true });
  return d;
};
const walk = d =>
  readdirSync(d, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(join(d, e.name)).map(f => e.name + '/' + f) : [e.name],
  );

test('seuls les fichiers du site sont publiés ; tous les modules, styles et données sont gardés hors ligne', () => {
  const out = mkdtempSync(join(tmpdir(), 'hanko-dist-'));
  const { shell, assets } = build({ root: ROOT, out });
  const tout = [...shell, ...assets];
  for (const f of ['tests', 'node_modules', 'package.json', 'scripts', 'CLAUDE.md', 'README.md', 'supabase'])
    assert.equal(existsSync(join(out, f)), false, f);
  assert.ok(existsSync(join(out, 'data/KANJIVG-LICENSE.txt')), 'licence KanjiVG publiée');
  assert.ok(existsSync(join(out, 'fonts/OFL.txt')), 'licence des polices publiée');
  const site = walk(join(ROOT, 'src')).map(f => './src/' + f);
  for (const f of [
    ...site,
    './',
    './index.html',
    './styles.css',
    './data/kana-strokes.json',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './fonts/Inter.woff2',
    './fonts/NotoSansJP.woff2',
    './fonts/KleeOne-400.woff2',
    './audio/3042.mp3',
  ])
    assert.ok(tout.includes(f), f);
  assert.deepEqual(
    tout.filter(f => /ZenOldMincho/i.test(f)),
    [],
  );
  assert.ok(!tout.some(f => /\.(md|txt)$/.test(f)));
  assert.ok(existsSync(join(out, 'audio/README.md')), 'crédits des sons publiés');
  assert.ok(PUBLISHED.includes('audio'));
  const sw = readFileSync(join(out, 'sw.js'), 'utf8');
  assert.match(sw, /const V = 'hanko-[0-9a-f]{10}';/);
  assert.ok(sw.includes(`const SHELL = ${JSON.stringify(shell)};`));
  assert.ok(sw.includes(`const ASSETS = ${JSON.stringify(assets)};`));
});

test('sons, polices et icônes : un cache à part, qui ne change pas quand seul le code change', () => {
  const a = copie(),
    b = copie();
  const A = build({ root: a, out: join(a, 'dist') });
  for (const f of ['./audio/3042.mp3', './fonts/NotoSansJP.woff2', './icons/icon-192.png']) {
    assert.ok(A.assets.includes(f), f);
    assert.ok(!A.shell.includes(f), f);
  }
  assert.match(readFileSync(join(a, 'dist/sw.js'), 'utf8'), /const A = 'hanko-assets-[0-9a-f]{10}';/);
  writeFileSync(join(b, 'styles.css'), readFileSync(join(b, 'styles.css'), 'utf8') + '\n/* retouche */\n');
  const B = build({ root: b, out: join(b, 'dist') });
  assert.notEqual(B.V, A.V);
  assert.equal(B.A, A.A);
  writeFileSync(join(b, 'audio/3042.mp3'), Buffer.concat([readFileSync(join(b, 'audio/3042.mp3')), Buffer.from([0])]));
  assert.notEqual(build({ root: b, out: join(b, 'dist') }).A, A.A);
});

test('version du cache : identique si rien ne change, différente dès qu’un fichier publié change', () => {
  const a = copie(),
    b = copie();
  const v1 = build({ root: a, out: join(a, 'dist') }).V,
    v2 = build({ root: b, out: join(b, 'dist') }).V;
  assert.equal(v1, v2);
  writeFileSync(join(b, 'styles.css'), readFileSync(join(b, 'styles.css'), 'utf8') + '\n/* retouche */\n');
  assert.notEqual(build({ root: b, out: join(b, 'dist') }).V, v1);
});

test('sw.js sans emplacement pour la version : la construction échoue au lieu de publier un cache figé', () => {
  const d = copie();
  writeFileSync(
    join(d, 'sw.js'),
    readFileSync(join(d, 'sw.js'), 'utf8').replace("const V = 'hanko-dev';", "const VERSION = 'x';"),
  );
  assert.throws(() => build({ root: d, out: join(d, 'dist') }), /version/);
});

test('CI : l’image Playwright a la même version que @playwright/test (sinon navigateurs introuvables)', () => {
  const v = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).devDependencies['@playwright/test'];
  for (const w of ['test.yml', 'deploy.yml']) {
    const y = readFileSync(join(ROOT, '.github/workflows', w), 'utf8');
    const tags = [...y.matchAll(/mcr\.microsoft\.com\/playwright:v([\d.]+)-/g)].map(m => m[1]);
    assert.ok(tags.length, `${w} : pas d’image Playwright`);
    for (const t of tags) assert.equal(t, v.replace(/^[~^]/, ''), `${w} : image v${t}, package.json ${v}`);
    assert.doesNotMatch(y, /playwright install/, `${w} : navigateurs déjà dans l’image`);
  }
});

test('version claude.ai : les sons sont des fichiers voisins', async () => {
  const out = mkdtempSync(join(tmpdir(), 'hanko-claude-'));
  await buildClaude({ root: ROOT, out });
  assert.ok(existsSync(join(out, 'audio/3042.mp3')));
  assert.ok(!existsSync(join(out, 'audio/README.md')));
});

test('appli iPhone : même jeu que le site, sans service worker, sans bibliothèque de connexion, sans serveur autorisé', () => {
  const out = mkdtempSync(join(tmpdir(), 'hanko-natif-'));
  buildNatif({ root: ROOT, out });
  for (const f of ['src/main.js', 'audio/3042.mp3', 'data/KANJIVG-LICENSE.txt', 'confidentialite.html'])
    assert.ok(existsSync(join(out, f)), f);
  for (const f of ['sw.js', 'vendor', 'manifest.webmanifest']) assert.equal(existsSync(join(out, f)), false, f);
  const html = readFileSync(join(out, 'index.html'), 'utf8');
  assert.match(html, /connect-src 'self';/);
  assert.doesNotMatch(html, /https?:\/\/|manifest|web-app/);
});
