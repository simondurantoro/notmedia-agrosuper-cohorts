import { store, json, validId, cobertura, isTeam } from "../lib/shared.mjs";

// Calcula si el creador tiene un supermercado cerca (compra en menos de 24 horas) y lo guarda en su respuesta.
export default async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const { id } = await req.json().catch(() => ({}));
  if (!validId(id)) return json({ error: "datos" }, 400);
  const s = store();
  const d = await s.get(`resp/${id}`, { type: "json" });
  if (!d || !d.direccion) return json({ error: "Sin dirección" }, 400);
  if (d.cobertura?.estado === "ok" && !isTeam(req)) return json({ ok: true, cobertura: d.cobertura });
  let c;
  try { c = await cobertura(d.direccion, d.comuna || ""); }
  catch (e) { console.error("cobertura", e.message); c = { estado: "error", disponible: false, at: Date.now() }; }
  const cur = (await s.get(`resp/${id}`, { type: "json" })) || d;
  await s.setJSON(`resp/${id}`, { ...cur, cobertura: c });
  return json({ ok: c.estado !== "error", cobertura: c }, c.estado === "error" ? 502 : 200);
};

export const config = { path: "/api/cobertura" };
