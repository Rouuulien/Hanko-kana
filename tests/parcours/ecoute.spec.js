// Écoute (docs/superpowers/specs/2026-12-07-ecoute-design.md) : fiche « À l'oreille » des leçons de notion,
// « Quel mot entends-tu ? » à la fin de ces leçons et des révisions, réponse « Écoute la différence ».
import { test, expect } from '../helpers/hanko.js';
import { REAL } from './_commun.js';

const F_OTTO = 'audio/7e-304a-3063-3068.mp3'; // ~おっと
const F_OTO = 'audio/7e-304a-3068.mp3'; // ~おと

/** Vraie sauvegarde, leçons faites jusqu'à `jusqua` (exclue) ; sons joués notés dans `__joue`, voix dans `__dit`. */
async function avant(hanko, jusqua, { voix = false, ear = true } = {}) {
  await hanko.page.addInitScript(v => {
    window.__joue = [];
    window.__dit = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.__joue.push(this.__url);
      return start.apply(this, a);
    };
    const SS = Object.getPrototypeOf(speechSynthesis);
    SS.getVoices = () => (v ? [{ lang: 'ja-JP', name: 'Test' }] : []);
    SS.speak = u => window.__dit.push(u.text);
    SS.cancel = () => {};
    window.SpeechSynthesisUtterance = function (text) {
      this.text = text;
    };
  }, voix);
  const page = (await hanko.open({ state: REAL })).page;
  await hanko.run(
    (H, [id, ear]) => {
      const all = H.UNITS.flatMap(u => u.lessons),
        n = all.findIndex(l => l.id === id);
      H.S.done = Object.fromEntries(all.slice(0, n).map(l => [l.id, true]));
      for (const l of all.slice(0, n)) for (const c of l.items) H.S.learned[c] ||= { box: 2, due: Date.now() + 864e5 };
      H.S.ear = ear;
      H.saveLocal();
    },
    [jusqua, ear],
  );
  await page.reload();
  await page.waitForFunction(() => !!globalThis.__hanko);
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  return {
    page,
    erreurs,
    joue: () => page.evaluate(() => window.__joue),
    dit: () => page.evaluate(() => window.__dit),
  };
}

/** Pose la question courante du quiz et l'affiche. */
const poser = (hanko, Q) =>
  hanko.run((H, Q) => {
    H.ses.queue[H.ses.i] = Q;
    H.render();
  }, Q);

