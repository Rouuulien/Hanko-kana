// Typographie (docs/superpowers/specs/2026-12-06-bassin-identite-design.md) : chaque texte de styles.css prend un
// jeton de l'échelle de la planche de Julien (--t-*), sauf les grands affichages (tests/helpers/typo.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { GRANDS } from '../helpers/typo.js';

const ROOT = new URL('../../', import.meta.url).pathname;

/** Règles de styles.css : { sel: [sélecteurs], decls: [[propriété, valeur]] } ; blocs @media compris. */
function regles(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const pile = [];
  let buf = '';
  for (const ch of css) {
    if (ch === '{') {
      pile.push(buf.trim());
      buf = '';
    } else if (ch === '}') {
      const sel = pile.pop() ?? '';
      if (!sel.startsWith('@') && buf.trim())
        out.push({
          sel: sel.split(',').map(s => s.trim().replace(/\s+/g, ' ')),
          decls: buf
            .split(';')
            .map(d => d.trim())
            .filter(d => d.includes(':'))
            .map(d => [
              d.slice(0, d.indexOf(':')).trim(),
              d
                .slice(d.indexOf(':') + 1)
                .replace(/\s+/g, ' ')
                .trim(),
            ]),
        });
      buf = '';
    } else buf += ch;
  }
  return out;
}
const CSS = regles(readFileSync(join(ROOT, 'styles.css'), 'utf8'));
const decl = (sel, prop) => CSS.find(r => r.sel.length === 1 && r.sel[0] === sel)?.decls.find(([p]) => p === prop)?.[1];

test('les jetons de l’échelle suivent la planche', () => {
  const ATTENDU = {
    '--f-ui': "'Inter', 'Noto Sans JP', system-ui, sans-serif",
    '--f-jp': "'Noto Sans JP', system-ui, sans-serif",
    '--f-kana': "'Klee One', 'Hiragino Maru Gothic ProN', sans-serif",
    '--t-h1': '600 1.5rem/2rem var(--f-ui)',
    '--t-h2': '600 1.125rem/1.5rem var(--f-ui)',
    '--t-body': '400 1rem/1.5rem var(--f-ui)',
    '--t-label': '500 0.875rem/1.25rem var(--f-ui)',
    '--t-sec': '400 0.875rem/1.25rem var(--f-ui)',
    '--t-small': '400 0.75rem/1rem var(--f-ui)',
    '--t-jp': '400 1.5rem/2rem var(--f-jp)',
    '--t-brand': '600 1.25rem/1 var(--f-ui)',
    '--ls-h1': '-0.021em',
    '--ls-h2': '-0.028em',
    '--ls-label': '0.018em',
    '--ls-small': '0.021em',
  };
  for (const [k, v] of Object.entries(ATTENDU)) assert.equal(decl(':root', k), v, k);
});

test('chaque taille de texte vient de l’échelle, sauf les grands affichages', () => {
  const grands = new Set(GRANDS);
  const hors = [];
  for (const r of CSS) {
    if (r.sel.includes(':root')) continue;
    for (const [p, v] of r.decls)
      if ((p === 'font' || p === 'font-size') && v !== 'inherit' && !/^var\(--t-[a-z0-9]+\)$/.test(v))
        if (!r.sel.every(s => grands.has(s))) hors.push(`${r.sel.join(', ')} : ${p}: ${v}`);
  }
  assert.deepEqual(hors, []);
});

test('le japonais courant est en Noto Sans JP', () => {
  assert.equal(decl("[lang='ja']", 'font-family'), 'var(--f-jp)');
});

test('aucun style en ligne n’écrit une taille de texte en px', () => {
  const walk = d =>
    readdirSync(d, { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.js') ? [join(d, e.name)] : [],
    );
  const fautifs = walk(join(ROOT, 'src')).filter(f => /font-size:\s*\d+(\.\d+)?px/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(fautifs, []);
});

test('plus de capitales espacées : on écrit comme « Leçon du jour »', () => {
  const hors = CSS.filter(r => r.decls.some(([p, v]) => p === 'text-transform' && v === 'uppercase')).map(r =>
    r.sel.join(', '),
  );
  assert.deepEqual(hors, []);
});
