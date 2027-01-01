/* AJOZ · versión propia: sustituye a Claude por Supabase (datos, fotos e IA). */
import { createClient } from "./lib/supabase.mjs";
const C = window.AJOZ_CONFIG || {};
// en el iPhone, a veces una petición se queda colgada para siempre (al volver a la app): se corta a los 12 s y se reintenta
const fetchSeguro = (url, opt = {}) => {
  if (/\/realtime\//.test(String(url))) return fetch(url, opt);
  const intento = n => { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 12000);
    if (opt.signal) opt.signal.addEventListener("abort", () => ac.abort());
    return fetch(url, { ...opt, signal: ac.signal }).finally(() => clearTimeout(t))
      .catch(e => { if (n > 0 && !(opt.signal && opt.signal.aborted)) return new Promise(r => setTimeout(r, 800)).then(() => intento(n - 1)); throw e; }); };
  return intento(2);
};
const sb = createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { lock: async (n, t, f) => f(), detectSessionInUrl: true }, global: { fetch: fetchSeguro } });
window.AJOZ_BLOB = C.SUPABASE_URL + "/storage/v1/object/public/fotos/";

/* ---- acceso: cada restaurante crea su cuenta (correo + contraseña) y sus datos quedan separados ---- */
let UID = null;
/* CIF, NIF o NIE españoles (si el país es España). */
function docValido(v) {
  v = String(v || "").toUpperCase().replace(/[\s.-]/g, "");
  const L = "TRWAGMYFPDXBNJZSQVHLCKE";
  if (/^[0-9]{8}[A-Z]$/.test(v)) return L[+v.slice(0, 8) % 23] === v[8];
  if (/^[XYZ][0-9]{7}[A-Z]$/.test(v)) return L[+("XYZ".indexOf(v[0]) + v.slice(1, 8)) % 23] === v[8];
  if (/^[ABCDEFGHJNPQRSUVW][0-9]{7}[0-9A-J]$/.test(v)) {
    let a = 0, b = 0; for (let k = 1; k < 8; k++) { const n = +v[k]; if (k % 2) { const d = n * 2; b += d > 9 ? d - 9 : d } else a += n }
    const c = (10 - (a + b) % 10) % 10, f = v[8];
    return f === String(c) || f === "JABCDEFGHI"[c];
  }
  return false;
}
/* El pulpo mueve cada pata por separado; la cabeza queda quieta. */
function animaPulpo(w) {
  if (!w || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const D = [3.1, 3.7, 2.9, 3.4, 3.9, 3.0, 3.6, 3.3], A = [1.6, 1.3, 1.8, 1.4, 1.2, 1.7, 1.4, 1.5], base = w.querySelector("img"); let css = "";
  const capa = (mask, anim) => { const im = new Image(); im.src = "pulpo.png"; im.alt = ""; im.style.cssText = `position:absolute;left:0;top:0;width:100%;height:auto;transform-origin:50% 33%;pointer-events:none;-webkit-mask:${mask};mask:${mask};${anim || ""}`; w.appendChild(im); };
  for (let i = 0; i < 8; i++) { const a = i * 45 - 28.5; capa(`conic-gradient(from ${a}deg at 50% 33%,transparent 0deg,#000 10deg,#000 47deg,transparent 57deg,transparent 360deg)`, `animation:ajozPata${i} ${D[i]}s ease-in-out ${-i * .45}s infinite alternate`); css += `@keyframes ajozPata${i}{from{transform:rotate(-${A[i]}deg)}to{transform:rotate(${A[i]}deg)}}`; }
  capa("radial-gradient(ellipse 19% 26% at 50% 33%,#000 70%,transparent 100%)");
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); base.style.visibility = "hidden";
}
function nuevaClave() {
  return new Promise(res => {
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;inset:0;z-index:9999;background-color:#ede6db!important;background-image:url('data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .25 0 0 0 0 .15 0 0 0 .22 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n);background-blend-mode:multiply!important;color:#1b1b1b;display:grid;place-items:center;font-family:Newsreader,Georgia,serif;padding:20px";
    const I = "padding:12px;font-size:16px;width:100%;box-sizing:border-box;border:0;border-bottom:1px solid #0d0d0d;background:transparent";
    d.innerHTML = `<form style="max-width:380px;width:100%;text-align:center;display:grid;gap:12px"><img src="pulpo.png" alt="" style="width:130px;margin:auto"><h2 style="margin:0;color:#1621a8">Nueva contraseña</h2>
      <input type="password" class="a" required minlength="6" placeholder="Contraseña nueva (mín. 6)" autocomplete="new-password" style="${I}">
      <input type="password" class="b" required minlength="6" placeholder="Repítela" autocomplete="new-password" style="${I}">
      <button style="padding:14px;font-size:16px;border-radius:30px;border:1px solid #0d0d0d;background:#e4ffa8;cursor:pointer">Guardar y entrar</button><p class="e" style="color:#c00;margin:0"></p></form>`;
    document.body.appendChild(d);
    const f = d.querySelector("form"), e = f.querySelector(".e");
    f.onsubmit = async ev => {
      ev.preventDefault(); const a = f.querySelector(".a").value;
      if (a !== f.querySelector(".b").value) { e.textContent = "Las dos contraseñas no coinciden."; return; }
      const { error } = await sb.auth.updateUser({ password: a });
      if (error) { e.textContent = "No se ha podido guardar. Pide otro enlace."; return; }
      history.replaceState(null, "", location.pathname); d.remove(); res();
    };
  });
}
window.AJOZ_PASO = "cargado";
async function entrar() {
  window.AJOZ_PASO = "sesion";
  const recupera = /type=recovery/.test(location.hash + location.search);
  if (recupera) await new Promise(r => setTimeout(r, 600));
  const ses = await Promise.race([sb.auth.getSession(), new Promise(r => setTimeout(() => r(null), 8000))]).catch(() => null);
  if (!ses) {
    // la sesión guardada se ha quedado atascada: se borra y se vuelve a entrar con correo y contraseña
    if (!sessionStorage.getItem("ajozReinicio")) {
      sessionStorage.setItem("ajozReinicio", "1");
      Object.keys(localStorage).filter(k => /^sb-/.test(k)).forEach(k => localStorage.removeItem(k));
      location.reload(); await new Promise(() => {});
    }
  } else sessionStorage.removeItem("ajozReinicio");
  window.AJOZ_PASO = ses ? "sesion-ok" : "sesion-atascada";
  const data = (ses && ses.data) || {};
  if (data.session && recupera) { await nuevaClave(); UID = data.session.user.id; return; }
  if (data.session) { UID = data.session.user.id; return; }
  await new Promise(res => {
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;inset:0;z-index:9999;display:grid;place-items:center;font-family:system-ui;padding:20px;overflow:auto";
    const I = "padding:12px;font-size:16px;width:100%;box-sizing:border-box;border:0;border-bottom:1px solid #0d0d0d;background:transparent";
    d.innerHTML = `<form id="ajozEntrar" style="max-width:420px;width:100%;text-align:center;display:grid;gap:12px;margin:auto">
      <span class="pulpoVivo" style="position:relative;display:block;width:170px;margin:auto;line-height:0"><img src="pulpo.png" alt="" style="width:100%;display:block"></span><div style="margin:6px 0 0;line-height:1"><span class="marca" style="font-family:Rubik,sans-serif!important;font-weight:500!important;font-size:clamp(64px,20vw,110px)!important;letter-spacing:-.02em!important;color:#ede6db!important;-webkit-text-fill-color:#ede6db!important;text-shadow:rgba(255,255,255,.75) -1.5px -1.5px 0,rgba(0,0,0,.4) 2px 3px 3px,rgba(0,0,0,.25) 0 0 1px!important">AJOZ</span></div>
      <div class="lema" style="margin:4px 0 14px">
        <p style="margin:0 0 6px;font-family:'Barlow Condensed',sans-serif!important;font-size:38px!important;line-height:1!important;font-weight:300!important;letter-spacing:.02em!important;color:#1b1b1b">POR FIN, COCINAS COMO UN PULPO.</p>
        <p style="margin:0 0 10px;font-size:17px;line-height:1.5;color:#1b1b1b">Stock, recetas, escandallos, mermas y equipo.<br>Todo a la vez, desde el móvil.</p>
        <p style="margin:0;font-family:'Barlow Condensed',sans-serif!important;font-size:14px!important;letter-spacing:.12em!important;text-transform:uppercase;color:#1b1b1b;font-weight:400!important">«Ocho brazos y una sola cocina» · De una cocinera para cocineros</p>
      </div>
      <p class="t" style="margin:0">Entra en tu empresa</p>
      <div class="alta" style="display:none;gap:12px;text-align:left">
        <b style="color:#1621a8;margin-top:6px">1 · Datos de la empresa</b>
        <input name="comercial" placeholder="Nombre comercial (el del restaurante) *" style="${I}">
        <input name="razon" placeholder="Razón social *" style="${I}">
        <input name="cif" placeholder="CIF / NIF *" autocapitalize="characters" style="${I}">
        <input name="direccion" placeholder="Dirección *" autocomplete="street-address" style="${I}">
        <div style="display:grid;grid-template-columns:1fr 2fr;gap:12px"><input name="cp" placeholder="C. P. *" inputmode="numeric" style="${I}"><input name="ciudad" placeholder="Población *" style="${I}"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><input name="provincia" placeholder="Provincia" style="${I}"><input name="pais" value="España" placeholder="País" style="${I}"></div>
        <input name="telefono" type="tel" placeholder="Teléfono *" autocomplete="tel" style="${I}">
        <select name="tipo" style="${I}"><option value="">Tipo de negocio</option><option>Restaurante</option><option>Cafetería / brunch</option><option>Bar / tapas</option><option>Hotel</option><option>Catering</option><option>Obrador / pastelería</option><option>Panadería</option><option>Otro</option></select>
        <b style="color:#1621a8;margin-top:6px">2 · Acceso de la empresa</b>
      </div>
      <input type="email" required placeholder="Correo" autocomplete="email" style="${I}">
      <input type="password" required minlength="6" placeholder="Contraseña (mín. 6)" autocomplete="current-password" style="${I}">
      <input type="password" class="p2" placeholder="Repite la contraseña" autocomplete="new-password" style="${I};display:none">
<style>#ajozEntrar .acepto label.ck{display:flex!important;flex-direction:row!important;gap:10px;align-items:flex-start;font-size:14px;margin:0}#ajozEntrar .acepto label.ck input{width:20px!important;height:20px!important;min-height:0!important;flex:none;margin:2px 0 0!important;padding:0!important}</style>
      <div class="acepto" style="display:none;gap:12px;text-align:left">
        <b style="color:#1621a8;margin-top:6px">3 · Privacidad y consentimiento</b>
        <div style="max-height:220px;overflow:auto;border:1px solid #0d0d0d33;border-radius:12px;padding:12px;font-size:14px;line-height:1.5;background:#fff8">
          <b>Resumen de cómo tratamos tus datos</b>
          <ul style="padding-left:18px;margin:6px 0">
            <li><b>Tus datos son tuyos.</b> No se venden, no se comparten y no se usan para publicidad.</li>
            <li><b>Cada empresa, separada.</b> Ninguna otra empresa puede ver tu información; lo impide el propio servidor.</li>
            <li><b>Cifrado</b> en el envío (HTTPS) y en el almacenamiento (AES-256). Fotos privadas con enlaces que caducan.</li>
            <li><b>Dónde:</b> servidores en la Unión Europea (Irlanda).</li>
            <li><b>Inteligencia artificial:</b> las fotos de albaranes y recetas se envían solo para leerlas; no se usan para entrenar modelos.</li>
            <li><b>Tu equipo:</b> los datos de tus trabajadores que introduzcas (nombre, fichajes, horarios) los tratas tú como responsable; AJOZ actúa como encargado del tratamiento.</li>
            <li><b>Tus derechos:</b> pedir copia, corregir o borrar todos tus datos cuando quieras.</li>
          </ul>
          <a href="privacidad/" target="_blank" rel="noopener">Leer la política de privacidad completa</a>
        </div>
        <label class="ck"><input type="checkbox" name="c1" style="width:auto;margin-top:3px"> <span>He leído y acepto la <a href="privacidad/" target="_blank" rel="noopener">política de privacidad</a>. *</span></label>
        <label class="ck"><input type="checkbox" name="c2" style="width:auto;margin-top:3px"> <span>Acepto las condiciones de uso y que AJOZ trate los datos de mi empresa y de mi equipo como encargado del tratamiento, solo para dar el servicio. *</span></label>
        <label class="ck"><input type="checkbox" name="c3" style="width:auto;margin-top:3px"> <span>Quiero recibir novedades y mejoras de AJOZ por correo (opcional).</span></label>
        <b style="color:#1621a8;margin-top:6px">4 · Firma</b>
        <input name="firmante" placeholder="Nombre y apellidos de quien firma *" autocomplete="name" style="${I}">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><input name="dni" placeholder="DNI / NIE *" autocapitalize="characters" style="${I}"><input name="cargo" placeholder="Cargo (ej.: gerente)" style="${I}"></div>
        <span style="font-size:13px">Firma con el dedo o el ratón:</span>
        <canvas class="firma" width="600" height="200" style="width:100%;height:130px;background:#fff;border:1px solid #0d0d0d55;border-radius:12px;touch-action:none"></canvas>
        <button type="button" class="borraFirma" style="justify-self:end;background:none;border:0;text-decoration:underline;font-size:13px;cursor:pointer">Borrar firma</button>
      </div>
      <button class="ok" style="padding:14px;font-size:16px;border-radius:30px;border:1px solid #0d0d0d;background:#e4ffa8;cursor:pointer">Entrar</button>
      <button type="button" class="olvido" style="background:none;border:0;text-decoration:underline;font-size:14px;cursor:pointer;opacity:.8">¿Olvidaste la contraseña?</button>
      <button type="button" class="cambia" style="background:none;border:0;text-decoration:underline;font-size:15px;cursor:pointer">¿Empresa nueva? Date de alta</button>
      <p class="e" style="color:#c00;margin:0"></p></form>`;
    { const s = document.createElement("style"); s.textContent = "html body > div:has(#ajozEntrar){background-color:rgb(237,230,219)!important;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .25 0 0 0 0 .15 0 0 0 .22 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)!important;background-blend-mode:multiply!important}"; d.appendChild(s); } document.body.appendChild(d); window.AJOZ_PASO = "pantalla-entrar";
    try { animaPulpo(d.querySelector(".pulpoVivo")); } catch (_) {}
    const f = d.querySelector("form"), e = f.querySelector(".e"), A = f.querySelector(".alta"), q = n => f.querySelector(`[name=${n}]`);
    let alta = false, firmado = false;
    const cv = f.querySelector(".firma"), cx = cv.getContext("2d");
    cx.lineWidth = 3; cx.lineCap = "round"; cx.strokeStyle = "#0d0d0d";
    const pos = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height]; };
    let pinta = false;
    cv.addEventListener("pointerdown", ev => { pinta = true; cv.setPointerCapture(ev.pointerId); const [x, y] = pos(ev); cx.beginPath(); cx.moveTo(x, y); });
    cv.addEventListener("pointermove", ev => { if (!pinta) return; const [x, y] = pos(ev); cx.lineTo(x, y); cx.stroke(); firmado = true; });
    cv.addEventListener("pointerup", () => pinta = false);
    f.querySelector(".borraFirma").onclick = () => { cx.clearRect(0, 0, cv.width, cv.height); firmado = false; };
    f.querySelector(".cambia").onclick = () => {
      alta = !alta; A.style.display = alta ? "grid" : "none";
      f.querySelector(".p2").style.display = alta ? "" : "none"; f.querySelector(".olvido").style.display = alta ? "none" : ""; f.querySelector(".acepto").style.display = alta ? "grid" : "none";
      f.querySelector(".lema").style.display = alta ? "none" : ""; f.querySelector(".t").textContent = alta ? "Da de alta tu empresa. Después crearás a tu equipo." : "Entra en tu empresa";
      f.querySelector(".ok").textContent = alta ? "Crear mi empresa" : "Entrar";
      f.querySelector(".cambia").textContent = alta ? "Ya tengo cuenta: entrar" : "¿Empresa nueva? Date de alta";
      f.querySelector("input[type=password]").autocomplete = alta ? "new-password" : "current-password";
      e.textContent = ""; if (alta) q("comercial").focus();
    };
    f.querySelector(".olvido").onclick = async () => {
      const m = f.querySelector("input[type=email]").value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { e.style.color = "#c00"; e.textContent = "Escribe arriba tu correo y vuelve a pulsar «¿Olvidaste la contraseña?»."; f.querySelector("input[type=email]").focus(); return; }
      const { error } = await sb.auth.resetPasswordForEmail(m, { redirectTo: location.origin + location.pathname });
      e.style.color = error ? "#c00" : "#1621a8";
      e.textContent = error ? (/rate|seconds/i.test(error.message) ? "Espera un minuto y vuelve a intentarlo." : "No se ha podido enviar el correo. Inténtalo más tarde.") : "Si ese correo tiene cuenta, te hemos enviado un enlace para crear una contraseña nueva. Mira también en «Spam».";
    };
    f.onsubmit = async ev => {
      ev.preventDefault(); e.style.color = "#c00"; e.textContent = "";
      const m = f.querySelector("input[type=email]").value.trim(), p = f.querySelector("input[type=password]").value;
      if (alta) {
        const v = n => q(n).value.trim();
        const falta = [["comercial", "el nombre comercial"], ["razon", "la razón social"], ["cif", "el CIF / NIF"], ["direccion", "la dirección"], ["cp", "el código postal"], ["ciudad", "la población"], ["telefono", "el teléfono"]].find(([n]) => !v(n));
        if (falta) { e.textContent = "Falta " + falta[1] + "."; q(falta[0]).focus(); return; }
        const esp = /^espa/i.test(v("pais") || "España");
        if (esp && !docValido(v("cif"))) { e.textContent = "El CIF / NIF no es correcto. Revísalo."; q("cif").focus(); return; }
        if (esp && !/^[0-9]{5}$/.test(v("cp"))) { e.textContent = "El código postal debe tener 5 números."; q("cp").focus(); return; }
        if (p !== f.querySelector(".p2").value) { e.textContent = "Las dos contraseñas no coinciden."; return; }
        if (!q("c1").checked || !q("c2").checked) { e.textContent = "Para darte de alta tienes que aceptar la política de privacidad y las condiciones."; return; }
        if (!v("firmante")) { e.textContent = "Falta el nombre de quien firma."; q("firmante").focus(); return; }
        if (esp && !docValido(v("dni"))) { e.textContent = "El DNI / NIE de quien firma no es correcto."; q("dni").focus(); return; }
        if (!v("dni")) { e.textContent = "Falta el DNI / NIE de quien firma."; q("dni").focus(); return; }
        if (!firmado) { e.textContent = "Falta tu firma en el recuadro."; return; }
        const ok = f.querySelector(".ok"); ok.disabled = true; ok.textContent = "Creando tu empresa…";
        try {
          const { data: a, error: ea } = await sb.functions.invoke("registro", { body: { email: m, password: p, restaurante: v("comercial") } });
          if (ea || !a || !a.ok) { let c = ""; try { c = (await ea.context.json()).error } catch (_) {} e.textContent = c === "existe" ? "Ese correo ya tiene cuenta: pulsa «Ya tengo cuenta: entrar»." : c === "correo" ? "Revisa el correo." : c === "clave" ? "La contraseña necesita al menos 6 caracteres." : "No se pudo crear la cuenta. Inténtalo otra vez."; return; }
          const { data: r, error } = await sb.auth.signInWithPassword({ email: m, password: p });
          if (error) { e.textContent = "Empresa creada. Pulsa «Ya tengo cuenta: entrar»."; return; }
          UID = r.session.user.id;
          const empresa = { comercial: v("comercial"), razon: v("razon"), cif: v("cif").toUpperCase().replace(/[\s.-]/g, ""), direccion: v("direccion"), cp: v("cp"), ciudad: v("ciudad"), provincia: v("provincia"), pais: v("pais") || "España", telefono: v("telefono"), tipo: v("tipo"), email: m, alta: Date.now() };
          await sb.from("docs").upsert({ local: UID, col: "config", id: "empresa", data: empresa });
          const acepta = { privacidad: true, condiciones: true, encargado: true, novedades: q("c3").checked };
          await sb.from("consentimientos").insert({ local: UID, version: "2026-12", firmante: v("firmante"), documento: v("dni").toUpperCase().replace(/[\s.-]/g, ""), cargo: v("cargo"), empresa, acepta, firma: cv.toDataURL("image/png"), navegador: navigator.userAgent.slice(0, 300) });
          const { data: ya } = await sb.from("docs").select("id").eq("col", "config").eq("id", "ajustes").maybeSingle();
          if (!ya) await sb.from("docs").upsert({ local: UID, col: "config", id: "ajustes", data: { locales: [empresa.comercial] } });
          localStorage.setItem("mc_restaurante", empresa.comercial);
        } finally { ok.disabled = false; ok.textContent = alta ? "Crear mi empresa" : "Entrar"; }
        if (!UID) return;
      } else {
        const { data: r, error } = await sb.auth.signInWithPassword({ email: m, password: p });
        if (error) { e.textContent = /confirm/i.test(error.message) ? "Primero confirma la cuenta desde el correo que te enviamos." : "Correo o contraseña incorrectos."; return; }
        UID = r.session.user.id;
      }
      d.remove(); res();
    };
  });
}
window.AJOZ_CUENTA = {
  email: async () => (await sb.auth.getUser()).data.user?.email || "",
  id: async () => { await listo; return (await sb.auth.getUser()).data.user?.id || ""; },
  cambiarEmail: async (m) => { const { error } = await sb.auth.updateUser({ email: m }, { emailRedirectTo: location.origin + location.pathname }); return error ? error.message : null; },
  cambiarClave: async (p) => { const { error } = await sb.auth.updateUser({ password: p }); return error ? error.message : null; }
};
window.AJOZ_SALIR = async () => { await sb.auth.signOut(); location.reload(); };
{ const st = document.createElement("style"); st.id = "pulpo-off"; st.textContent = "html body #pulpoBtn,html body #pulpoChat{display:none!important}"; document.head.appendChild(st); }
const listo = entrar();
listo.then(() => { window.AJOZ_CONECTADO = true; window.AJOZ_PASO = "conectado"; }, e => { window.AJOZ_PASO = "fallo: " + (e && e.message || e); });
// el pulpo solo para la administradora de AJOZ (lo paga ella); los demás no lo ven
listo.then(async () => { try { const { data } = await sb.rpc("es_admin"); if (data === true) document.getElementById("pulpo-off")?.remove(); } catch (_) {} });

