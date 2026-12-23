// Dessine les images de l'appli iPhone à partir du logo (docs/logo/) : icône 1024 px sans transparence, et logo de
// l'écran d'ouverture. À relancer seulement si le logo change : node scripts/icones-natif.mjs
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const R = fileURLToPath(new URL('..', import.meta.url)),
  X = R + 'natif/ios/App/App/Assets.xcassets/';
const b = await chromium.launch();
const p = await b.newPage();
async function png(svg, cote, sortie, { fond } = {}) {
  await p.setViewportSize({ width: cote, height: cote });
  await p.setContent(
    `<style>body{margin:0;background:${fond || 'transparent'}}svg{display:block;width:${cote}px;height:${cote}px}</style>${readFileSync(R + svg, 'utf8')}`,
  );
  await p.screenshot({ path: sortie, omitBackground: !fond });
}
const images = (nom, liste, plus = {}) => {
  mkdirSync(X + nom, { recursive: true });
  writeFileSync(
    X + nom + '/Contents.json',
    JSON.stringify({ images: liste, info: { author: 'xcode', version: 1 }, ...plus }, null, 2) + '\n',
  );
};
images('AppIcon.appiconset', [{ filename: 'icone.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }]);
await png('docs/logo/svg/icon-ios.svg', 1024, X + 'AppIcon.appiconset/icone.png', { fond: '#d9e4df' });
const SOIR = [{ appearance: 'luminosity', value: 'dark' }];
images(
  'Logo.imageset',
  [1, 2, 3].flatMap(k => [
    { filename: `logo-${k}x.png`, idiom: 'universal', scale: `${k}x` },
    { appearances: SOIR, filename: `logo-soir-${k}x.png`, idiom: 'universal', scale: `${k}x` },
  ]),
);
for (const k of [1, 2, 3]) {
  await png('docs/logo/svg/hanko-plaque-couleur.svg', 128 * k, `${X}Logo.imageset/logo-${k}x.png`);
  await png('docs/logo/svg/hanko-plaque-couleur-sur-nuit.svg', 128 * k, `${X}Logo.imageset/logo-soir-${k}x.png`);
}
await b.close();
// couleur de l'eau (--bg de styles.css), le jour et le soir : écran d'ouverture et fond derrière le jeu
const couleur = h => ({
  'color-space': 'srgb',
  components: {
    alpha: '1.000',
    red: `0x${h.slice(1, 3)}`.toUpperCase().replace('X', 'x'),
    green: `0x${h.slice(3, 5)}`.toUpperCase().replace('X', 'x'),
    blue: `0x${h.slice(5, 7)}`.toUpperCase().replace('X', 'x'),
  },
});
const [, jour, soir] = /--bg: light-dark\((#\w{6}), (#\w{6})\)/.exec(readFileSync(R + 'styles.css', 'utf8'));
mkdirSync(X + 'Eau.colorset', { recursive: true });
writeFileSync(
  X + 'Eau.colorset/Contents.json',
  JSON.stringify(
    {
      colors: [
        { color: couleur(jour), idiom: 'universal' },
        { appearances: SOIR, color: couleur(soir), idiom: 'universal' },
      ],
      info: { author: 'xcode', version: 1 },
    },
    null,
    2,
  ) + '\n',
);
