/* ---------- avant le premier affichage : est-ce la première ouverture de la journée ? ----------
   Petit script chargé avant la page (pas un module, qui arriverait après) : la classe `premiere` garde l'Accueil caché
   et montre la plaque du logo dès la première image, puis src/ui/ouverture.js joue le tour de Koï. Le jour est retenu à
   part de la sauvegarde, sur cet appareil. Dans l'appli iPhone (`natif`), la plaque prend le relais de l'écran de
   lancement à chaque ouverture (styles.css). */
(() => {
  const page = document.documentElement;
  const C = window.Capacitor;
  if (C && typeof C.isNativePlatform === 'function' && C.isNativePlatform()) page.classList.add('natif');
  try {
    const jour = new Date().toDateString();
    if (localStorage.getItem('hanko-kana-ouverture') === jour) return;
    localStorage.setItem('hanko-kana-ouverture', jour); // refusé (stockage bloqué) : pas d'ouverture animée
    // lien reçu par e-mail (#…) : l'écran demandé d'abord ; « Réduire les animations » : rien ne bouge
    if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    page.classList.add('premiere');
  } catch {}
})();
