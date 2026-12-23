/* ---------- synchronisation de la progression ----------
   Local d'abord : chaque save() écrit dans localStorage, puis envoie en ligne 1,2 s plus tard (cloudSoon).
   À la connexion et au retour sur l'onglet, cloudPull() fusionne la version en ligne avec la locale (merge) sans rien perdre.
   Chaque envoi (cloudPush) lit et fusionne d'abord, pour ne pas écraser ce qu'un autre appareil a mis en ligne.
   Seule exception : la remise à zéro voulue (resetProgress), qui remplace la version en ligne, sauf si on y a
   enregistré quelque chose depuis. Tant qu'elle n'y est pas écrite, elle est gardée sous la clé RESET_KEY.
   Deux services : compte Claude (window.claude, version claude.ai) ou Supabase (connexion e-mail).
   Le module ne connaît pas l'interface : elle lui est branchée par bindUI() (afficher, écran courant, changer d'écran). */
import { KEY, S, fresh, replaceState, readSave, saveLocal, stockage } from '../core/state.js';
import { merge } from '../core/merge.js';
import { TN } from '../data/natif.js';
import { natif } from '../native/pont.js';
const ui = { render() {}, view: () => 'home', go() {}, home() {} };
/** Branche l'interface : { render, view: () => écran courant, go: écran => void, home }. */
function bindUI(o) {
  Object.assign(ui, o);
}
const save = () => {
  const ok = stockage.ok;
  S.at = Date.now();
  saveLocal();
  if (ok !== stockage.ok) paintCloud();
  cloudSoon();
};
/* ---------- sauvegarde en ligne : compte Claude (version claude.ai) ou Supabase (GitHub Pages) ---------- */
const cloud = {
  mode: null,
  st: 'local',
  api: null,
  ready: false,
  lu: false, // première lecture de la progression en ligne terminée, réussie ou non
  busy: false,
  dirty: false,
  reset: null, // remise à zéro pas encore écrite en ligne (copie en mémoire de RESET_KEY)
  gen: 0, // nombre de remises à zéro écrites en ligne : une lecture commencée avant l'une d'elles est périmée
  t: 0,
  last: 0,
  sb: null,
  uid: null,
  email: '',
  step: '',
  msg: '',
};
const SB_URL = 'https://hxnptpndukqivjewwxnj.supabase.co',
  SB_KEY = 'sb_publishable_jRnM6-6jhF_T0BZHPMjnhg_rGkdS-u0',
  SB_LIB = 'vendor/supabase-2.45.4.js', // hébergée avec le site (vendor/README.md)
  SB_SESSION = `sb-${new URL(SB_URL).hostname.split('.')[0]}-auth-token`; // clé où la bibliothèque garde la session
function cloudSoon() {
  if (!cloud.ready || !cloud.api) return;
  clearTimeout(cloud.t);
  cloud.t = setTimeout(() => {
    cloud.t = 0;
    cloudPush();
  }, 1200);
}
/** Appli mise en arrière-plan (souvent fermée ensuite sans autre signal) : l'envoi en attente part tout de suite. */
function cloudFlush() {
  if (!cloud.t) return;
  clearTimeout(cloud.t);
  cloud.t = 0;
  cloudPush();
}
/** Safari sur iPhone, hors appli installée : il efface les données d'un site qu'on n'a pas ouvert depuis 7 jours. */
const safariTab = () => typeof navigator !== 'undefined' && /** @type {any} */ (navigator).standalone === false;
/** Clé à part (jamais celle de la progression) : une remise à zéro pas encore écrite survit à la fermeture. */
const RESET_KEY = 'hanko-kana-reset';
/** Remise à zéro pas encore écrite en ligne : { id : compte visé, at : date }, ou null. */
function pendingReset() {
  try {
    return JSON.parse(localStorage.getItem(RESET_KEY)) || cloud.reset;
  } catch (e) {
    return cloud.reset; // stockage indisponible : gardée en mémoire seulement
  }
}
function setPendingReset(r) {
  cloud.reset = r;
  try {
    if (r) localStorage.setItem(RESET_KEY, JSON.stringify(r));
    else localStorage.removeItem(RESET_KEY);
  } catch (e) {}
}
/** La remise à zéro en attente, si elle vise ce compte. */
const resetFor = api => {
  const r = pendingReset();
  return r && r.id === api.id ? r : null;
};
/** Écrite (ou dépassée) : on l'oublie, sauf si une nouvelle remise à zéro a eu lieu entre-temps. */
function forgetReset(done) {
  const r = pendingReset();
  if (r && r.id === done.id && r.at === done.at) setPendingReset(null);
}
/** Progression en texte comparable : l'ordre des clés (que Supabase ne garde pas) ne compte pas. */
const canon = v =>
  JSON.stringify(v, (k, x) =>
    x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x,
  );
