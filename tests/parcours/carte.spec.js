// Carte d'un kana : un appui long sur une case du Tableau la sort de la case ; elle se retourne et se feuillette.
import { test, expect } from '../helpers/hanko.js';
import { REAL } from './_commun.js';

/** Ouvre le Tableau (か est en boîte 3 dans la vraie sauvegarde : son romaji est caché). */
async function tableau(hanko, state = REAL) {
  const page = (await hanko.open({ state })).page;
  await page.locator('.tabbar [data-act="page"][data-id="sheet"]').click();
  return page;
}
/** Appui long à la souris sur la case d'un kana (600 ms, au-delà des 450 ms du geste). */
async function appuiLong(page, c) {
  await page.locator(`.cell[data-t="${c}"]`).scrollIntoViewIfNeeded();
  const b = await page.locator(`.cell[data-t="${c}"]`).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(600);
  await page.mouse.up();
}
/** Termine tout de suite les animations en cours (vol, retournement, voile). */
const finir = page => page.evaluate(() => document.getAnimations().forEach(a => a.finish()));
const carte = page => page.locator('.kc');

test('appui long : la carte sort de la case, deux pages, « Le kana » d’abord', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  await expect(page.getByRole('dialog', { name: 'Carte de か' })).toBeVisible();
  await expect(page.locator('.cell[data-t="か"]')).toHaveClass(/\bout\b/);
  await expect(carte(page).locator('.kc-pg')).toHaveCount(2);
  await expect(carte(page).locator('.kc-pager button.on')).toHaveText('Le kana');
  await expect(carte(page).locator('.kc-top b')).toContainText(/niveau 3 sur 6/i);
});

test('le grand modèle de la carte garde les numéros des traits', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  await expect(carte(page).locator('.model text').first()).toBeVisible();
});

test('relâcher après l’ouverture : ni son ni lecture montrée sur la case', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  await expect(carte(page)).toBeVisible();
  await expect(page.locator('.cell small.peek')).toHaveCount(0);
});

test('toucher simple : la lecture comme avant, pas de carte', async ({ hanko }) => {
  const page = await tableau(hanko);
  await page.locator('.cell[data-t="か"]').click();
  await expect(page.locator('.cell[data-t="か"] small')).toBeVisible();
  await page.waitForTimeout(600);
  await expect(carte(page)).toHaveCount(0);
});

test('doigt qui bouge (défilement) : rien ne s’ouvre, aucune carte laissée cachée', async ({ hanko }) => {
  const page = await tableau(hanko);
  const b = await page.locator('.cell[data-t="か"]').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(200);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 30, { steps: 3 });
  await page.waitForTimeout(600);
  await page.mouse.up();
  await expect(carte(page)).toHaveCount(0);
  await expect(page.locator('.veil')).toHaveCount(0);
});

test('glisser la barre du haut : un peu, la carte revient ; assez, elle se ferme', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  const t = await carte(page).locator('.kc-top b').boundingBox();
  await page.mouse.move(t.x + 5, t.y + 5);
  await page.mouse.down();
  await page.mouse.move(t.x + 5, t.y + 45, { steps: 5 });
  // la carte suit vraiment le doigt (WebKit sélectionnait le texte de la barre au lieu de glisser)
  expect(await carte(page).evaluate(e => e.style.transform)).toMatch(/translateY\((3\d|4\d)(\.\d+)?px\)/);
  await page.mouse.up();
  await finir(page);
  await expect(carte(page)).toBeVisible();
  expect(await carte(page).evaluate(e => e.style.transform)).toBe('');
  await page.mouse.move(t.x + 5, t.y + 5);
  await page.mouse.down();
  await page.mouse.move(t.x + 5, t.y + 160, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(100);
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
});

test('clic droit ouvre ; Échap ferme et rend le focus à la case', async ({ hanko }) => {
  const page = await tableau(hanko);
  await page.locator('.cell[data-t="か"]').click({ button: 'right' });
  await finir(page);
  await expect(carte(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
  await expect(page.locator('.veil')).toHaveCount(0);
  await expect(page.locator('.cell[data-t="か"]')).not.toHaveClass(/\bout\b/);
  expect(await page.evaluate(() => document.activeElement?.dataset?.t)).toBe('か');
});

test('la croix et un toucher à côté ferment la carte', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  await carte(page).getByRole('button', { name: 'Fermer' }).click();
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
  await appuiLong(page, 'き');
  await finir(page);
  await expect(carte(page)).toBeVisible();
  await page.mouse.click(5, 5);
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
});

test('Tableau réaffiché pendant que la carte est ouverte (synchro) : la carte reste, la case reste vide', async ({
  hanko,
}) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  await hanko.run(H => H.render());
  await expect(carte(page)).toBeVisible();
  await expect(page.locator('.cell[data-t="か"]')).toHaveClass(/\bout\b/);
  await page.keyboard.press('Escape');
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
  await expect(page.locator('.cell[data-t="か"]')).not.toHaveClass(/\bout\b/);
});