test('leçon « Le petit っ » : fiche « À l’oreille » en dernier, puis 3 questions « Quel mot entends-tu ? »', async ({
  hanko,
}) => {
  const { page, erreurs, joue } = await avant(hanko, 'h-sokuon');
  await page.locator('.hero [data-act="lesson"]').click();
  await expect(page.locator('.dots i')).toHaveCount(4);
  for (let i = 0; i < 3; i++) await page.locator('[data-act="cnext"]').click();
  await expect(page.locator('.notion')).toContainText('À l’oreille');
  await expect(page.locator('.notion .nex')).toHaveCount(2);
  await expect(page.locator('.notion .nex').nth(1)).toContainText('mari');
  await page.locator('.notion .nex').nth(1).click();
  await expect.poll(joue).toContain(F_OTTO);
  await page.locator('[data-act="go"]').click();
  const fin = await hanko.run(H => H.ses.queue.slice(-3));
  expect(fin.map(q => q.type)).toEqual(['wear', 'wear', 'wear']);
  const paires = await hanko.run(H => H.ecoute.wearQueue('h-sokuon', 9).length);
  expect(paires).toBe(4);
  expect(new Set(fin.map(q => [q.c, q.foe].sort().join('|'))).size).toBe(3);
  await hanko.run(H => {
    H.ses.i = H.ses.queue.length - 3;
    H.render();
  });
  await expect(page.locator('.ask')).toHaveText('Quel mot entends-tu ?');
  await expect(page.locator('.opt')).toHaveCount(2);
  await expect(page.locator('.ear')).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('réglage Exercices d’écoute coupé : ni fiche ni question de mot', async ({ hanko }) => {
  const { page } = await avant(hanko, 'h-sokuon', { ear: false });
  await page.locator('.hero [data-act="lesson"]').click();
  await expect(page.locator('.dots i')).toHaveCount(3);
  await page.locator('[data-act="go"]').first().click();
  expect(await hanko.run(H => H.ses.queue.filter(q => q.type === 'wear').length)).toBe(0);
});

test('question de mot ratée : earMix noté, « Écoute la différence », reprise de la même paire avec le son relu', async ({
  hanko,
}) => {
  const { page, erreurs, joue } = await avant(hanko, 'h-sokuon');
  await page.locator('.hero [data-act="lesson"]').click();
  await page.locator('[data-act="go"]').first().click();
  await poser(hanko, { c: 'おっと', foe: 'おと', type: 'wear', o: ['おと', 'おっと'] });
  await expect.poll(joue).toContain(F_OTTO);
  await page.locator('.opt[data-i="0"]').click();
  const fb = page.locator('.fb');
  await expect(fb).toHaveClass(/\bbad\b/);
  await expect(fb).toContainText('Tu as entendu おっと, « mari ».');
  await expect(fb).toContainText('Écoute la différence');
  await expect(fb.locator('.ecoute')).toHaveCount(2);
  await expect(fb.locator('.ecoute').nth(0)).toContainText('mari');
  await expect(fb.locator('.ecoute').nth(1)).toContainText('son, bruit');
  await expect(fb).toContainText('un petit silence');
  await fb.locator('.ecoute').nth(1).click();
  await expect.poll(joue).toContain(F_OTO);
  expect(await hanko.run(H => H.S.earMix['おっと|おと'].n)).toBe(1);
  expect(await hanko.run(H => H.S.mix)).toEqual({});
  const reprise = await hanko.run(H => H.ses.queue.at(-1));
  expect(reprise).toEqual({ c: 'おっと', foe: 'おと', type: 'wear', o: ['おと', 'おっと'], retry: true });
  const avantReprise = (await joue()).filter(u => u === F_OTTO).length;
  await page.locator('#nb').click();
  await hanko.run(H => {
    H.ses.i = H.ses.queue.length - 1;
    H.render();
  });
  await expect(page.locator('.opt')).toHaveText([/おと/, /おっと/]);
  await expect.poll(async () => (await joue()).filter(u => u === F_OTTO).length).toBe(avantReprise + 1);
  expect(erreurs).toEqual([]);
});

test('résultats : un mot de paire raté apparaît dans « À retravailler » avec son sens', async ({ hanko }) => {
  const { page, erreurs } = await avant(hanko, 'h-sokuon');
  await page.locator('.hero [data-act="lesson"]').click();
  await page.locator('[data-act="go"]').first().click();
  await hanko.run(H => {
    H.ses.queue = [{ c: 'おっと', foe: 'おと', type: 'wear', o: ['おと', 'おっと'] }];
    H.ses.i = 0;
    H.render();
  });
  await page.locator('.opt[data-i="0"]').click();
  await page.locator('#nb').click();
  await page.locator('.opt[data-i="1"]').click();
  await page.locator('#nb').click();
  const mk = page.locator('.mk[data-t="~おっと"]');
  await expect(mk).toContainText('おっと');
  await expect(mk).toContainText('mari');
  expect(erreurs).toEqual([]);
});

test('révisions : deux questions de mots en fin de séance ; aucun mot dans S.learned ensuite', async ({ hanko }) => {
  const { page, erreurs } = await avant(hanko, 'h-part'); // « Le petit っ » faite
  await hanko.run(H => {
    for (const c of Object.keys(H.S.learned)) H.S.learned[c].due = 0;
    H.saveLocal();
  });
  await page.reload();
  await page.waitForFunction(() => !!globalThis.__hanko);
  await page.locator('[data-act="review"]').first().click();
  const fin = await hanko.run(H => H.ses.queue.slice(-2));
  expect(fin.map(q => q.type)).toEqual(['wear', 'wear']);
  await hanko.run(H => {
    H.ses.i = H.ses.queue.length - 2;
    H.render();
  });
  for (const juste of [true, false]) {
    const Q = await hanko.run(H => H.ses.queue[H.ses.i]);
    const i = Q.o.indexOf(Q.c);
    await page.locator(`.opt[data-i="${juste ? i : 1 - i}"]`).click();
    await page.locator('#nb').click();
  }
  const S = await hanko.run(H => ({ learned: Object.keys(H.S.learned), ITEMS: Object.keys(H.ITEMS) }));
  expect(S.learned.filter(c => !S.ITEMS.includes(c))).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('son de secours : un mot de paire sans fichier est dit par la voix de l’appareil, sans « ~ »', async ({
  hanko,
}) => {
  await hanko.page.route('**/audio/**', r => r.fulfill({ status: 404, body: '' }));
  const { dit } = await avant(hanko, 'h-sokuon', { voix: true });
  await hanko.run(H => H.say('~おっと'));
  await expect.poll(dit).toEqual(['おっと']);
});