/** Pendant un envoi : si la version en ligne apporte du neuf, le fusionne ici et réaffiche l'Accueil. */
function absorb(lu) {
  const m = merge(S, lu);
  if (canon(m) === canon(S)) return;
  replaceState(m);
  saveLocal();
  // Accueil seulement : réafficher les Réglages effacerait une saisie en cours (code de secours, mot de passe).
  if (accueil()) ui.render();
}
/**
 * Un autre onglet du même navigateur vient d'enregistrer (évènement « storage ») : sa progression est réunie avec
 * celle d'ici, sinon la prochaine sauvegarde de cet onglet l'écraserait. Une remise à zéro voulue s'applique aussi ici.
 * @param {{ key: string | null, newValue: string | null }} e
 */
function ongletVoisin(e) {
  if (e.key !== KEY || !e.newValue) return;
  let v = null;
  try {
    v = readSave(JSON.parse(e.newValue));
  } catch (x) {} // texte illisible : on garde la progression d'ici
  if (!v) return;
  const vide = !Object.keys(v.learned).length && !v.xp && (v.at || 0) > (S.at || 0);
  const m = vide ? Object.assign(fresh(), v) : merge(S, v);
  if (canon(m) === canon(S)) return;
  replaceState(m);
  if (canon(m) !== canon(v)) saveLocal();
  if (accueil()) ui.render();
}
async function cloudPush() {
  const api = cloud.api;
  if (!api) return;
  if (cloud.busy) {
    cloud.dirty = true;
    return;
  }
  cloud.busy = true;
  cloud.st = 'sync';
  paintCloud();
  try {
    const lu = readSave(await api.get()); // lecture impossible : on n'écrit rien
    if (api === cloud.api) {
      // (sinon le compte a changé pendant la lecture : rien à écrire ici)
      const reset = resetFor(api);
      // remise à zéro : elle remplace la version en ligne, sauf si on y a enregistré depuis (autre appareil)
      const replace = !!reset && !(lu && lu.at > reset.at);
      if (lu && !replace) absorb(lu);
      await api.put(S);
      if (reset) forgetReset(reset);
      if (replace) cloud.gen++;
      cloud.st = 'ok';
      cloud.last = Date.now();
    }
  } catch (e) {
    cloud.st = e && e.code === 'revoked' ? 'local' : 'err';
  }
  cloud.busy = false;
  if (cloud.dirty) {
    cloud.dirty = false;
    cloudPush();
  } else paintCloud();
}
/** L'Accueil, ou l'écran « Par où commencer ? » qui prend sa place tant qu'il n'y a aucune progression. */
const accueil = () => ['home', 'depart'].includes(ui.view());
/** Un compte est relié à cet appareil et sa progression n'a pas encore été lue : l'Accueil attend avant de proposer un
 *  point de départ. */
const chargement = () =>
  !cloud.lu &&
  !natif &&
  typeof window !== 'undefined' &&
  ((!!window.claude && typeof window.claude.use === 'function') || sessionGardee());
