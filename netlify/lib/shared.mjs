import { getStore } from "@netlify/blobs";

export const store = () => getStore({ name: "cohorts", consistency: "strong" });

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export const validId = (id) => typeof id === "string" && /^[a-z0-9-]{8,64}$/.test(id);

// El dashboard se protege con una clave compartida (variable DASHBOARD_KEY en Netlify).
export const isTeam = (req) => {
  const key = process.env.DASHBOARD_KEY;
  return !!key && req.headers.get("x-dash-key") === key;
};

export const COHORTS = [
  ["Rutinas escolares", "Hogares con hijos en edad escolar: almuerzos y colaciones de la semana"],
  ["Cocina rápida entre semana", "Personas que cocinan a diario y buscan soluciones prácticas"],
  ["Asado de fin de semana", "Parrilla y reuniones familiares o con amigos"],
  ["Picoteo con amigos", "Juntas, previas y tablas para compartir"],
  ["Comer liviano", "Interés en bienestar, proteína y comida saludable"],
  ["Celebraciones en familia", "Cumpleaños, fiestas y fechas especiales"],
];
export const BRANDS = ["Super Pollo", "Super Cerdo", "La Crianza", "Sopraval"];

const EXT = { "audio/webm": "webm", "audio/mp4": "mp4", "audio/x-m4a": "m4a", "audio/mpeg": "mp3", "audio/ogg": "ogg", "audio/wav": "wav" };

// Transcribe un audio guardado y actualiza la respuesta. Devuelve el texto o lanza un error.
export async function transcribe(s, id) {
  const res = await s.getWithMetadata(`audio/${id}`, { type: "arrayBuffer" });
  if (!res) throw new Error("Sin audio");
  const type = res.metadata?.type || "audio/webm";
  const form = new FormData();
  form.append("file", new Blob([res.data], { type }), `relato.${EXT[type] || "webm"}`);
  form.append("model", process.env.OPENAI_TRANSCRIBE_MODEL || "gpt-4o-mini-transcribe");
  form.append("language", "es");
  const r = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: form,
  });
  if (!r.ok) {
    const detail = await r.text();
    console.error("transcripcion", r.status, detail);
    const prev = (await s.get(`resp/${id}`, { type: "json" })) || {};
    await s.setJSON(`resp/${id}`, { ...prev, transcripcion: "error" });
    throw new Error(r.status === 429 ? "Sin crédito en OpenAI" : "No se pudo transcribir");
  }
  const { text = "" } = await r.json();
  const prev = (await s.get(`resp/${id}`, { type: "json" })) || {};
  await s.setJSON(`resp/${id}`, { ...prev, audio_texto: text.slice(0, 8000), transcripcion: "ok" });
  return text;
}