/* ---- base de datos: tabla docs (col, id, data) con avisos en tiempo real ---- */
const snapDoc = (id, d) => ({ id, exists: !!d, data: () => (d ? structuredClone(d) : undefined) });
const oyentes = new Map(); // col -> Set(fn)
let canal = null;
function escuchar(col, fn) {
  if (!oyentes.has(col)) oyentes.set(col, new Set());
  oyentes.get(col).add(fn);
  if (!canal) {
    canal = sb.channel("docs").on("postgres_changes", { event: "*", schema: "public", table: "docs" }, p => {
      const c = (p.new && p.new.col) || (p.old && p.old.col);
      if (c) (oyentes.get(c) || []).forEach(f => f());
      else oyentes.forEach(s => s.forEach(f => f()));
    }).subscribe();
  }
  return () => oyentes.get(col).delete(fn);
}
const avisar = col => (oyentes.get(col) || []).forEach(f => f());
const cmp = (op, a, b) => op === "==" ? a === b : op === ">=" ? a >= b : op === "<=" ? a <= b : op === ">" ? a > b : op === "<" ? a < b : op === "!=" ? a !== b : true;
function consulta(col, ord, lim, wh) {
  const q = {
    orderBy: (f, dir) => consulta(col, [f, dir], lim, wh),
    limit: n => consulta(col, ord, n, wh),
    where: (f, op, v) => consulta(col, ord, lim, [...(wh || []), [f, op, v]]),
    async _docs() {
      await listo;
      const { data, error } = await sb.from("docs").select("id,data").eq("col", col);
      if (error) throw error;
      let a = data.map(r => ({ id: r.id, d: r.data }));
      (wh || []).forEach(([f, op, v]) => { a = a.filter(x => cmp(op, x.d[f], v)); });
      if (ord) a.sort((x, y) => ((x.d[ord[0]] ?? 0) > (y.d[ord[0]] ?? 0) ? 1 : -1) * (ord[1] === "desc" ? -1 : 1));
      if (lim) a = a.slice(0, lim);
      return a.map(x => snapDoc(x.id, x.d));
    },
    async get() { const docs = await q._docs(); return { docs, size: docs.length, empty: !docs.length }; },
    onSnapshot(cb, err) {
      let vivo = true, t = null;
      const f = () => { clearTimeout(t); t = setTimeout(() => q.get().then(s => vivo && cb(s)).catch(e => err && err(e)), 120); };
      f(); const quitar = escuchar(col, f);
      return () => { vivo = false; quitar(); };
    }
  };
  return q;
}
function documento(ruta) {
  const [col, id] = ruta.split("/");
  const leer = async () => { await listo; const { data, error } = await sb.from("docs").select("data").eq("col", col).eq("id", id).maybeSingle(); if (error) throw error; return data ? data.data : null; };
  const guardar = async d => { await listo; const { error } = await sb.from("docs").upsert({ local: UID, col, id, data: d, updated_at: new Date().toISOString() }); if (error) throw error; avisar(col); };
  return {
    get: async () => snapDoc(id, await leer()),
    set: async d => guardar(JSON.parse(JSON.stringify(d))),
    update: async d => { const act = (await leer()) || {}; await guardar({ ...act, ...JSON.parse(JSON.stringify(d)) }); },
    delete: async () => { await listo; const { error } = await sb.from("docs").delete().eq("col", col).eq("id", id); if (error) throw error; avisar(col); },
    onSnapshot(cb, err) {
      let vivo = true; const f = () => leer().then(d => vivo && cb(snapDoc(id, d))).catch(e => err && err(e));
      f(); const quitar = escuchar(col, f); return () => { vivo = false; quitar(); };
    }
  };
}
const db = { collection: c => consulta(c), doc: documento };

