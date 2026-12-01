// @ts-check
/* ---------- données : astuces de prononciation et de forme ---------- */
const RN = 'Le r japonais : un seul battement de langue, entre r, l et d.';
/** Astuces de prononciation, par hiragana. @type {Record<string, string>} */
const NOTE_P = {
  ふ: 'Entre « fou » et « hou » : on souffle sans serrer les lèvres.',
  ら: RN,
  り: RN,
  る: RN,
  れ: RN,
  ろ: RN,
  ん: 'Son nasal, il ne commence jamais un mot.',
  ぢ: 'Rare : on écrit presque toujours じ pour ce son.',
  づ: 'Rare : on écrit presque toujours ず pour ce son.',
};
/** Astuces de forme, par kana. @type {Record<string, string>} */
const NOTE_S = {
  は: 'Se lit « wa » quand c’est la particule de thème.',
  へ: 'Se lit « é » quand c’est la particule de direction.',
  を: 'Sert presque uniquement de particule, prononcé « o ».',
  ぬ: 'Proche de め, mais finit par une petite boucle.',
  め: 'Proche de ぬ, sans boucle finale.',
  ね: 'Famille れ / わ / ね : seul ね finit par une boucle.',
  れ: 'Famille れ / わ / ね : れ finit par une petite queue.',
  わ: 'Famille れ / わ / ね : わ finit par une courbe ronde.',
  る: 'Comme ろ, avec une boucle en bas.',
  ろ: 'Comme る, sans boucle.',
  さ: 'Miroir de ち.',
  ち: 'Miroir de さ.',
  き: 'Comme さ avec un trait horizontal en plus.',
  シ: 'À ne pas confondre avec ツ : les traits de シ viennent de la gauche et le dernier monte.',
  ツ: 'À ne pas confondre avec シ : points alignés en haut, dernier trait qui descend.',
  ン: 'À ne pas confondre avec ソ : le dernier trait monte vers la droite.',
  ソ: 'À ne pas confondre avec ン : le dernier trait descend vers la gauche.',
  ヲ: 'Très rare en katakana.',
};
/** Prononciation à la française d'une lecture (ex. « shi » → « chi », « tsu » → « tsou »). @param {string} r */
const fr = r =>
  r === 'n'
    ? r
    : r
        .replace(/^g([ie])/, 'gu$1')
        .replace(/^sh/, '§')
        .replace(/^ch/, 'tch')
        .replace(/^j/, 'dj')
        .replace('§', 'ch')
        .replace(/u$/, 'ou')
        .replace(/e$/, 'é')
        .replace(/^wo$/, 'o');

/** Le h se prononce (fiches des kana en « h »). */
const NOTE_H = 'Le h se prononce : un léger souffle, comme dans l’anglais «\u00a0hello\u00a0».';
/** Voyelles longues, sur la fiche du kana qui les introduit (pas dans les messages d'erreur). @type {Record<string, string>} */
const NOTE_L = {
  う: 'Après un son en «\u00a0o\u00a0» ou en «\u00a0u\u00a0», <span lang="ja">う</span> allonge la voyelle : <span lang="ja">こう</span> se dit «\u00a0kō\u00a0» (un o tenu deux temps), <span lang="ja">ゆう</span> se dit «\u00a0yū\u00a0».',
  ア: 'En katakana, le trait <span lang="ja">ー</span> allonge la voyelle d’avant : <span lang="ja">コーヒー</span> se dit «\u00a0kōhī\u00a0».',
};

export { RN, NOTE_P, NOTE_S, NOTE_H, NOTE_L, fr };