test('appuis rapprochés : jamais deux cartes ni deux voiles', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await hanko.run(H => H.openCard('き'));
  await expect(carte(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await appuiLong(page, 'き');
  await page.waitForTimeout(1200);
  await finir(page);
  expect(await carte(page).count()).toBeLessThanOrEqual(1);
  expect(await page.locator('.veil').count()).toBe(await carte(page).count());
});

test('réduire les animations : la carte apparaît en fondu, sans vol ni retournement', async ({ hanko }) => {
  const page = await tableau(hanko);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await appuiLong(page, 'か');
  const props = await page.evaluate(() =>
    document.getAnimations().flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k))),
  );
  expect(props).not.toContain('transform');
  await finir(page);
  await expect(carte(page)).toBeVisible();
});

test('aide du Tableau : le geste est expliqué sous « Comment ça marche ? »', async ({ hanko }) => {
  const page = await tableau(hanko);
  const p = page.locator('.sheet details.aide');
  await expect(p).toContainText('Le romaji s’efface quand tu le connais bien');
  await expect(p).toContainText('Appuie longuement sur un kana pour ouvrir sa carte.');
});

/* ---------- page « Le kana » ---------- */
/** Ouvre la carte d'un kana du Tableau et termine l'animation. */
async function ouvrirCarte(hanko, c, { state = REAL, script = 'h' } = {}) {
  const page = await tableau(hanko, state);
  if (script === 'k') await page.locator('[data-act="tab"][data-id="k"]').click();
  await appuiLong(page, c);
  await finir(page);
  await expect(carte(page)).toBeVisible();
  return page;
}

test('Le kana : lecture, Écouter, ordre des traits', async ({ hanko }) => {
  const page = await ouvrirCarte(hanko, 'さ');
  const p1 = carte(page).locator('.kc-pg').first();
  await expect(p1.locator('.kc-hd')).toContainText('さ');
  await expect(p1.locator('.kc-hd')).toContainText('sa');
  await expect(p1.getByRole('button', { name: 'Écouter' })).toBeVisible();
  await expect(p1.locator('#kc-tr svg.model path')).toHaveCount(3);
  await expect(p1).toContainText('3 traits');
  await expect(p1.getByRole('button', { name: 'Revoir' })).toBeVisible();
  await expect(p1.getByRole('button', { name: 'Tracer' })).toBeVisible();
});

test('Le kana : « se dit » seulement quand la prononciation française diffère', async ({ hanko }) => {
  let page = await ouvrirCarte(hanko, 'し');
  await expect(carte(page).locator('.kc-hd')).toContainText('se dit « chi »');
  page = await ouvrirCarte(hanko, 'さ');
  await expect(carte(page).locator('.kc-hd')).not.toContainText('se dit');
});

test('Le kana : astuces, sans celles des sosies (elles vont dans Mémo)', async ({ hanko }) => {
  let page = await ouvrirCarte(hanko, 'き');
  await expect(carte(page).locator('.kc-pg').first()).not.toContainText('Comme さ');
  page = await ouvrirCarte(hanko, 'う');
  await expect(carte(page).locator('.kc-pg').first()).toContainText('allonge la voyelle');
});

test('Tracer : dessin libre sur le modèle, Effacer, Modèle ; la progression ne bouge pas', async ({ hanko }) => {
  const page = await ouvrirCarte(hanko, 'さ');
  const avant = await hanko.run(H => JSON.stringify([H.S.learned, H.S.xp]));
  await carte(page).getByRole('button', { name: 'Tracer' }).click();
  const cv = carte(page).locator('#kc-tr canvas');
  await expect(cv).toBeVisible();
  await expect(carte(page).locator('#kc-tr svg.model.ghost')).toHaveCount(1);
  const b = await cv.boundingBox();
  await page.mouse.move(b.x + 30, b.y + 40);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width - 30, b.y + 60, { steps: 6 });
  await page.mouse.up();
  const encre = () =>
    cv.evaluate(c => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) n += d[i] > 0;
      return n;
    });
  expect(await encre()).toBeGreaterThan(50);
  await carte(page).getByRole('button', { name: 'Effacer' }).click();
  expect(await encre()).toBe(0);
  await carte(page).getByRole('button', { name: 'Modèle' }).click();
  await expect(carte(page).locator('#kc-tr svg.model.anim')).toHaveCount(1);
  expect(await hanko.run(H => JSON.stringify([H.S.learned, H.S.xp]))).toBe(avant);
});

