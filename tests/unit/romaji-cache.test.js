import { test } from 'node:test';
import assert from 'node:assert/strict';
import { S, fresh, replaceState } from '../../src/core/state.js';
import { hideRomaji } from '../../src/core/reading.js';
import { grade } from '../../src/core/srs.js';

const avec = boxes => {
  replaceState(fresh());
  for (const [c, box] of Object.entries(boxes)) S.learned[c] = { box, due: 0 };
};

test('kana : romaji caché à partir du niveau 3', () => {
  avec({ か: 3, き: 2 });
  assert.equal(hideRomaji(['か']), true);
  assert.equal(hideRomaji(['き']), false);
  assert.equal(hideRomaji(['く']), false, 'kana non appris');
});

test('mot : caché seulement si tous ses kana sont bien sus', () => {
  avec({ あ: 4, か: 3 });
  assert.equal(hideRomaji(['あ', 'か']), true);
  avec({ あ: 4, か: 2 });
  assert.equal(hideRomaji(['あ', 'か']), false);
  assert.equal(hideRomaji([]), false);
});

test('réglage « Toujours afficher le romaji » : rien n’est caché', () => {
  avec({ か: 6 });
  S.romaji = true;
  assert.equal(hideRomaji(['か']), false);
});

test('une erreur en révision fait revenir le romaji', () => {
  avec({ か: 3 });
  grade('か', false);
  assert.equal(hideRomaji(['か']), false);
});
