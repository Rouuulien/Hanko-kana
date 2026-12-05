// @ts-check
/* ---------- données : kana qui se ressemblent (pièges des quiz et mode Duels) ----------
   Chaque groupe : des kana de même écriture et de lectures différentes, et une aide courte qui dit ce qui les distingue.
   Un groupe de trois (わ ね れ) donne trois paires. */
/** @param {string} c */
const ja = c => `<span lang="ja">${c}</span>`;
const BP = `Deux petits traits ${ja('゛')} : son b. Petit rond ${ja('゜')} : son p.`;
/** @type {{ k: string[], hint: string }[]} */
const LOOKALIKE = [
  { k: ['あ', 'お'], hint: `${ja('お')} a un petit trait détaché en haut à droite ; ${ja('あ')} n’en a pas.` },
  { k: ['ぬ', 'め'], hint: `${ja('ぬ')} finit par une petite boucle en bas à droite ; ${ja('め')} reste ouvert.` },
  {
    k: ['わ', 'ね', 'れ'],
    hint: `Même début. Puis ${ja('わ')} s’arrondit, ${ja('ね')} finit par une petite boucle, ${ja('れ')} repart en petite queue vers la droite.`,
  },
  { k: ['る', 'ろ'], hint: `${ja('る')} finit par une petite boucle ; ${ja('ろ')} reste ouvert.` },
  {
    k: ['い', 'り'],
    hint: `${ja('い')} : deux traits courts côte à côte. ${ja('り')} : le trait de droite est long et descend bien plus bas.`,
  },
  {
    k: ['さ', 'ち'],
    hint: `Ce sont des miroirs : le bas de ${ja('さ')} s’ouvre à droite, comme un c ; celui de ${ja('ち')} s’ouvre à gauche, comme un 5.`,
  },
  { k: ['き', 'さ'], hint: `${ja('き')} a deux barres ; ${ja('さ')} n’en a qu’une.` },
  {
    k: ['は', 'ほ'],
    hint: `Dans ${ja('ほ')}, une barre coiffe le trait de droite, qui ne dépasse pas ; dans ${ja('は')}, il dépasse en haut.`,
  },
  { k: ['こ', 'に'], hint: `${ja('に')} a un trait vertical à gauche ; ${ja('こ')} n’a que les deux traits couchés.` },
  {
    k: ['シ', 'ツ'],
    hint: `${ja('シ')} : petits traits presque couchés, le long trait monte de bas en haut. ${ja('ツ')} : petits traits debout, le long trait descend.`,
  },
  {
    k: ['ソ', 'ン'],
    hint: `${ja('ソ')} : petit trait debout, le long trait descend. ${ja('ン')} : petit trait couché, le long trait monte de bas en haut.`,
  },
  { k: ['ク', 'タ'], hint: `${ja('タ')} a un petit trait en plus au milieu ; ${ja('ク')} est vide.` },
  {
    k: ['ク', 'ケ'],
    hint: `${ja('ク')} fait un angle fermé en haut à droite ; dans ${ja('ケ')}, la barre est droite et la jambe descend de son milieu.`,
  },
  { k: ['ウ', 'ワ'], hint: `${ja('ウ')} a un petit trait au-dessus ; ${ja('ワ')} n’en a pas.` },
  {
    k: ['コ', 'ユ'],
    hint: `${ja('コ')} est une boîte ouverte à gauche ; dans ${ja('ユ')}, la barre du bas est plus longue et dépasse à droite.`,
  },
  {
    k: ['チ', 'テ'],
    hint: `${ja('テ')} commence par deux barres parallèles ; ${ja('チ')} par un petit trait penché, puis une seule barre.`,
  },
  {
    k: ['ス', 'ヌ'],
    hint: `Dans ${ja('ヌ')}, le petit trait croise le grand en son milieu ; dans ${ja('ス')}, il part du grand trait sans le croiser, vers le bas à droite.`,
  },
  {
    k: ['ナ', 'メ'],
    hint: `${ja('ナ')} a une barre horizontale ; ${ja('メ')} n’a que deux traits en diagonale.`,
  },
  {
    k: ['マ', 'ア'],
    hint: `${ja('ア')} a une longue jambe qui descend vers la gauche ; ${ja('マ')} se ferme par un petit trait vers le bas à droite.`,
  },
  {
    k: ['マ', 'ム'],
    hint: `${ja('マ')} commence par une barre en haut ; ${ja('ム')} commence par une pointe, et sa barre est en bas.`,
  },
  ...['ばぱ', 'びぴ', 'ぶぷ', 'べぺ', 'ぼぽ', 'バパ', 'ビピ', 'ブプ', 'ベペ', 'ボポ'].map(p => ({
    k: [...p],
    hint: BP,
  })),
];

export { LOOKALIKE };