/** Première lecture terminée, réussie ou non. */
function premiereLecture() {
  if (cloud.lu) return;
  const attendait = chargement();
  cloud.lu = true;
  if (attendait && accueil()) ui.render();
}
async function cloudPull() {
  await relire();
  premiereLecture();
}
async function relire() {
  const api = cloud.api;
  if (!api) return;
  const gen = cloud.gen;
  let rem;
  try {
    rem = await api.get();
  } catch (e) {
    cloud.st = 'err';
    paintCloud();
    return;
  }
  if (api !== cloud.api) return;
  if (resetFor(api) || gen !== cloud.gen) {
    // remise à zéro en attente, ou écrite pendant cette lecture : cloudPush relit et décide
    cloud.ready = true;
    return cloudPush();
  }
  const lu = readSave(rem);
  if (lu) {
    const m = merge(S, lu),
      same = JSON.stringify(m) === JSON.stringify(rem);
    replaceState(m);
    saveLocal();
    if (['home', 'depart', 'set', 'res', 'rushres'].includes(ui.view())) ui.render();
    cloud.ready = true;
    if (!same) return cloudPush();
  } else if (Object.keys(S.learned).length || S.xp) {
    cloud.ready = true;
    return cloudPush();
  }
  cloud.ready = true;
  cloud.st = 'ok';
  cloud.last = Date.now();
  paintCloud();
}
async function cloudInit() {
  if (natif) {
    // appli iPhone : pas de compte pour l'instant (natif/README.md), la progression reste sur l'appareil
    cloud.mode = cloud.st = 'natif';
    return paintCloud();
  }
  if (window.claude && typeof window.claude.use === 'function') {
    cloud.mode = 'claude';
    const to = setTimeout(() => {
      if (!cloud.ready && cloud.api) {
        cloud.st = 'err';
        paintCloud();
      }
    }, 10000);
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const id = db && user ? await user.id() : null;
      if (!id) {
        premiereLecture();
        return clearTimeout(to);
      }
      const ref = db.doc('data/users/' + id + '/progress');
      cloud.api = {
        id,
        get: async () => {
          const s = await ref.get();
          if (!s.exists) return null;
          try {
            return JSON.parse(s.data().data);
          } catch (e) {
            return null;
          }
        },
        put: st => ref.set({ v: 1, at: st.at || Date.now(), data: JSON.stringify(st) }),
      };
      cloud.st = 'sync';
      paintCloud();
      await cloudPull();
    } catch (e) {
      cloud.st = 'local';
    }
    premiereLecture();
    clearTimeout(to);
    paintCloud();
    return;
  }
  cloud.mode = 'sb';
  cloud.st = 'anon';
  try {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('error') || h.get('error_code')) {
      const c = h.get('error_code') || '';
      cloud.msg = /otp_expired|invalid/i.test(c + h.get('error_description'))
        ? 'Ce lien a expiré ou a déjà été utilisé. Chaque nouvel e-mail annule le précédent : redemande un e-mail une seule fois et ouvre uniquement le plus récent.'
        : 'La connexion par lien a échoué. Réessaie, ou utilise l’e-mail et le mot de passe.';
      history.replaceState(null, '', location.pathname + location.search);
      ui.go('set');
    }
  } catch (e) {}
  if (accueil() || ui.view() === 'set') ui.render();
  if ('serviceWorker' in navigator && location.protocol === 'https:')
    navigator.serviceWorker.register('sw.js').catch(() => {});
  // sans session ni lien reçu par e-mail, la bibliothèque de connexion n'est pas chargée (elle l'est à la connexion)
  if (window.supabase || sessionGardee() || /access_token|type=recovery/.test(location.hash)) await ouvrirSb();
}
/** Une session enregistrée par la bibliothèque Supabase sur cet appareil. */
function sessionGardee() {
  try {
    return !!localStorage.getItem(SB_SESSION);
  } catch (e) {
    return false;
  }
}
/** @type {Promise<boolean> | null} */
let ouverture = null;
/** Charge la bibliothèque de connexion et retrouve la session, une seule fois. Faux si elle n'a pas pu être chargée. */
function ouvrirSb() {
  return (ouverture ||= brancherSb().catch(() => {
    ouverture = null; // réessayer à la prochaine demande, ou au retour du réseau
    cloud.st = sessionGardee() ? 'off' : 'anon';
    paintCloud();
    if (ui.view() === 'set') ui.render();
    return false;
  }));
}
async function brancherSb() {
  if (!window.supabase)
    await new Promise((ok, ko) => {
      const sc = document.createElement('script');
      sc.src = SB_LIB;
      sc.onload = ok;
      sc.onerror = () => {
        sc.remove();
        ko(new Error('bibliothèque de connexion introuvable'));
      };
      document.head.appendChild(sc);
    });
  if (cloud.st === 'off') cloud.st = 'anon'; // chargée après coup, au retour du réseau
  if (!cloud.sb) {
    cloud.sb = window.supabase.createClient(SB_URL, SB_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' },
    });
    cloud.sb.auth.onAuthStateChange((ev, ses) => {
      if (ev === 'PASSWORD_RECOVERY') {
        cloud.recovery = true;
        cloud.msg = '';
        ui.go('set');
      }
      setTimeout(() => {
        sbSession(ses);
        if (ev === 'PASSWORD_RECOVERY') ui.render();
      }, 0);
    });
  }
  const r = await cloud.sb.auth.getSession();
  sbSession(r.data && r.data.session);
  return true;
}
function sbSession(ses) {
  const uid = ses && ses.user ? ses.user.id : null;
  if (uid === cloud.uid && cloud.api !== undefined && (uid ? cloud.api : true)) return;
  cloud.uid = uid;
  cloud.ready = false;
  if (!uid) {
    cloud.api = null;
    cloud.st = 'anon';
    cloud.lu = true; // aucun compte relié : rien à attendre
    paintCloud();
    if (ui.view() === 'set' || accueil()) ui.render();
    return;
  }
  cloud.email = ses.user.email || cloud.email;
  cloud.step = '';
  cloud.msg = '';
  const sb = cloud.sb;
  cloud.api = {
    id: uid,
    get: async () => {
      const { data, error } = await sb.from('progress').select('data').eq('user_id', uid).maybeSingle();
      if (error) throw error;
      return data ? data.data : null;
    },
    put: async st => {
      const { error } = await sb
        .from('progress')
        .upsert({ user_id: uid, data: st, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
  };
  cloud.st = 'sync';
  paintCloud();
  if (ui.view() === 'set' || accueil()) ui.render();
  cloudPull();
}
const authErr = e => {
  const m = (e && e.message) || '';
  if (/invalid login credentials/i.test(m))
    return 'E-mail ou mot de passe incorrect. Si ton compte a été créé avec un code ou un lien, définis d’abord un mot de passe (« Mot de passe oublié ? » ou depuis un appareil déjà connecté).';
  if (/already registered|already exists/i.test(m)) return 'Un compte existe déjà avec cette adresse : connecte-toi.';
  if (/email not confirmed/i.test(m))
    return 'Adresse pas encore confirmée : ouvre le lien reçu par e-mail, puis reconnecte-toi ici.';
  if (/password.*(short|least|characters)|weak/i.test(m))
    return 'Mot de passe trop faible : au moins 8 caractères, avec lettres et chiffres.';
  if (/rate|seconds|too many/i.test(m)) return 'Trop de tentatives : patiente une minute avant de réessayer.';
  return 'Opération impossible pour le moment. Vérifie ta connexion et réessaie.';
};
const redir = () => location.origin + location.pathname;
async function sbLogin(form, act) {
  for (const b of form.querySelectorAll('button')) b.disabled = true;
  cloud.msg = '';
  const saisie = form.querySelector('#lmail');
  if (saisie) cloud.email = saisie.value.trim(); // gardée dans le champ si la connexion échoue
  if (!(await ouvrirSb())) {
    cloud.msg = 'Connexion impossible pour le moment. Vérifie ta connexion à Internet et réessaie.';
    return ui.render();
  }
  const sb = cloud.sb;
  try {
    if (cloud.tab !== 'code') {
      const email = (form.querySelector('#lmail').value || '').trim(),
        pw = (form.querySelector('#lpw') || {}).value || '';
      if (!email) throw { message: '' };
      cloud.email = email;
      if (act === 'forgot') {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: redir() });
        if (error) throw error;
        cloud.msg =
          'Si un compte existe, tu vas recevoir un e-mail. Ouvre le lien, puis choisis ton nouveau mot de passe.';
      } else if (act === 'signup') {
        if (pw.length < 8) throw { message: 'password short' };
        const { data, error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: redir() } });
        if (error) throw error;
        if (data && data.user && data.user.identities && !data.user.identities.length)
          throw { message: 'already registered' };
        if (!data.session)
          cloud.msg =
            'Compte créé ! Ouvre le lien de confirmation reçu par e-mail (sur n’importe quel appareil), puis reviens ici et connecte-toi.';
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password: pw });
        if (error) throw error;
      }
    } else if (cloud.step !== 'code') {
      const email = form.querySelector('#lmail').value.trim();
      if (!email) throw { message: '' };
      cloud.email = email;
      const { error } = await sb.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true, emailRedirectTo: redir() },
      });
      if (error) throw error;
      cloud.step = 'code';
      cloud.msg = 'Regarde ta boîte mail (et les indésirables), puis ouvre le lien reçu dans ce même navigateur.';
    } else if (form.querySelector('#lcode')) {
      // code reçu par e-mail : champ masqué tant qu'aucun SMTP personnalisé n'envoie le code (voir accountV)
      const token = form.querySelector('#lcode').value.replace(/\s/g, '');
      if (!token) throw { message: '' };
      const { error } = await sb.auth.verifyOtp({ email: cloud.email, token, type: 'email' });
      if (error) cloud.msg = 'Code invalide ou expiré. Redemande un code si besoin.';
    }
  } catch (e) {
    cloud.msg = e && e.message ? authErr(e) : 'Renseigne ton adresse e-mail.';
  }
  ui.render();
}
async function sbSetPw(form) {
  const sb = cloud.sb,
    pw = form.querySelector('#npw').value;
  for (const b of form.querySelectorAll('button')) b.disabled = true;
  if (pw.length < 8) {
    cloud.msg = 'Mot de passe trop faible : au moins 8 caractères.';
    return ui.render();
  }
  const { error } = await sb.auth.updateUser({ password: pw });
  cloud.msg = error
    ? authErr(error)
    : 'Mot de passe enregistré. Tu peux maintenant te connecter avec ton e-mail et ce mot de passe sur tous tes appareils.';
  cloud.recovery = false;
  cloud.pwOpen = false;
  ui.render();
}
/** Ferme la session de cet appareil seulement : les autres restent connectés, la progression reste ici. */
const sbLogout = () => cloud.sb && cloud.sb.auth.signOut({ scope: 'local' });
async function sbDelete() {
  const sb = cloud.sb;
  if (!sb) return;
  const { error } = await sb.rpc('delete_user');
  if (error) {
    cloud.msg = 'Suppression impossible pour le moment. Réessaie plus tard.';
    return ui.render();
  }
  cloud.api = null; // un envoi en cours ne doit plus rien lire ni écrire pour ce compte
  await sbLogout();
  replaceState(fresh());
  saveLocal();
  ui.home(); // « ← Retour » mène ensuite à l'Accueil, comme après « Effacer ma progression »
  cloud.msg = 'Ton compte et ta progression en ligne ont été supprimés.';
  ui.render();
}
/**
 * Remise à zéro voulue (Réglages → Effacer). Compte connecté : la prochaine écriture remplace la version en ligne
 * au lieu de la fusionner, sinon l'ancienne progression reviendrait. Sans compte : cet appareil seulement.
 */
