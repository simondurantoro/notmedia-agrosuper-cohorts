import { store, json, validId, isTeam, transcribe } from "../lib/shared.mjs";

// Reintenta la transcripción de un audio ya guardado. Solo para el equipo.
export default async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!isTeam(req)) return json({ error: "Clave incorrecta" }, 401);
  const { id } = await req.json().catch(() => ({}));
  if (!validId(id)) return json({ error: "datos" }, 400);
  try { return json({ ok: true, texto: await transcribe(store(), id) }); }
  catch (e) { return json({ error: e.message }, 502); }
};

export const config = { path: "/api/transcribe" };
