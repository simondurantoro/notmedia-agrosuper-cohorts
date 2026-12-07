import { store, json, validId, transcribe } from "../lib/shared.mjs";

// Guarda el audio siempre. La transcripción se intenta después y, si falla, no bloquea al creador.
export default async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ error: "json" }, 400); }
  const { id, audio, mime, seconds } = body || {};
  if (!validId(id) || typeof audio !== "string" || !audio) return json({ error: "datos" }, 400);
  if (audio.length > 5_500_000) return json({ error: "El audio es muy largo" }, 413);

  const type = /^audio\/(webm|mp4|mpeg|ogg|wav|x-m4a)/.test(mime || "") ? mime.split(";")[0] : "audio/webm";
  const s = store();
  await s.set(`audio/${id}`, Buffer.from(audio, "base64"), { metadata: { type } });

  const prev = (await s.get(`resp/${id}`, { type: "json" })) || { creado: Date.now() };
  await s.setJSON(`resp/${id}`, {
    ...prev,
    audio: true,
    audio_texto: "",
    audio_seg: Math.min(Number(seconds) || 0, 300),
    transcripcion: "pendiente",
    paso: Math.max(prev.paso || 0, 2),
    actualizado: Date.now(),
  });

  let texto = "";
  try { texto = await transcribe(s, id); } catch { /* queda pendiente; el equipo puede reintentar desde el dashboard */ }
  return json({ ok: true, texto });
};

export const config = { path: "/api/audio" };
