// Fichiers audio (audio/) : un par son, chacun avec sa source, son auteur et sa licence.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { soundList } from '../../src/core/sound.js';

const AUDIO = new URL('../../audio/', import.meta.url);
const SRC = JSON.parse(readFileSync(new URL('sources.json', AUDIO), 'utf8'));

test('chaque son de la liste a son fichier et sa source', () => {
  for (const { key, file } of soundList()) {
    const s = SRC[key];
    assert.ok(s, key);
    assert.equal(s.file, file, key);
    assert.ok(existsSync(new URL(s.file, AUDIO)), s.file);
    assert.ok(s.author && s.licence, key);
    if (s.src === 'lingualibre') assert.match(s.url, /^https:\/\/commons\.wikimedia\.org\//);
  }
});

test('kana simples : Lingua Libre, Fukujinzuke', () => {
  for (const x of soundList().filter(x => x.kind === 'base'))
    assert.deepEqual([SRC[x.key].src, SRC[x.key].author], ['lingualibre', 'Fukujinzuke'], x.key);
});

test('aucun fichier audio orphelin', () => {
  const files = new Set(Object.values(SRC).map(s => s.file));
  for (const f of readdirSync(AUDIO).filter(f => f.endsWith('.mp3'))) assert.ok(files.has(f), f);
});

test('crédits : chaque auteur des sons est cité, KanjiVG aussi', async () => {
  const { CREDITS } = await import('../../src/data/credits.js');
  const who = CREDITS.map(c => c.who).join(' · ');
  for (const s of Object.values(SRC)) assert.ok(who.includes(s.author.replace(/ \(.*\)$/, '')), s.author);
  assert.ok(who.includes('KanjiVG'));
  for (const c of CREDITS) assert.match(c.url, /^https:\/\//);
});
