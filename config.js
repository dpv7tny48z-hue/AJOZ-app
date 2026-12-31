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

/* ===== Actualización automática + botón de refrescar (no para /control) ===== */
(function () {
  if (/\/control/.test(location.pathname)) return;
  function limpiarYRecargar() {
    try { sessionStorage.removeItem("ajozReinicio"); } catch (e) {}
    Promise.all([
      navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(function (r) { return Promise.all(r.map(function (x) { return x.unregister(); })); }) : 0,
      window.caches ? caches.keys().then(function (k) { return Promise.all(k.map(function (x) { return caches.delete(x); })); }) : 0
    ]).catch(function () {}).then(function () {
      if (!window.AJOZ_CONECTADO) { try { Object.keys(localStorage).filter(function (k) { return /^sb-/.test(k); }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {} }
      location.replace(location.pathname + "?v=" + Date.now());
    });
  }
  window.AJOZ_REFRESCAR = limpiarYRecargar;
  // 1. Cada vez que se abre o se vuelve a la app, busca la versión nueva y la pone sola
  if (navigator.serviceWorker) {
    var recargando = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () { if (recargando) return; recargando = true; location.reload(); });
    var buscar = function () { navigator.serviceWorker.getRegistrations().then(function (r) { r.forEach(function (x) { x.update().catch(function () {}); }); }); };
    addEventListener("load", buscar);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") buscar(); });
  }
  // 2. Botón ↻ arriba a la izquierda
  function boton() {
    if (document.getElementById("ajozRefresh")) return;
    var b = document.createElement("button");
    b.id = "ajozRefresh"; b.type = "button"; b.title = "Actualizar la app"; b.setAttribute("aria-label", "Actualizar la app");
    b.textContent = "↻";
    b.style.cssText = "position:absolute;top:calc(env(safe-area-inset-top,0px) + 10px);left:10px;z-index:100000;width:40px;height:40px;border-radius:50%;border:0;background:#ede6db;color:#2b2622;font-size:22px;line-height:40px;padding:0;cursor:pointer;box-shadow:-1.5px -1.5px 0 rgba(255,255,255,.6),2px 3px 4px rgba(0,0,0,.3)";
    b.onclick = function () { b.textContent = "…"; limpiarYRecargar(); };
    document.body.appendChild(b);
  }
  if (document.body) boton(); else addEventListener("DOMContentLoaded", boton);
})();

/* tras 20 s sin conectar: el aviso dice en qué paso se quedó y el botón limpia de verdad */
(function () {
  if (/\/control/.test(location.pathname)) return;
  setTimeout(function () {
    if (window.AJOZ_CONECTADO || document.getElementById("ajozEntrar")) return;
    var m = document.getElementById("lMsg"); if (!m) return;
    m.textContent = "No se ha podido abrir (" + (window.AJOZ_PASO || "sin cargar") + "). Toca aquí para arreglarlo.";
    m.onclick = function () { m.textContent = "Arreglando…"; (window.AJOZ_REFRESCAR || function () { location.reload(); })(); };
  }, 20000);
})();
