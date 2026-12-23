// @ts-check
/* ---------- données : les mots rangés par thèmes, et les textes de leurs écrans ----------
   Chaque mot de words.js est dans un seul thème (tests/unit/themes-donnees.test.js). L'ordre des thèmes est celui des
   propositions : d'abord ce qui sert en voyage ; dans un thème, d'abord les mots les plus utiles. L'identifiant d'un
   thème n'est pas sauvegardé ; l'écriture d'un mot l'est (S.vocab) : ne jamais la changer.
   Conception : docs/superpowers/specs/2026-12-23-mots-avec-sens-design.md. */

/** @typedef {{ id: string, t: string, m: string[] }} Theme */

/** @type {Theme[]} */
const THEMES = /** @type {[string, string, string][]} */ ([
  [
    'saluer',
    'Saluer',
    'こんにちは こんばんは おはよう おやすみなさい はじめまして ありがとう すみません おねがいします はい いいえ どうぞ だいじょうぶ',
  ],
  [
    'table',
    'À table',
    'ごはん さかな にく たまご すし ラーメン てんぷら ぎょうざ おべんとう しお しょうゆ のり たこ こんにゃく',
  ],
  [
    'boissons',
    'Boissons et desserts',
    'みず おちゃ コーヒー ビール ワイン ジュース ぎゅうにゅう ミルク ケーキ アイス デザート チョコレート シュークリーム ムース',
  ],
  [
    'restaurant',
    'Au restaurant',
    'レストラン カフェ メニュー ふたり はし フォーク ナイフ みずをください おかいけい かんぱい きゃく シェフ',
  ],
  [
    'courses',
    'Faire les courses',
    'パン りんご オレンジ メロン キウイ サラダ キャベツ ハム チーズ ヨーグルト ピザ ハンバーガー ジャム ソース',
  ],
  [
    'compter',
    'Compter',
    'いち に さん よん ご ろく なな はち きゅう じゅう ひゃく さんびゃく ごひゃく ろっぴゃく はっぴゃく せん いちまん はちじゅう みっつ ゼロ',
  ],
  ['payer', 'Payer', 'いくら えん おかね カード ふくろ みせ コンビニ ぎんこう これ それ ユーロ'],
  ['deplacer', 'Se déplacer', 'えき きっぷ バス タクシー くるま ふね ホーム ちず まっすぐ えきはどこ えきへいく'],
  [
    'ville',
    'En ville',
    'どこ ここ こちら トイレ いりぐち でぐち まち ホテル びょういん エレベーター ポスト ミュージアム',
  ],
  ['voyage', 'En voyage', 'にほん にほんご フランス パリ りょこう しゃしん カメラ ガイド せかい ロンドン'],
  ['gens', 'Les gens', 'わたし ひと なまえ みょうじ かぞく おかあさん おにいさん せんせい わたしは モデル'],
  ['corps', 'Le corps', 'て め みみ くち かお くび ひざ こえ みゃく はなぢ'],
  ['maison', 'À la maison', 'いえ へや まど ドア かべ かぐ かがみ でんわ テレビ エアコン ヒーター ベンチ'],
  ['habits', 'S’habiller', 'かさ とけい ぼうし シャツ セーター ズボン ネクタイ ボタン ぬの'],
  ['nature', 'La nature', 'やま かわ うみ もり き はな さくら ばら はっぱ'],
  ['animaux', 'Les animaux', 'いぬ ねこ とり ぶた むし ちょうちょ りゅう'],
  ['ciel', 'Le ciel et les saisons', 'きょう あさ よる なつ ふゆ そら くも かぜ ゆき つき ほし'],
  [
    'ecole',
    'À l’école',
    'がっこう だいがく じゅぎょう しゅくだい ノート ペン えんぴつ ざっし ファイル れきし ほんをよむ がっこうへいく',
  ],
  [
    'loisirs',
    'Les loisirs',
    'さんぽ スキー ゴルフ ダンス ジョギング プール ボール ピアノ ギター ゲーム パーティー ニュース',
  ],
  ['decrire', 'Décrire', 'あか あお うえ ちょっと いっぱい じょうず ほんとう げんき ぎゃく ぴょんぴょん'],
  ['quotidien', 'Au quotidien', 'これはなに ちゅうい るす あい きって ルール チェック つづく じゃま かじ'],
]).map(([id, t, m]) => ({ id, t, m: m.split(' ') }));

/** @type {Record<string, Theme>} */
const THEME = Object.fromEntries(THEMES.map(t => [t.id, t]));
/** Mot → son thème. @type {Record<string, Theme>} */
const THEME_DE = Object.fromEntries(THEMES.flatMap(t => t.m.map(j => [j, t])));

/** Réplique choisie à la main comme exemple, quand la première trouvée a un autre sens (よろしく おねがいします : « ravi de
 *  faire ta connaissance ») ou n'est pas la plus simple. @type {Record<string, string>} */
const EXEMPLES = { おねがいします: 'd-konbini-05', これ: 'd-resto-07' };
/** Mots sans phrase d'exemple : に y serait la particule, pas le nombre 2. */
const SANS_EXEMPLE = new Set(['に']);

