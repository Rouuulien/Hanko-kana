// Espaces insécables de la typographie française, posées à l'affichage (src/util.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insecables } from '../../src/util.js';

const N = '\u00a0';

test('insecables : guillemets, ponctuation double et pourcentages ne passent jamais à la ligne seuls', () => {
  assert.equal(insecables('<p>« école » : 80 % !</p>'), `<p>«${N}école${N}»${N}: 80${N}%${N}!</p>`);
  assert.equal(insecables('<b>Et toi ?</b> Oui ; non'), `<b>Et toi${N}?</b> Oui${N}; non`);
  assert.equal(insecables('avant « a »<i>« b »</i>'), `avant «${N}a${N}»<i>«${N}b${N}»</i>`);
});

test('insecables : attributs et champs de texte (code de secours) intacts', () => {
  const h = '<p style="a : b" title="x ?">ok</p><textarea id="exp" readonly>{"t":"a : b !"}</textarea>';
  assert.equal(insecables(h), h);
  assert.equal(insecables('<span lang="ja">なに？</span> 1 / 2'), '<span lang="ja">なに？</span> 1 / 2');
});