test('combinaison : la composition en grand, pas de tracé', async ({ hanko }) => {
  const page = await ouvrirCarte(hanko, 'きゃ');
  const mix = carte(page).locator('.kc-mix');
  await expect(mix).toContainText('き');
  await expect(mix).toContainText('ゃ');
  await expect(mix).toContainText('ki');
  await expect(mix).toContainText('ya');
  await expect(carte(page).getByRole('button', { name: 'Tracer' })).toHaveCount(0);
});

test('katakana : l’astuce « En hiragana »', async ({ hanko }) => {
  const page = await ouvrirCarte(hanko, 'カ', { script: 'k' });
  await expect(carte(page).locator('.kc-pg').first()).toContainText('En hiragana');
});

/* ---------- page « Mémo » ---------- */
async function memo(hanko, c, opts) {
  const page = await ouvrirCarte(hanko, c, opts);
  await carte(page).locator('.kc-pager button[data-p="1"]').click();
  await finir(page);
  return page;
}
const mn = page => carte(page).locator('#kc-mn');

test('Mémo : la suggestion, un champ prêt, Enregistrer au premier toucher', async ({ hanko }) => {
  const page = await memo(hanko, 'さ');
  await expect(mn(page)).toContainText('La suggestion');
  await expect(mn(page)).toContainText('sabre');
  const champ = mn(page).locator('textarea');
  await expect(champ).toHaveValue('');
  await expect(champ).toHaveAttribute('placeholder', 'Écris ce que ce kana t’évoque…');
  await expect(mn(page).getByRole('button', { name: 'Enregistrer' })).toBeHidden();
  await champ.focus();
  await expect(mn(page).getByRole('button', { name: 'Enregistrer' })).toBeVisible();
  await expect(mn(page)).toContainText('0 / 200');
});

test('Mémo : enregistrer, recharger, retrouver sa phrase ; puis l’effacer', async ({ hanko }) => {
  let page = await memo(hanko, 'さ');
  await mn(page).locator('textarea').fill('Une scie qui coupe le sable.');
  await mn(page).getByRole('button', { name: 'Enregistrer' }).click();
  await expect(carte(page).getByRole('status')).toHaveText('Ta phrase est enregistrée.');
  expect(await hanko.run(H => H.S.memo['さ'].t)).toBe('Une scie qui coupe le sable.');
  await page.reload();
  await page.waitForFunction(() => !!globalThis.__hanko);
  await page.locator('.tabbar [data-act="page"][data-id="sheet"]').click();
  await appuiLong(page, 'さ');
  await finir(page);
  await carte(page).locator('.kc-pager button[data-p="1"]').click();
  await expect(mn(page)).toContainText('Une scie qui coupe le sable.');
  await expect(mn(page).getByRole('button', { name: 'Modifier' })).toBeVisible();
  await mn(page).getByRole('button', { name: 'Effacer' }).click();
  await expect(carte(page).getByRole('status')).toHaveText('Ta phrase est effacée.');
  expect(await hanko.run(H => H.S.memo['さ'].t)).toBe('');
  await expect(mn(page).locator('textarea')).toHaveValue('');
});

test('Mémo : une phrase avec du HTML s’affiche comme du texte', async ({ hanko }) => {
  const page = await memo(hanko, 'さ');
  const x = '<img src=x onerror=alert(1)>';
  await mn(page).locator('textarea').fill(x);
  await mn(page).getByRole('button', { name: 'Enregistrer' }).click();
  await expect(mn(page).locator('.kc-mine p')).toHaveText(x);
  await expect(carte(page).locator('img')).toHaveCount(0);
});

test('Mémo : les sosies, seulement quand il y en a', async ({ hanko }) => {
  let page = await memo(hanko, 'さ');
  await expect(carte(page).locator('.kc-lks')).toContainText('Pour ne pas confondre');
  await expect(carte(page).locator('.kc-lk')).toHaveCount(2);
  page = await memo(hanko, 'か');
  await expect(carte(page).locator('.kc-lk')).toHaveCount(0);
});

test('Mémo : un son voisé renvoie au kana de base', async ({ hanko }) => {
  const page = await memo(hanko, 'が');
  await expect(mn(page)).toContainText('avec deux petits traits');
  await expect(mn(page)).toContainText('Pour か');
});