/* ---- uso de la app: qué secciones se usan y qué errores salen (para el centro de control) ---- */
const aparato = /iPhone|Android.*Mobile/.test(navigator.userAgent) ? "móvil" : /iPad|Android|Tablet/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "tablet" : "ordenador";
const vistos = {}, secc = () => (location.hash.slice(1) || "recetas").split(/[?&]/)[0];
async function apunta(tipo, detalle) {
  try { await listo; if (!UID) return; const s = secc(), k = tipo + s + (detalle || "");
    if (vistos[k] && Date.now() - vistos[k] < (tipo === "vista" ? 600e3 : 60e3)) return; vistos[k] = Date.now();
    await sb.from("uso").insert({ tipo, seccion: s, detalle: detalle ? String(detalle).slice(0, 400) : null, aparato }); } catch (_) {}
}
addEventListener("hashchange", () => apunta("vista"));
listo.then(() => apunta("vista"));
addEventListener("error", e => apunta("error", "JS: " + (e.message || "") + " @" + String(e.filename || "").split("/").pop() + ":" + (e.lineno || "")));
addEventListener("unhandledrejection", e => apunta("error", "Promesa: " + String((e.reason && (e.reason.message || e.reason)) || "").slice(0, 200)));
addEventListener("error", ev => apunta("fallo", (ev.message || "") + (ev.filename ? " · " + ev.filename.split("/").pop() + ":" + ev.lineno : "")));
addEventListener("unhandledrejection", ev => apunta("fallo", String(ev.reason && (ev.reason.message || ev.reason)).slice(0, 300)));
new MutationObserver(ms => { for (const m of ms) { const el = m.target; if (el.nodeType === 1 && el.classList.contains("bad") && el.classList.contains("msg") && el.textContent.trim()) apunta("error", el.textContent.trim()); } })
  .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["class"] });

