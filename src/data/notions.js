// @ts-check
/* ---------- données : leçons de notions (petit っ, particules, voyelles longues, trait ー) ----------
   Une leçon de notion n'apprend aucun kana : quelques fiches d'explication, puis un quiz de lecture de mots.
   Les identifiants (h-sokuon…) servent de clés dans S.done : ne jamais les renommer. */
const ja = (/** @type {string} */ s) => `<span lang="ja">${s}</span>`;
/** @type {Record<string, import('../../types/hanko').Notion>} */
const NOTIONS = {
  'h-sokuon': {
    t: 'Le petit っ',
    g: 'っ',
    cards: [
      {
        x: `Le petit ${ja('っ')} ne se prononce pas seul : il marque une courte pause, et la consonne qui suit est doublée.`,
        ex: ['きって', 'きっぷ'],
      },
      {
        x: `En romaji, on double la consonne : ${ja('ざっし')} se lit « zasshi », ${ja('がっこう')} « gakkou ».`,
        ex: ['ざっし', 'がっこう'],
      },
      {
        x: `Ne l’oublie pas : sans la pause, le mot change. Écoute bien le petit silence dans ${ja('ちょっと')}.`,
        ex: ['ちょっと', 'まっすぐ'],
      },
    ],
    words: ['きって', 'きっぷ', 'がっこう', 'ざっし', 'ちょっと', 'みっつ', 'いっぱい', 'まっすぐ', 'はっぱ'],
  },
  'h-part': {
    t: 'Les particules は, へ, を',
    g: 'は',
    cards: [
      {
        x: `Quand ${ja('は')} sert de particule (il indique de quoi on parle), il se lit « wa » : ${ja('わたしは')} se lit « watashi wa ».`,
        ex: ['わたしは', 'これはなに'],
      },
      {
        x: `Dans ${ja('こんにちは')} et ${ja('こんばんは')}, le ${ja('は')} final est cette particule : on dit « konnichiwa ».`,
        ex: ['こんにちは', 'こんばんは'],
      },
      {
        x: `Quand ${ja('へ')} indique une direction, il se lit « e ». ${ja('を')}, qui marque l’objet de l’action, se lit toujours « o ».`,
        ex: ['えきへいく', 'ほんをよむ'],
      },
    ],
    words: [
      'こんにちは',
      'こんばんは',
      'わたしは',
      'これはなに',
      'えきはどこ',
      'えきへいく',
      'がっこうへいく',
      'ほんをよむ',
      'みずをください',
    ],
  },
  'h-long': {
    t: 'Les voyelles longues',
    g: 'う',
    cards: [
      {
        x: `Une voyelle longue se tient deux temps au lieu d’un. Quand une voyelle est suivie de la même, on la prolonge : ${ja('おかあさん')} se dit « okāsan ».`,
        ex: ['おかあさん', 'おにいさん'],
      },
      {
        x: `Après un son en « o » ou en « u », ${ja('う')} allonge la voyelle : ${ja('ぎんこう')} se dit « ginkō », pas « ginkou ».`,
        ex: ['ぎんこう', 'ぎゅうにゅう'],
      },
      {
        x: `Après un son en « e », ${ja('い')} allonge souvent le e : ${ja('せんせい')} se dit « sensē ».`,
        ex: ['せんせい', 'とけい'],
      },
    ],
    words: [
      'おかあさん',
      'おにいさん',
      'ぎんこう',
      'きょう',
      'しょうゆ',
      'ありがとう',
      'ぎゅうにゅう',
      'せんせい',
      'とけい',
    ],
  },
  'k-bar': {
    t: 'Le trait ー',
    g: 'ー',
    cards: [
      {
        x: `En katakana, le trait ${ja('ー')} allonge la voyelle d’avant : ${ja('コーヒー')} se dit « kōhī ».`,
        ex: ['コーヒー', 'ケーキ'],
      },
      {
        x: `En romaji, on double la voyelle : « koohii », « biiru ». Dans la Rafale, le tiret « - » est aussi accepté.`,
        ex: ['ビール', 'ラーメン'],
      },
    ],
    words: [
      'コーヒー',
      'ケーキ',
      'タクシー',
      'ビール',
      'ノート',
      'スキー',
      'ラーメン',
      'メニュー',
      'フォーク',
      'パーティー',
    ],
  },
};

export { NOTIONS };