/** Le piège d'un nombre, sur sa fiche : deux lectures, ou un son qui change. @type {Record<string, string>} */
const NOTES_MOTS = {
  よん: 'On dit aussi し. Pour un prix, c’est よん.',
  なな: 'On dit aussi しち. Pour un prix, c’est なな.',
  きゅう: 'On dit aussi く. Pour un prix, c’est きゅう.',
  さんびゃく: 'さん et ひゃく ensemble se disent さんびゃく.',
  ろっぴゃく: 'ろく et ひゃく ensemble se disent ろっぴゃく.',
  はっぴゃく: 'はち et ひゃく ensemble se disent はっぴゃく.',
  いちまん: 'まん ne se dit jamais seul : 10\u00a0000, c’est いちまん.',
};

/** Ce qui rend lisibles les premiers mots d'un thème, par unité du Parcours. @type {Record<string, string>} */
const OUVRE = {
  h1: 'les premières leçons',
  h2: 'les sons voisés',
  h3: 'les combinaisons',
  h4: 'les leçons de mots',
  hp: 'les particules',
  k1: 'les katakana',
  k2: 'les katakana voisés',
  k3: 'les combinaisons en katakana',
  k4: 'les sons étrangers',
};
/** @param {number} n */
const mots = n => `${n} mot${n > 1 ? 's' : ''}`;

/** Textes des écrans des mots. */
const TM = {
  /** Titre de la carte et de la ligne de l'Accueil. @param {number} n */
  nouveaux: n => (n > 1 ? `${n} nouveaux mots` : `${n} nouveau mot`),
  /** Accueil : le nombre est déjà affiché à côté. @param {number} n */
  nouveauxSeul: n => (n > 1 ? 'nouveaux mots' : 'nouveau mot'),
  /** Durée d'une séance : la carte, puis deux questions par mot. @param {number} n */
  duree: n => `environ ${n > 3 ? 2 : 1} min`,
  apprendre: 'Apprendre',
  /** @param {number} n */
  suivants: n => (n > 1 ? `Apprendre les ${n} suivants` : 'Apprendre le suivant'),
  /** @param {number} n */
  premiers: n => (n > 1 ? `Apprendre ${n} mots` : 'Apprendre ce mot'),
  themes: 'Thèmes',
  retour: 'Tous les thèmes',
  /** @param {number} n @param {number} total */
  connus: (n, total) => `${n} mot${n > 1 ? 's' : ''} connu${n > 1 ? 's' : ''} sur ${total}`,
  /** Avancée d'un thème. @param {number} n mots appris @param {number} total */
  avancee: (n, total) => (n ? `${mots(n)} sur ${total}` : mots(total)),
  complet: 'Thème complet',
  /** @param {string} u unité du Parcours */
  ferme: u => `S’ouvre avec ${OUVRE[u] || 'les prochaines leçons'}`,
  /** Aucun mot à proposer : rien de lisible, tout ce qui est lisible est appris, ou tout est appris. */
  vide: 'Aucun mot lisible pour l’instant. Après les voyelles, tu liras déjà あい !',
  tousConnus: 'Tu connais tous les mots que tu sais lire. D’autres s’ouvriront au fil des leçons.',
  fini: 'Tu connais tous les mots, bravo ! Tes révisions feront le reste.',
  /** Phrase d'un thème ouvert. @param {number} n appris @param {number} reste mots pas encore lisibles */
  etat: (n, reste) =>
    `${n ? `${mots(n)} connu${n > 1 ? 's' : ''}.` : 'Touche un mot pour l’entendre.'}${
      reste > 1
        ? ` ${reste} autres s’ouvriront quand tu sauras les lire.`
        : reste
          ? ' Un autre s’ouvrira quand tu sauras le lire.'
          : ''
    }`,
  /** @param {number} b niveau de révision, 0 : pas encore appris */
  niveau: b => (b ? `niveau ${b} sur 6` : 'pas encore appris'),
  /** @param {string} t titre d'une scène */
  dans: t => `Dans « ${t} »`,
  exemple: 'En exemple',
  askSens: 'Que veut dire ce mot ?',
  askSon: 'Que veut dire ce que tu entends ?',
  askMot: 'Comment ça se dit ?',
  /** Correction : le mot demandé, puis le mot du sens choisi. @param {string} j @param {string} r @param {string} f */
  veutDire: (j, r, f) => `${j} (${r}) veut dire « ${f} ».`,
  /** @param {string} f @param {string} j */
  seDit: (f, j) => `« ${f[0].toUpperCase() + f.slice(1)} » se dit ${j}.`,
  /** @param {number} n */
  fin: n => `${mots(n)} de plus`,
  finTexte: 'Ils reviendront dans tes révisions, avec les kana.',
  finTexte1: 'Il reviendra dans tes révisions, avec les kana.',
  encore: 'Encore des mots',
  /** Accueil, à côté du nombre à réviser. @param {number} k kana @param {number} m mots */
  aRevoir: (k, m) => (k && m ? 'à réviser' : k ? 'kana à réviser' : `mot${m > 1 ? 's' : ''} à réviser`),
  /** @param {number} k @param {number} m */
  detail: (k, m) => `${k} kana et ${mots(m)}`,
};

export { THEMES, THEME, THEME_DE, EXEMPLES, SANS_EXEMPLE, NOTES_MOTS, TM };