/* ---- fotos privadas: los enlaces se firman al mostrarlos (caducan en 1 hora) ---- */
const PRE = window.AJOZ_BLOB, firmas = new Map();
async function firmar(nodos) {
  const falta = [];
  for (const [el, at] of nodos) { const id = decodeURIComponent(el.getAttribute(at).slice(PRE.length)); const f = firmas.get(id); if (f && f.t > Date.now()) el.setAttribute(at, f.u); else falta.push([el, at, id]); }
  if (!falta.length) return;
  await listo;
  const ids = [...new Set(falta.map(x => x[2]))];
  const { data } = await sb.storage.from("fotos").createSignedUrls(ids, 3600);
  for (const d of data || []) if (d.signedUrl) firmas.set(d.path, { u: d.signedUrl, t: Date.now() + 3300e3 });
  for (const [el, at, id] of falta) { const f = firmas.get(id); if (f && el.getAttribute(at) && el.getAttribute(at).startsWith(PRE)) el.setAttribute(at, f.u); }
}
function revisaFotos(raiz) {
  const n = [];
  (raiz.querySelectorAll ? raiz : document).querySelectorAll(`img[src^="${PRE}"],a[href^="${PRE}"]`).forEach(el => n.push([el, el.tagName === "IMG" ? "src" : "href"]));
  if (raiz.matches && raiz.matches(`img[src^="${PRE}"],a[href^="${PRE}"]`)) n.push([raiz, raiz.tagName === "IMG" ? "src" : "href"]);
  if (n.length) firmar(n).catch(() => {});
}
new MutationObserver(ms => { for (const m of ms) { if (m.type === "attributes") revisaFotos(m.target); else m.addedNodes.forEach(x => x.nodeType === 1 && revisaFotos(x)); } })
  .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "href"] });