/* ---------- relecture finale : écran tactile, recto, deux doigts, clavier, case hors écran ---------- */
/** Toucher tenu sur une case (Chromium seulement : évènements tactiles bruts par CDP). */
async function toucherLong(page, c, ms = 700) {
  const cdp = await page.context().newCDPSession(page);
  // case sous la carte (qui descend jusqu'à 737 px) et au-dessus de la barre d'onglets : le relâchement tombe sur le voile
  await page.locator(`.cell[data-t="${c}"]`).evaluate(e => scrollBy(0, e.getBoundingClientRect().bottom - 830));
  const b = await page.locator(`.cell[data-t="${c}"]`).boundingBox();
  expect(
    await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.closest('.cell')?.dataset.t,
      [b.x + b.width / 2, b.y + b.height / 2],
    ),
  ).toBe(c);
  const pt = [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt });
  await page.waitForTimeout(ms);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  return cdp;
}

test.describe('écran tactile', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } });
  test('relâcher au-dessus du voile ou de la carte ne la ferme pas', async ({ hanko, browserName }) => {
    test.skip(browserName !== 'chromium', 'évènements tactiles par CDP');
    const page = await tableau(hanko);
    for (const c of ['ぱ', 'ぽ', 'りょ']) {
      await toucherLong(page, c);
      await page.waitForTimeout(800);
      expect(await hanko.run(H => H.card && H.card.state)).toBe('open');
      await page.keyboard.press('Escape');
      await finir(page);
      await page.waitForTimeout(100);
    }
  });
  test('deux doigts posés (pincement) : aucune carte ne s’ouvre', async ({ hanko, browserName }) => {
    test.skip(browserName !== 'chromium', 'évènements tactiles par CDP');
    const page = await tableau(hanko);
    const cdp = await page.context().newCDPSession(page);
    const a = await page.locator('.cell[data-t="か"]').boundingBox(),
      b = await page.locator('.cell[data-t="こ"]').boundingBox();
    const p1 = { x: a.x + 10, y: a.y + 10, id: 1 },
      p2 = { x: b.x + 10, y: b.y + 10, id: 2 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p1] });
    await page.waitForTimeout(40);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p1, p2] });
    await page.waitForTimeout(60);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(900);
    await expect(carte(page)).toHaveCount(0);
    expect(await hanko.run(H => H.card)).toBe(null);
  });
});

test('départ : le recto coïncide avec la case dès la première image (aucune transition CSS)', async ({ hanko }) => {
  await tableau(hanko);
  const n = await hanko.run(H => {
    H.openCard('か');
    return document.querySelector('.kc .recto').getAnimations().length;
  });
  expect(n).toBe(0);
});

test('menu contextuel sur une autre case pendant un appui : cette carte s’ouvre, rien ne reste bloqué', async ({
  hanko,
}) => {
  const page = await tableau(hanko);
  const a = await page.locator('.cell[data-t="か"]').boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(200);
  await page.locator('.cell[data-t="き"]').dispatchEvent('contextmenu');
  await page.mouse.up();
  await finir(page);
  await expect(page.getByRole('dialog', { name: 'Carte de き' })).toBeVisible();
  await expect(carte(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await finir(page);
  await appuiLong(page, 'か');
  await finir(page);
  await expect(page.getByRole('dialog', { name: 'Carte de か' })).toBeVisible();
});

test('champ de phrase actif : un toucher à côté ferme le clavier, pas la carte', async ({ hanko }) => {
  const page = await memo(hanko, 'さ');
  const champ = mn(page).locator('textarea');
  await champ.fill('Une scie');
  await champ.focus();
  await page.mouse.click(5, 5);
  await finir(page);
  await expect(carte(page)).toBeVisible();
  await expect(champ).not.toBeFocused();
  await expect(champ).toHaveValue('Une scie');
  await page.mouse.click(5, 5);
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
});

test('le Tableau ne défile pas derrière la carte (molette sur le voile)', async ({ hanko, isMobile }) => {
  test.skip(isMobile, 'pas de molette sur téléphone (et Playwright ne la simule pas sur iPhone)');
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  const y = await page.evaluate(() => scrollY);
  await page.mouse.move(5, 5);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(y);
});

test('case sortie de l’écran pendant que la carte est ouverte : la carte se ferme en fondu', async ({ hanko }) => {
  const page = await tableau(hanko);
  await appuiLong(page, 'か');
  await finir(page);
  await page.evaluate(() => document.querySelector('.cell[data-t="か"]').scrollIntoView({ block: 'end' }));
  await page.evaluate(() => scrollTo(0, scrollY + innerHeight * 2));
  await page.keyboard.press('Escape');
  const props = await page.evaluate(() =>
    document.getAnimations().flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k))),
  );
  expect(props).not.toContain('transform');
  await finir(page);
  await expect(carte(page)).toHaveCount(0);
});
