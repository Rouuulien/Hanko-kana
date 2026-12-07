// Dialogues (docs/superpowers/specs/2026-12-07-dialogues-design.md) : onglet, scènes, exercices, révisions.
import { test, expect } from '../helpers/hanko.js';
import { REAL } from './_commun.js';

test('son de secours : une réplique sans fichier est dite par la voix de l’appareil, sans « @ »', async ({ hanko }) => {
  await hanko.page.addInitScript(() => {
    window.__dit = [];
    const SS = Object.getPrototypeOf(speechSynthesis);
    SS.getVoices = () => [{ lang: 'ja-JP', name: 'Test' }];
    SS.speak = u => window.__dit.push(u.text);
    SS.cancel = () => {};
    window.SpeechSynthesisUtterance = function (text) {
      this.text = text;
    };
  });
  await hanko.page.route('**/audio/**', r => r.fulfill({ status: 404, body: '' }));
  const page = (await hanko.open({ state: REAL })).page;
  await hanko.run(H => H.say('@d-konbini-02'));
  await expect.poll(() => page.evaluate(() => window.__dit)).toEqual(['ふくろはいりますか。']);
});
