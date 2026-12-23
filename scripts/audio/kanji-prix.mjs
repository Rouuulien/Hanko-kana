// Écriture en kanji d'un prix rond, pour la synthèse vocale : 860 → 八百六十円です。(bonne lecture et bon accent)
const C = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** @param {number} n nombre rond, de 10 à 99 990 */
export const kanjiPrix = n =>
  [
    [10000, '万'],
    [1000, '千'],
    [100, '百'],
    [10, '十'],
  ]
    .map(([v, k]) => {
      const c = Math.floor(n / Number(v)) % 10;
      return c ? (c > 1 || v === 10000 ? C[c] : '') + k : '';
    })
    .join('') + '円です。';
