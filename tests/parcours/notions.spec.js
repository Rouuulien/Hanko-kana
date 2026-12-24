// Leçons de notions (petit っ, particules, voyelles longues, trait ー) : Parcours, fiches, quiz de mots.
import { test, expect } from '../helpers/hanko.js';
import { REAL, ouvrir } from './_commun.js';

/** Vraie sauvegarde avec toutes les leçons jusqu'à `jusqua` (exclue) faites, dans l'ordre du Parcours. */
async function avant(hanko, jusqua) {
  const page = (await hanko.open({ state: REAL })).page;
  await hanko.run((H, id) => {
    const all = H.UNITS.flatMap(u => u.lessons),
      n = all.findIndex(l => l.id === id);
    H.S.done = Object.fromEntries(all.slice(0, n).map(l => [l.id, true]));
    for (const l of all.slice(0, n)) for (const c of l.items) H.S.learned[c] ||= { box: 2, due: Date.now() + 864e5 };
    H.saveLocal();
  }, jusqua);
  await page.reload();
  await page.waitForFunction(() => !!globalThis.__hanko);
  return page;
}

test('Parcours : unité « lire des mots » sans tampon, leçon du jour avec son glyphe', async ({ hanko }) => {
  const page = await avant(hanko, 'h-sokuon');
  await hanko.run(H => {
    H.S.scenes['d-merci'] = { n: 1, at: 1 }; // la scène posée après les combinaisons, déjà jouée
    H.render();
  });
  await expect(page.locator('.hero h1')).toHaveText('Le petit っ');
  await expect(page.locator('.hero')).toContainText('っ');
  await ouvrir(page, 'path');
  const u = page.locator('.unit', { has: page.locator('h3', { hasText: 'Hiragana · lire des mots' }) });
  await expect(u.locator('.stp .sk')).toHaveText(['っ', 'は', 'う']);
  await expect(u.locator('[data-act="test"]')).toHaveCount(0);
  const k4 = page.locator('.unit', { has: page.locator('h3', { hasText: 'Katakana · sons étrangers' }) });
  await expect(k4.locator('.stp .sk').last()).toHaveText('試');
  await expect(k4.locator('[data-id="k-bar"] .sk')).toHaveText('ー');
});

/** Répond à la question courante (juste, ou avec la lecture `faux`), sans toucher Continuer. */
async function repondreMot(hanko, faux) {
  const page = hanko.page;
  const Q = await hanko.run(H => {
    const Q = H.ses.queue[H.ses.i];
    return { c: Q.c, type: Q.type, o: Q.o, r: Q.type === 'wear' ? '' : H.WORDS.find(w => w.j === Q.c).r };
  });
  // « Quel mot entends-tu ? » (écoute) : le bon choix est le mot lui-même
  const v = faux ?? (Q.type === 'wear' ? Q.c : Q.type === 'wtype' ? Q.r : Q.r.replace(/\s/g, ''));
  if (Q.type === 'wtype') {
    await page.locator('#ti').fill(v);
    await page.locator('#ti').press('Enter');
  } else await page.locator(`.opts [data-i="${Q.o.indexOf(v)}"]`).click();
  return Q;
}

test('leçon h-sokuon : fiches, puis quiz de mots ; une faute revient ; leçon faite sans kana ajouté', async ({
  hanko,
}) => {
  const page = await avant(hanko, 'h-sokuon');
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  const appris = await hanko.run(H => JSON.stringify(H.S.learned));
  await page.locator('.hero [data-act="lesson"]').click();
  // fiches : explication et exemples, une pastille par fiche (la dernière, « À l'oreille » : tests/parcours/ecoute.spec.js)
  await expect(page.locator('.qcap')).toHaveText('Le petit っ');
  await expect(page.locator('.dots i')).toHaveCount(4);
  await expect(page.locator('.notion')).toContainText('courte pause');
  await expect(page.locator('.notion .nex')).toHaveCount(2);
  await expect(page.locator('.notion .nex').first()).toContainText('kitte');
  await page.locator('[data-act="cnext"]').click();
  await page.locator('[data-act="cnext"]').click();
  await page.locator('[data-act="cnext"]').click();
  await page.locator('[data-act="go"]').click();
  // quiz : « Comment se lit ce mot ? », 4 lectures
  await expect(page.locator('.ask')).toHaveText('Comment se lit ce mot ?');
  await expect(page.locator('.opts .opt')).toHaveCount(4);
  // première question : faute volontaire
  const Q = await hanko.run(H => H.ses.queue[H.ses.i]);
  const bon = await hanko.run(H => H.WORDS.find(w => w.j === H.ses.queue[H.ses.i].c).r);
  await repondreMot(
    hanko,
    Q.o.find(x => x !== bon.replace(/\s/g, '')),
  );
  await expect(page.locator('.fb .note')).toContainText(`Réponse : ${Q.c} = ${bon}`);
  expect(await hanko.run(H => H.ses.queue.at(-1))).toMatchObject({ c: Q.c, type: 'w2r', retry: true });
  await page.locator('#nb').click();
  for (let i = 0; i < 40 && (await hanko.run(H => H.view)) === 'quiz'; i++) {
    await repondreMot(hanko);
    await page.locator('#nb').click();
  }
  await expect(page.locator('.gres .lead')).not.toContainText('Ces kana');
  await expect(page.locator('.gmiss')).toContainText(Q.c);
  await expect(page.locator('.gmiss')).toContainText(bon.replace(/\s/g, ''));
  const s = await hanko.stored();
  expect(s.done['h-sokuon']).toBe(true);
  expect(JSON.stringify(s.learned)).toBe(appris);
  expect(erreurs).toEqual([]);
});

test('lecture tapée d’un mot à particule : « watashiwa » accepté', async ({ hanko }) => {
  const page = await avant(hanko, 'h-part');
  await page.locator('.hero [data-act="lesson"]').click();
  await page.locator('[data-act="go"]').first().click();
  await hanko.run(H => {
    H.ses.queue[H.ses.i] = { c: 'わたしは', type: 'wtype' };
    H.render();
  });
  await expect(page.locator('.ask')).toHaveText('Écris sa lecture');
  await expect(page.locator('#ti')).toBeFocused();
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  await page.keyboard.press('1'); // le chiffre s'écrit dans le champ, sans répondre à un choix
  expect(erreurs).toEqual([]);
  await page.locator('#ti').fill('watashiwa');
  await page.locator('#ti').press('Enter');
  await expect(page.locator('.fb')).toHaveClass(/ok/);
});

test('après une leçon de notion, les révisions ne notent aucun mot (seulement deux questions d’écoute à la fin)', async ({
  hanko,
}) => {
  const page = await avant(hanko, 'h-part');
  await hanko.run(H => {
    H.S.done['h-part'] = true;
    for (const c in H.S.learned) H.S.learned[c].due = 0;
    H.saveLocal();
  });
  await page.reload();
  await page.waitForFunction(() => !!globalThis.__hanko);
  await page.locator('[data-act="review"]').first().click();
  const q = await hanko.run(H => H.ses.queue.map(q => ({ kana: !!H.ITEMS[q.c], type: q.type })));
  expect(q.slice(0, -2).every(x => x.kana)).toBe(true);
  expect(q.slice(-2).map(x => x.type)).toEqual(['wear', 'wear']);
});
