// Construit dist/ : exactement ce qui est publié sur GitHub Pages. Aucune compilation du code : les fichiers sont copiés
// tels quels. Seul sw.js est complété : fichiers gardés hors ligne et versions des caches, calculées à partir du contenu
// publié. Toute modification d'un fichier change donc la version, sans rien incrémenter à la main. Deux caches :
// le code et les données (SHELL, version V), et les fichiers lourds qui changent rarement (ASSETS, version A) ; une
// mise à jour du code seul ne fait donc pas re-télécharger les sons ni les polices.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Fichiers et dossiers publiés (le reste du dépôt — tests, outils, documentation — ne l'est pas). */
export const PUBLISHED = [
  'index.html',
  'styles.css',
  'confidentialite.html',
  'manifest.webmanifest',
  'src',
  'vendor',
  'data',
  'icons',
  'fonts',
  'audio',
];
/** Extensions gardées hors ligne (les licences et README publiés ne sont pas mis en cache). */
const OFFLINE = /\.(html|css|js|json|webmanifest|png|svg|woff2|mp3)$/;
/** Parmi eux, les fichiers lourds et stables (sons, polices, icônes) : cache à part. */
export const ASSET = /\.(mp3|woff2|png|svg)$/;

const walk = d =>
  readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));

export function build({ root = process.cwd(), out = join(root, 'dist') } = {}) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const f of PUBLISHED) cpSync(join(root, f), join(out, f), { recursive: true });
  const files = walk(out)
    .map(f => relative(out, f).split(sep).join('/'))
    .filter(f => OFFLINE.test(f))
    .sort();
  const template = readFileSync(join(root, 'sw.js'), 'utf8');
  const empreinte = (list, h = createHash('sha256')) => {
    for (const f of list) h.update('\0' + f + '\0').update(readFileSync(join(out, f)));
    return h.digest('hex').slice(0, 10);
  };
  const code = files.filter(f => !ASSET.test(f)),
    lourds = files.filter(f => ASSET.test(f));
  const shell = ['./', ...code.map(f => './' + f)],
    assets = lourds.map(f => './' + f);
  const V = 'hanko-' + empreinte(code, createHash('sha256').update(template)),
    A = 'hanko-assets-' + empreinte(lourds);
  let sw = template;
  const put = (re, v, what) => {
    if (!re.test(sw)) throw new Error(`sw.js : ${what} introuvable`);
    sw = sw.replace(re, v);
  };
  put(/const V = '[^']*';/, `const V = '${V}';`, 'la version (const V)');
  put(/const A = '[^']*';/, `const A = '${A}';`, 'la version des fichiers lourds (const A)');
  put(/const SHELL = \[[\s\S]*?\];/, `const SHELL = ${JSON.stringify(shell)};`, 'la liste SHELL');
  put(/const ASSETS = \[[\s\S]*?\];/, `const ASSETS = ${JSON.stringify(assets)};`, 'la liste ASSETS');
  put(/const ASSET = \/.*\/;/, `const ASSET = ${ASSET};`, 'le motif ASSET');
  writeFileSync(join(out, 'sw.js'), sw);
  return { V, A, shell, assets, out };
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const { V, A, shell, assets, out } = build({ out: process.argv[2] ? resolve(process.argv[2]) : undefined });
  console.log(
    `${relative(process.cwd(), out) || '.'} : ${shell.length + assets.length} fichiers hors ligne, caches ${V} et ${A}`,
  );
}
