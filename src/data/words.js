// @ts-check
/* ---------- données : les mots (kana|sens, ou kana|sens|lecture quand une particule は/へ ne se lit pas comme son kana),
   découpés en kana et transcrits en romaji ---------- */
import { ITEMS } from './kana.js';
import { toks, romaji } from '../core/romaji.js';
/** @type {import('../../types/hanko').Word[]} */
const WORDS =
  `あい|amour;あお|bleu;あか|rouge;あさ|matin;いえ|maison;いぬ|chien;うえ|dessus;うみ|mer;えき|gare;おかね|argent;かお|visage;かさ|parapluie;かわ|rivière;き|arbre;くち|bouche;くも|nuage;くるま|voiture;こえ|voix;ここ|ici;さかな|poisson;さくら|cerisier;しお|sel;すし|sushi;せかい|monde;そら|ciel;たこ|poulpe;たまご|œuf;ちず|carte, plan;つき|lune;て|main;とり|oiseau;なつ|été;なまえ|nom;にく|viande;ぬの|tissu;ねこ|chat;のり|algue nori;はな|fleur;はし|baguettes;ひと|personne;ふね|bateau;ふゆ|hiver;へや|chambre;ほし|étoile;まち|ville;みみ|oreille;むし|insecte;め|œil;もり|forêt;やま|montagne;ゆき|neige;よる|nuit;りんご|pomme;るす|absence;れきし|histoire;ろく|6;わたし|moi, je;ほんをよむ|lire un livre;にほん|Japon;みせ|magasin;かがみ|miroir;ぎんこう|banque;かぐ|meubles;げんき|en forme;ごはん|riz, repas;ひざ|genou;かじ|incendie;みず|eau;かぜ|vent;かぞく|famille;だいがく|université;はなぢ|saignement de nez;つづく|continuer;でんわ|téléphone;まど|fenêtre;ばら|rose;くび|cou;ぶた|cochon;かべ|mur;ぼうし|chapeau;かんぱい|santé !;えんぴつ|crayon;てんぷら|tempura;さんぽ|promenade;きゃく|client, invité;きゅう|9;きょう|aujourd’hui;しゃしん|photo;しゅくだい|devoirs;しょうゆ|sauce soja;おちゃ|thé;ちゅうい|attention;ちょうちょ|papillon;こんにゃく|konjac;ぎゅうにゅう|lait;ひゃく|100;みゃく|pouls;みょうじ|nom de famille;りゅう|dragon;りょこう|voyage;ぎゃく|inverse;ぎょうざ|gyoza;じゃま|gêne;じゅぎょう|cours;じょうず|doué;さんびゃく|300;びょういん|hôpital;ぴょんぴょん|en sautillant;アイス|glace;カメラ|appareil photo;ケーキ|gâteau;コーヒー|café;ホテル|hôtel;タクシー|taxi;テレビ|télé;パン|pain;ピアノ|piano;メニュー|menu;ラーメン|ramen;レストラン|restaurant;トイレ|toilettes;バス|bus;ビール|bière;スキー|ski;ノート|cahier;ワイン|vin;ミルク|lait;ネクタイ|cravate;シャツ|chemise;ジュース|jus;チーズ|fromage;ゲーム|jeu vidéo;ペン|stylo;ドア|porte;ギター|guitare;ニュース|actualités;チョコレート|chocolat;シュークリーム|chou à la crème;メロン|melon;ゼロ|0;ズボン|pantalon;ボタン|bouton;ヨーグルト|yaourt;ナイフ|couteau;ハンバーガー|hamburger;フランス|France;パリ|Paris;エレベーター|ascenseur;オレンジ|orange;サラダ|salade;セーター|pull;デザート|dessert;ガイド|guide;ダンス|danse;ゴルフ|golf;プール|piscine;ピザ|pizza;ポスト|boîte aux lettres;キャベツ|chou;ジャム|confiture;ジョギング|jogging;ソース|sauce;ユーロ|euro;ムース|mousse;ホーム|quai de gare;ヒーター|radiateur;ロンドン|Londres;キウイ|kiwi;ルール|règle;モデル|mannequin;ハム|jambon;エアコン|climatisation;ベンチ|banc;ボール|ballon;ミュージアム|musée;きって|timbre;きっぷ|billet;がっこう|école;ざっし|magazine;ちょっと|un peu;みっつ|3 (objets);いっぱい|plein;こんにちは|bonjour|konnichiwa;こんばんは|bonsoir|konbanwa;わたしは|moi (thème)|watashi wa;えきへいく|aller à la gare|eki e iku;おかあさん|maman;おにいさん|grand frère;せんせい|professeur;とけい|montre;ありがとう|merci;すみません|excusez-moi;いくら|combien\u00a0?;どこ|où\u00a0?;でぐち|sortie;いりぐち|entrée;おねがいします|s’il vous plaît;コンビニ|supérette;カフェ|café (le lieu);フォーク|fourchette;パーティー|fête;シェフ|chef cuisinier;ファイル|fichier;チェック|vérification;まっすぐ|tout droit;はっぱ|feuille;これはなに|qu’est-ce que c’est\u00a0?|kore wa nani;えきはどこ|où est la gare\u00a0?|eki wa doko;がっこうへいく|aller à l’école|gakkou e iku;みずをください|de l’eau, s’il vous plaît;おはよう|bonjour (le matin);おやすみなさい|bonne nuit;はじめまして|enchanté(e);はい|oui;いいえ|non;どうぞ|voici, allez-y;だいじょうぶ|ça va;おべんとう|bento, repas en boîte;おかいけい|addition;ふたり|deux personnes;えん|yen;カード|carte de paiement;ふくろ|sac;これ|ceci;それ|cela;こちら|par ici;にほんご|japonais (la langue);せん|1\u00a0000;ごひゃく|500;ろっぴゃく|600;はちじゅう|80;ほんとう|vrai;いち|1;に|2;さん|3;よん|4;ご|5;なな|7;はち|8;じゅう|10;はっぴゃく|800;いちまん|10\u00a0000`
    .split(';')
    .map(x => {
      const [j, f, r] = x.split('|');
      return r ? { j, f, r } : { j, f };
    });
for (const w of WORDS) {
  w.t = toks(w.j);
  w.r = w.r || romaji(w.j); // lecture fournie quand une particule ne se lit pas comme son kana (こんにちは)
  w.s = ITEMS[w.t[0]].s;
}

/** Mots par écriture japonaise. @type {Record<string, import('../../types/hanko').Word>} */
const WORD = Object.fromEntries(WORDS.map(w => [w.j, w]));

export { WORDS, WORD };