function resetProgress() {
  replaceState(fresh());
  save();
  if (cloud.api) setPendingReset({ id: cloud.api.id, at: S.at });
}
/** Retour sur l'appli ou du réseau : on relit la version en ligne ; la connexion laissée en plan hors ligne reprend. */
function reprendre() {
  if (cloud.api) {
    if (!cloud.busy) cloudPull();
  } else if (cloud.st === 'off') ouvrirSb();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') reprendre();
});
if (typeof window !== 'undefined') {
  window.addEventListener('online', reprendre);
  window.addEventListener('storage', ongletVoisin);
}
const syncAt = () =>
  cloud.last
    ? ' · synchro à ' + new Date(cloud.last).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : '';
const cloudText = () =>
  !stockage.ok
    ? 'Attention : cet appareil n’arrive pas à enregistrer ta progression (mémoire pleine ou navigation privée). Copie le code de secours ci-dessous avant de fermer Hanko.'
    : etats()[cloud.st];
const etats = () => ({
  ok:
    cloud.mode === 'sb'
      ? `Sauvegardée sur ton compte (${cloud.email})${syncAt()}.`
      : `Sauvegardée automatiquement sur ton compte Claude${syncAt()}.`,
  sync: 'Synchronisation en cours…',
  err: 'Serveur injoignable pour l’instant : ta progression est gardée sur cet appareil et sera synchronisée dès que possible.',
  anon: safariTab()
    ? 'Progression enregistrée sur cet appareil uniquement. Attention : Safari efface les données d’un site que tu n’as pas ouvert depuis 7 jours. Pour la garder, ajoute Hanko à ton écran d’accueil (Partager, puis « Sur l’écran d’accueil ») ou crée un compte gratuit dans Réglages.'
    : 'Progression enregistrée sur cet appareil uniquement. Crée un compte gratuit dans Réglages pour la sauvegarder en ligne.',
  off: 'Hors ligne : progression gardée sur cet appareil.',
  natif: TN.sauvegarde,
  local: 'Progression enregistrée sur cet appareil uniquement.',
});
function paintCloud() {
  for (const e of document.querySelectorAll('[data-cloud]')) e.textContent = cloudText();
}

export {
  bindUI,
  chargement,
  cloud,
  save,
  cloudSoon,
  cloudPush,
  cloudFlush,
  cloudPull,
  resetProgress,
  cloudInit,
  ongletVoisin,
  sbLogin,
  sbSetPw,
  sbLogout,
  sbDelete,
  cloudText,
  paintCloud,
  SB_URL,
};
