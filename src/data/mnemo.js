// @ts-check
/* ---------- données : phrases pour retenir les kana (carte du Tableau, page « Mémo ») ----------
   Une phrase par kana de base (92), écrite pour Hanko : une image à nous, souvent un mot français qui commence
   par le son du kana. Jamais recopiée ni traduite d'une méthode existante (règle validée par Julien le 2026-12-05).
   Les autres kana (sons voisés, combinaisons, sons étrangers) en découlent par gabarit. HTML de confiance. */
import { ITEMS } from './kana.js';

/** @param {string} c */
const J = c => `<span lang="ja">${c}</span>`;

/** Phrase de chaque kana de base. @type {Record<string, string>} */
const MNEMO = {
  あ: 'Une épée plantée dans une pelote de laine : « Ah ! » s’écrie le chat qui jouait avec.',
  い: 'Deux îles vues d’avion, la seconde plus petite : « i », comme île.',
  う: 'Un hibou de profil : la petite plume du haut, puis le dos tout rond. « Hou ! »',
  え: 'Le petit trait du haut est un accent aigu, posé sur un zigzag qui repart en vague : « é ».',
  お: `Comme ${J('あ')}, mais une goutte s’échappe à droite de la pelote : « Oh ! »`,
  か: 'Un cactus : la grande branche qui se recourbe, et une épine qui pique à droite. « Ka », comme cactus.',
  き: 'Deux bâtons de ski croisés, la piste qui descend et le virage en bas : « ki », comme ski.',
  く: 'Un coude bien plié, vu de profil : « kou », comme coude.',
  け: 'À gauche un poteau, à droite un képi accroché à sa patère : « ké », comme képi.',
  こ: 'Deux côtes de bœuf posées l’une au-dessus de l’autre : « ko », comme côte.',
  さ: 'Un sabre tranche la barre en biais, et son fourreau s’arrondit dessous : « sa », comme sabre.',
  し: 'Une longue mèche qui descend puis remonte en boucle : « chi », comme chignon.',
  す: 'Une souris pendue par la queue, enroulée sur elle-même : « sou », comme souris.',
  せ: 'Une selle vue de côté : l’assise, l’étrier à droite, la sangle qui passe dessous. « Sé », comme selle.',
  そ: 'Un ressort qui se détend en zigzag avant de bondir : « so », comme saut.',
  た: 'Une table à gauche, deux tasses empilées à droite : « ta », comme tasse.',
  ち: 'Un 5 un peu penché qui lève son verre : « tchi », comme tchin !',
  つ: 'Une bouche qui sourit de travers, pas convaincue : « tsss… »',
  て: 'Un té de menuisier qui a fondu au soleil : la barre tient, le pied s’est courbé. « Té ».',
  と: 'Un toboggan : le petit poteau en haut, puis la glissade qui revient vers toi. « To », comme toboggan.',
  な: 'Un nageur : la croix des bras, le corps, et le plouf qui tourne dans l’eau. « Na », comme nage.',
  に: 'Un poteau et deux brindilles : de quoi commencer un nid. « Ni », comme nid.',
  ぬ: 'Deux fils emmêlés qui finissent par un petit nœud : « nou », comme noué.',
  ね: 'Une branche ployée, et une boule de neige roulée au bout : « né », comme neige.',
  の: 'L’aiguille d’une boussole fait un tour complet avant de montrer le nord : « no », comme nord.',
  は: 'Un poteau à gauche, et à droite un hamac noué en boucle : « ha », comme hamac.',
  ひ: 'Une écharpe enroulée autour du cou : « hi », comme hiver.',
  ふ: 'Un fouet de cuisine qui bat, les gouttes giclent à gauche et à droite : « fou », comme fouet.',
  へ: 'Un accent circonflexe tombé par terre : « Hé, ramasse-le ! »',
  ほ: `Comme ${J('は')}, avec un toit de plus sur le poteau de droite : « ho », comme hotte.`,
  ま: 'Un mât à deux voiles, et l’ancre qui fait une boucle au pied : « ma », comme mât.',
  み: 'Une abeille qui fait une boucle, puis plonge dans le pot : « mi », comme miel.',
  む: 'Un moulin : la tige, la roue qui tourne en boucle, et une goutte qui jaillit. « Mou », comme moulin.',
  め: 'Deux fils croisés en méli-mélo, sans nœud au bout : « mé », comme méli-mélo.',
  も: 'La béquille d’une moto : la tige recourbée et deux barres pour les pieds. « Mo », comme moto.',
  や: 'Un yacht : la voile qui se gonfle, le mât en biais, la bouée devant. « Ya », comme yacht.',
  ゆ: 'Une yourte vue de face : le mât au milieu, la toile arrondie autour. « You », comme yourte.',
  よ: 'Une posture de yoga : debout sur une jambe, l’autre repliée en boucle. « Yo », comme yoga.',
  ら: 'Un rat assis : l’oreille dressée en haut, le dos qui s’arrondit. « Ra », comme rat.',
  り: 'Un rideau à moitié ouvert : deux pans, dont le second tombe plus bas. « Ri », comme rideau.',
  る: 'Une roue qui dévale la pente et finit par un looping : « rou », comme roue.',
  れ: 'Une raie qui nage : le corps bien droit, puis la queue qui file vers le haut. « Ré », comme raie.',
  ろ: `Comme ${J('る')} sans la boucle : la ficelle du rôti a été coupée. « Ro », comme rôti.`,
  わ: 'Un chien assis qui tend la patte pour jouer : « Ouah ! »',
  を: 'Un porteur plié en deux sous son sac : « Oh, hisse ! » Il se dit « o » et sert surtout de particule.',
  ん: 'Un « n » d’écolier qui penche et garde sa petite queue : « nn ».',
  ア: 'Une hache : le fer en haut, le manche qui part en biais. « A », comme hache.',
  イ: 'Une flèche plantée de travers dans un poteau : « hiii », siffle-t-elle encore.',
  ウ: `Comme ${J('う')}, avec un petit toit : le hibou s’est fait une cabane. « Hou ! »`,
  エ: 'Un étau vu de face : deux mâchoires reliées par la vis. « É », comme étau.',
  オ: 'Un oiseau perché sur une croix, l’aile tendue vers la gauche : « o », comme oiseau.',
  カ: `Comme ${J('か')}, sans l’épine : le cactus a été rasé. « Ka ».`,
  キ: `Comme ${J('き')}, sans le virage du bas : il ne reste que les bâtons de ski. « Ki ».`,
  ク: 'Un coude plié sous un petit toit : « kou », comme coude.',
  ケ: 'Un képi de profil : la visière à gauche, la calotte qui retombe à droite. « Ké », comme képi.',
  コ: 'Un coffre ouvert vu de côté : le couvercle, le fond, et rien pour fermer à gauche. « Ko », comme coffre.',
  サ: 'Une table basse dont un pied plie : « ça » va tomber !',
  シ: 'Un chiot qui lève le nez : deux yeux en haut à gauche, la queue qui remonte. « Chi », comme chiot.',
  ス: 'Un coureur penché en avant, une jambe tendue derrière : il souffle, « sou… sou… »',
  セ: `Comme ${J('せ')}, d’un geste plus raide : la selle sans sa sangle. « Sé ».`,
  ソ: 'Une goutte, puis une longue traînée de pluie qui tombent vers le sol : « so », comme sol.',
  タ: `Comme ${J('ク')}, avec une petite tache au milieu : « ta », comme tache.`,
  チ: 'Un épouvantail au chapeau penché qui éternue : « Atchi ! »',
  ツ: 'Deux gouttes et une averse tombent du nuage : « tsss », encore la pluie.',
  テ: `Le té de ${J('て')}, bien droit cette fois : deux barres et le pied. « Té ».`,
  ト: 'Un poteau et une petite pancarte à droite : « toc toc », on frappe.',
  ナ: `Une croix penchée : le nageur de ${J('な')} plonge la tête la première. « Na ».`,
  ニ: 'Deux brindilles posées l’une sur l’autre : le début d’un nid. « Ni ».',
  ヌ: 'Une ficelle repliée, nouée par un petit trait : « nou », comme noué.',
  ネ: 'Un sapin sous la neige : la pointe en haut, les branches qui ploient. « Né », comme neige.',
  ノ: 'Un seul trait qui file vers le bas à gauche, à l’opposé du nord : « no ».',
  ハ: `Les deux cordes du hamac de ${J('は')}, sans le hamac : « ha ».`,
  ヒ: 'Un patin à glace vu de côté : la lame en bas, la tige qui monte. « Hi », comme hiver.',
  フ: `Le fouet de ${J('ふ')}, sans les gouttes : rien que le manche qui tourne. « Fou ».`,
  ヘ: `Le même accent circonflexe que ${J('へ')}, toujours par terre : « Hé ! »`,
  ホ: 'Un épouvantail planté dans le champ, ses deux bottes de travers : « Ho ! »',
  マ: `Le mât de ${J('ま')} couché sur le pont, la voile pliée en triangle : « ma ».`,
  ミ: 'Trois gouttes de miel qui coulent en biais : « mi », comme miel.',
  ム: 'Un moulin vu de loin : le toit pointu et la petite aile à droite. « Mou », comme moulin.',
  メ: `Les deux fils du méli-mélo de ${J('め')}, réduits à une croix : « mé ».`,
  モ: `Comme ${J('も')}, sans le crochet : la moto a perdu sa béquille. « Mo ».`,
  ヤ: `Le yacht de ${J('や')}, sans la bouée : la voile et le mât. « Ya ».`,
  ユ: 'Une yourte vue de côté, toute carrée : le toit et le plancher. « You ».',
  ヨ: 'Trois tapis de yoga rangés sur leur support : « yo », comme yoga.',
  ラ: `Le rat de ${J('ら')} qui se tient tout raide : l’oreille, puis le dos. « Ra ».`,
  リ: `Le rideau de ${J('り')}, tout droit : deux pans, le second plus long. « Ri ».`,
  ル: 'Deux jambes, dont l’une lance un coup de pied vers le haut : une roulade ! « Rou ».',
  レ: `Rien que la queue de la raie de ${J('れ')}, qui remonte : « ré ».`,
  ロ: 'La tête carrée d’un robot : « ro », comme robot.',
  ワ: 'Une niche vue de face, vide : le chien est sorti aboyer, « ouah ! »',
  ヲ: `Un drapeau à deux bandes qu’on hisse : « Ho ! » Rare, il se dit « o », comme ${J('を')}.`,
  ン: `Un œil qui cligne et un trait qui remonte à droite : « nn ». Celui de ${J('ソ')} descend.`,
};

