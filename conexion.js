/* AJOZ · versión propia: sustituye a Claude por Supabase (datos, fotos e IA). */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const C = window.AJOZ_CONFIG || {};
const sb = createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
window.AJOZ_BLOB = C.SUPABASE_URL + "/storage/v1/object/public/fotos/";

/* ---- acceso: cada dispositivo entra una vez con el correo y contraseña del local ---- */
async function entrar() {
  const { data } = await sb.auth.getSession();
  if (data.session) return;
  await new Promise(res => {
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;inset:0;z-index:9999;background:#e9e8e3;display:grid;place-items:center;font-family:system-ui;padding:20px";
    d.innerHTML = `<form id="ajozEntrar" style="max-width:340px;width:100%;text-align:center;display:grid;gap:12px">
      <img src="pulpo.png" alt="" style="width:160px;margin:auto"><h2 style="margin:0;color:#1621a8">AJOZ</h2>
      <p style="margin:0">Activa este dispositivo con el acceso del local</p>
      <input type="email" required placeholder="Correo del local" style="padding:12px;font-size:16px">
      <input type="password" required placeholder="Contraseña" style="padding:12px;font-size:16px">
      <button style="padding:14px;font-size:16px;border-radius:30px;border:1px solid #0d0d0d;background:#e4ffa8">Entrar</button>
      <p class="e" style="color:#c00;margin:0"></p></form>`;
    document.body.appendChild(d);
    const f = d.querySelector("form");
    f.onsubmit = async e => {
      e.preventDefault();
      const [m, p] = f.querySelectorAll("input");
      const { error } = await sb.auth.signInWithPassword({ email: m.value.trim(), password: p.value });
      if (error) { f.querySelector(".e").textContent = "Correo o contraseña incorrectos."; return; }
      d.remove(); res();
    };
  });
}
const listo = entrar();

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
  const guardar = async d => { await listo; const { error } = await sb.from("docs").upsert({ col, id, data: d, updated_at: new Date().toISOString() }); if (error) throw error; avisar(col); };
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

/* ---- fotos: almacén "fotos" ---- */
const assets = {
  async upload(blob) {
    await listo;
    const id = crypto.randomUUID() + "." + ((blob.type || "image/jpeg").split("/")[1] || "jpg").replace("jpeg", "jpg");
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
  if (error) throw error;
  return { text: data.text };
};
sample.limits = async () => ({ images: true });

window.__ajozListo({ use: async n => (n === "db" ? db : n === "assets" ? assets : n === "sample" ? sample : null) });