/* ---- fotos: almacén "fotos" ---- */
const assets = {
  async upload(blob) {
    await listo;
    const id = UID + "/" + crypto.randomUUID() + "." + ((blob.type || "image/jpeg").split("/")[1] || "jpg").replace("jpeg", "jpg");
    const { error } = await sb.storage.from("fotos").upload(id, blob, { contentType: blob.type || "image/jpeg" });
    if (error) throw error;
    return { id };
  }
};

/* ---- IA: lee albaranes y recetas mediante la función "leer" ---- */
const aBase64 = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = ko; r.readAsDataURL(b); });
const sample = async (mensajes, opc = {}) => {
  await listo;
  const imagenes = await Promise.all((opc.images || []).map(async b => ({ tipo: b.type || "image/jpeg", datos: await aBase64(b) })));
  const { data, error } = await sb.functions.invoke("leer", { body: { mensajes, imagenes } });
  if (error) {
    let c = ""; try { c = (await error.context.json()).codigo || "" } catch (_) {}
    const M = {
      sin_clave: "La lectura automática no está disponible en este momento. Puedes escribir los datos a mano; en cuanto vuelva, funcionará sola.",
      clave_mala: "La lectura automática no está disponible en este momento. Puedes escribir los datos a mano; en cuanto vuelva, funcionará sola.",
      sin_saldo: "La lectura automática no está disponible en este momento. Puedes escribir los datos a mano; en cuanto vuelva, funcionará sola.",
      ocupado: "La inteligencia artificial está muy ocupada ahora mismo. Espera un minuto y vuelve a intentarlo.",
      grande: "La foto o el archivo es demasiado grande. Haz la foto un poco más lejos o sube un PDF de menos páginas."
    };
    throw Object.assign(new Error(M[c] || "No he podido conectar con la inteligencia artificial. Revisa que tienes internet y vuelve a intentarlo en un momento."), { ayuda: true, code: c });
  }
  return { text: data.text };
};
sample.limits = async () => ({ images: true });

