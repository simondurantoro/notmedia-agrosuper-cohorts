import { store, json, isTeam, validId, COHORTS, META, RADIO_24H } from "../lib/shared.mjs";

// Lista respuestas y análisis para el dashboard, o entrega el audio de un creador (?audio=<id>).
export default async (req) => {
  if (!isTeam(req)) return json({ error: "Clave incorrecta" }, 401);
  const s = store();
  const url = new URL(req.url);
  const aid = url.searchParams.get("audio");
  if (aid) {
    if (!validId(aid)) return json({ error: "datos" }, 400);
    const res = await s.getWithMetadata(`audio/${aid}`, { type: "arrayBuffer" });
    if (!res) return json({ error: "Sin audio" }, 404);
    return new Response(res.data, { headers: { "content-type": res.metadata?.type || "audio/webm" } });
  }
  const { blobs } = await s.list({ prefix: "resp/" });
  const items = await Promise.all(
    blobs.map(async (b) => {
      const id = b.key.slice(5);
      const [d, a] = await Promise.all([s.get(b.key, { type: "json" }), s.get(`ana/${id}`, { type: "json" })]);
      return { id, d, a };
    })
  );
  const demo = (await Promise.all((await s.list({ prefix: "demo/" })).blobs.map((b) => s.get(b.key, { type: "json" })))).flat().filter(Boolean);
  return json({ items: items.filter((x) => x.d).concat(demo), cohorts: COHORTS, meta: META, radio: RADIO_24H });
};

export const config = { path: "/api/list" };