/** Deux petits traits (dakuten) et petit rond (handakuten), après décomposition Unicode (NFD). */
const DAKUTEN = '゙',
  HANDAKUTEN = '゚';

/** Espaces insécables à l'intérieur des guillemets : « ne reste jamais seul en fin de ligne. @param {string} s */
const nb = s => s.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»');

/**
 * Phrase(s) pour retenir un kana, en paragraphes HTML : la phrase d'un kana de base ; pour un son voisé,
 * une combinaison ou un son étranger, comment il se forme, puis la phrase du kana de base qu'il contient.
 * @param {string} c @returns {string[]}
 */
function suggestion(c) {
  return lines(c).map(nb);
}
/** @param {string} c @returns {string[]} */
function lines(c) {
  if (MNEMO[c]) return [MNEMO[c]];
  const it = ITEMS[c];
  if (!it) return [];
  const then = /** @param {string} b */ b => (MNEMO[b] ? [`Pour ${J(b)} : ${MNEMO[b]}`] : []);
  const d = c.normalize('NFD');
  if (d.length === 2 && (d[1] === DAKUTEN || d[1] === HANDAKUTEN)) {
    const b = d[0],
      how = d[1] === DAKUTEN ? 'deux petits traits' : 'un petit rond';
    return [`C’est ${J(b)} avec ${how} : « ${ITEMS[b].r} » devient « ${it.r} ».`, ...then(b)];
  }
  const [a, small] = [...c];
  const big = String.fromCodePoint(/** @type {number} */ (small.codePointAt(0)) + 1);
  return [`${J(a)} (${ITEMS[a].r}) + petit ${J(small)} (${ITEMS[big].r}) → « ${it.r} ».`, ...then(a)];
}

export { MNEMO, suggestion };
