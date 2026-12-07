import { store, json, validId } from "../lib/shared.mjs";

// Recibe el audio (base64), lo guarda y lo transcribe con OpenAI.
export default async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ error: "json" }, 400); }
  const { id, audio, mime, seconds } = body || {};
  if (!validId(id) || typeof audio !== "string") return json({ error: "datos" }, 400);
  if (audio.length > 5_500_000) return json({ error: "El audio es muy largo" }, 413);

  const type = /^audio\/(webm|mp4|mpeg|ogg|wav|x-m4a)/.test(mime || "") ? mime.split(";")[0] : "audio/webm";
  const ext = { "audio/webm": "webm", "audio/mp4": "mp4", "audio/x-m4a": "m4a", "audio/mpeg": "mp3", "audio/ogg": "ogg", "audio/wav": "wav" }[type] || "webm";
  const bytes = Buffer.from(audio, "base64");

  const s = store();
  await s.set(`audio/${id}`, bytes, { metadata: { type } });

  // Transcripción
  const form = new FormData();
  form.append("file", new Blob([bytes], { type }), `relato.${ext}`);
  form.append("model", process.env.OPENAI_TRANSCRIBE_MODEL || "gpt-4o-mini-transcribe");
  form.append("language", "es");
  const r = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: form,
  });
  if (!r.ok) {
    console.error("transcripcion", r.status, await r.text());
    return json({ error: "No se pudo transcribir el audio" }, 502);
  }
  const { text = "" } = await r.json();

  const prev = (await s.get(`resp/${id}`, { type: "json" })) || { creado: Date.now() };
  await s.setJSON(`resp/${id}`, {
    ...prev,
    audio_texto: text.slice(0, 8000),
    audio_seg: Math.min(Number(seconds) || 0, 180),
    audio_tipo: type,
    paso: Math.max(prev.paso || 0, 2),
    actualizado: Date.now(),
  });
  return json({ ok: true, texto: text });
};

export const config = { path: "/api/audio" };
