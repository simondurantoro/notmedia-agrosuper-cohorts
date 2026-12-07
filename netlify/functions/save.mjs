import { store, json, validId } from "../lib/shared.mjs";

// Guarda el avance de la encuesta (sin audio). Se llama cada vez que el creador avanza.
const FIELDS = ["nombre", "cuenta", "direccion", "comuna", "vive", "compras", "marcas", "temas", "otros", "crear", "paso", "completo"];

export default async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ error: "json" }, 400); }
  const { id, data } = body || {};
  if (!validId(id) || typeof data !== "object") return json({ error: "datos" }, 400);

  const s = store();
  const prev = (await s.get(`resp/${id}`, { type: "json" })) || { creado: Date.now() };
  const clean = {};
  for (const k of FIELDS) {
    if (!(k in data)) continue;
    const v = data[k];
    if (Array.isArray(v)) clean[k] = v.slice(0, 12).map((x) => String(x).slice(0, 80));
    else if (typeof v === "string") clean[k] = v.slice(0, 200);
    else if (typeof v === "number" || typeof v === "boolean") clean[k] = v;
  }
  const next = { ...prev, ...clean, paso: Math.max(prev.paso || 0, clean.paso || 0), actualizado: Date.now() };
  await s.setJSON(`resp/${id}`, next);
  return json({ ok: true });
};

export const config = { path: "/api/save" };
