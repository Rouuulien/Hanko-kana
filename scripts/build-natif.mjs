// Construit natif/www/ : le jeu embarqué dans l'appli iPhone (Capacitor, voir natif/README.md). Mêmes fichiers que le
// site, sans ce qui ne sert qu'à un navigateur : service worker, manifeste d'installation, bibliothèque de connexion.
// La politique de contenu n'autorise plus aucun serveur : l'appli ne peut rien envoyer ni recevoir.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLISHED } from './build.mjs';

/** Publiés sur le site, inutiles dans l'appli. */
const SITE_SEUL = ['vendor', 'manifest.webmanifest'];
const ROOT = fileURLToPath(new URL('..', import.meta.url));

export function buildNatif({ root = ROOT, out = join(root, 'natif/www') } = {}) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const f of PUBLISHED.filter(f => !SITE_SEUL.includes(f)))
    cpSync(join(root, f), join(out, f), { recursive: true });
  let html = readFileSync(join(out, 'index.html'), 'utf8');
  const swap = (re, to, what) => {
    if (!re.test(html)) throw new Error(`index.html : ${what} introuvable`);
    html = html.replace(re, to);
  };
  swap(/connect-src 'self' https:\/\/[^;]+;/, "connect-src 'self';", 'connect-src de la politique de contenu');
  swap(/<link rel="manifest"[^>]*>/, '', 'le manifeste');
  swap(
    /<meta name="apple-mobile-web-app-capable"[^>]*>(<meta name="(mobile|apple-mobile)-web-app[^>]*>)*/,
    '',
    'les balises de l’appli web',
  );
  writeFileSync(join(out, 'index.html'), html);
  return { out };
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url))
  console.log(`${relative(process.cwd(), buildNatif().out)} : jeu prêt pour l'appli iPhone`);
