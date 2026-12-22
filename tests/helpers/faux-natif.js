// Faux iPhone injecté avant le chargement de la page : le `window.Capacitor` que pose l'appli (natif/), avec des
// préférences en mémoire. Les appels sont notés dans window.__iphone.appels, les préférences dans .prefs.
// Sérialisé par Playwright : ne dépend que de son argument.
export function fauxNatif({ prefs = {}, autorise = true } = {}) {
  const F = (window.__iphone = { prefs: { ...prefs }, appels: [], prevus: [] });
  const REPONSES = {
    'Preferences.get': o => ({ value: F.prefs[o.key] ?? null }),
    'Preferences.set': o => void (F.prefs[o.key] = o.value),
    'LocalNotifications.checkPermissions': () => ({ display: autorise ? 'granted' : 'denied' }),
    'LocalNotifications.requestPermissions': () => ({ display: autorise ? 'granted' : 'denied' }),
    'LocalNotifications.cancel': o => {
      F.prevus = F.prevus.filter(n => !o.notifications.some(x => x.id === n.id));
    },
    'LocalNotifications.schedule': o => {
      const neufs = o.notifications.map(n => ({ ...n, schedule: { at: n.schedule.at.toISOString() } }));
      F.prevus = [...F.prevus.filter(n => !neufs.some(x => x.id === n.id)), ...neufs].sort((a, b) => a.id - b.id);
      return { notifications: [] };
    },
  };
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => 'ios',
    nativePromise: async (plugin, methode, options) => {
      const nom = `${plugin}.${methode}`;
      F.appels.push(nom + (plugin === 'Haptics' ? ':' + (options.style || options.type) : ''));
      return REPONSES[nom] ? REPONSES[nom](options) : {};
    },
  };
}