/* ---- Drive: lee hojas de Google compartidas como «Cualquiera con el enlace» ---- */
const hojas = new Map();
async function leerHoja(id) {
  if (!hojas.has(id)) hojas.set(id, (async () => {
    await listo;
    const { data, error } = await sb.functions.invoke("drive", { body: { url: id } });
    if (error) { let c = ""; try { c = (await error.context.json()).error } catch (_) {} hojas.delete(id); throw new Error(c === "formato" ? "Ese archivo no es una hoja de cálculo. Enlaza un Excel, un Google Sheets, un CSV o un archivo de Numbers exportado a Excel." : c === "enlace" ? "Ese enlace no es válido. Copia el enlace completo, empezando por https://, y vuelve a pegarlo." : c === "privada" ? "La hoja no está compartida. Para arreglarlo, compártela para que cualquiera con el enlace pueda verla: en Google Drive, «Compartir» → «Acceso general» → «Cualquier persona con el enlace» (Lector); en OneDrive o Excel online, «Compartir» → «Cualquier persona con el vínculo puede ver»; en Dropbox, «Compartir» → «Crear enlace». Copia ese enlace, pégalo aquí y vuelve a pulsar «Enlazar»." : "No se pudo leer la hoja."); }
    setTimeout(() => hojas.delete(id), 60000);
    return data.sheets || [];
  })());
  return hojas.get(id);
}
const mcp = {
  web: true,
  async callTool(servidor, herramienta, a) {
    if (herramienta === "get_spreadsheet") { const s = await leerHoja(a.spreadsheetId); return { payload: { sheets: s.map(x => ({ properties: { title: x.title } })) } }; }
    if (herramienta === "get_values") {
      const s = await leerHoja(a.spreadsheetId), t = String(a.range).replace(/^'(.*)'!.*$/, "$1").replace(/''/g, "'"), h = s.find(x => x.title === t);
      return { payload: { values: h ? h.values.map(r => r.slice(0, 8)) : [] } };
    }
    if (herramienta === "append_values") {
      const tab = String(a.range || "").replace(/^'(.*)'!.*$/, "$1").replace(/''/g, "'") || "RECETAS NUEVAS";
      const { data, error } = await sb.functions.invoke("escribir", { body: { hoja: a.spreadsheetId, pestana: tab, values: a.values } });
      if (error) { let c = {}; try { c = await error.context.json() } catch (_) {}
        throw Object.assign(new Error(c.error === "sin_permiso" ? `Para que la receta se escriba sola en tu hoja, compártela como Editor con este correo: ${c.email}. En Google Sheets: «Compartir» → pega el correo → «Editor» → «Enviar».` : c.error === "solo_google" ? "Tu hoja no es de Google, así que no se escribe sola. Para tenerla al día: en Escandallos pulsa «⇩ Descargar escandallos en Excel» y súbelo a tu carpeta." : "La escritura automática en tu hoja aún no está activada. Mientras, en Escandallos pulsa «⇩ Descargar escandallos en Excel»."), { ayuda: true }); }
      return { payload: data };
    }
    throw new Error("No disponible en esta versión");
  }
};
window.__ajozListo({ use: async n => (n === "db" ? db : n === "assets" ? assets : n === "sample" ? sample : n === "mcp" ? mcp : null) });
