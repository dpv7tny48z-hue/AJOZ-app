/* Proyecto de Supabase de AJOZ. La clave "publishable" es pública: es segura en la web. */
window.AJOZ_CONFIG = {
  SUPABASE_URL: "https://ixiqjvcfojhyphyvktll.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_5hM9gKED-DP4evXlb_wN0g_xo3zkx0r"
};

/* Vigía: si la app no conecta en 12 s, ofrece reintentar limpiando la copia guardada. */
(function () {
  if (location.pathname.indexOf("/control") === 0) return;
  setTimeout(function () {
    if (window.AJOZ_CONECTADO || document.getElementById("ajozEntrar")) return;
    var d = document.createElement("div");
    d.style.cssText = "position:fixed;left:16px;right:16px;bottom:24px;z-index:10000;background:#2f2f2f;color:#f6f1e2;border-radius:24px;padding:18px;text-align:center;font-family:Newsreader,Georgia,serif;font-size:16px;box-shadow:0 8px 30px rgba(0,0,0,.3)";
    d.innerHTML = "No se ha podido conectar. Revisa que tienes internet.<br><button style='margin-top:12px!important;border:0!important;border-radius:999px!important;padding:12px 26px!important;background:#c9a65b!important;color:#1b1b1b!important;-webkit-text-fill-color:#1b1b1b!important;box-shadow:none!important;font-family:\"Barlow Condensed\",sans-serif;font-size:17px;text-transform:uppercase;letter-spacing:.04em'>Volver a intentar</button>";
    d.querySelector("button").onclick = function () {
      var fin = function () { location.replace(location.pathname + "?r=" + Date.now()); };
      try {
        Promise.all([
          navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(function (r) { return Promise.all(r.map(function (x) { return x.unregister(); })); }) : 0,
          window.caches ? caches.keys().then(function (k) { return Promise.all(k.map(function (x) { return caches.delete(x); })); }) : 0
        ]).then(fin, fin);
      } catch (e) { fin(); }
    };
    document.body.appendChild(d);
  }, 12000);
})();
