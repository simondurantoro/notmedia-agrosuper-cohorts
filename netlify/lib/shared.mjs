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

// 14 cohorts de trabajo, ordenados por momento de consumo:
// Wen = funcional (el bocado del hambre), Zhao = elección (el bocado de la elección), Wogh = corazón del sabor (el bocado del recuerdo).
// [nombre, momento, descripción, marcas prioritarias]
export const COHORTS = [
  ["Rutinas escolares", "Wen", "Hogares con hijos en edad escolar: almuerzos, colaciones y la semana organizada", ["Super Pollo", "La Crianza"]],
  ["Cocina exprés entre semana", "Wen", "Trabajan todo el día y cocinan rápido y práctico", ["Super Pollo", "La Crianza"]],
  ["Primer hogar", "Wen", "Jóvenes que viven solos o en pareja hace poco, aprendiendo a cocinar con presupuesto", ["Super Pollo", "Super Cerdo"]],
  ["Deporte y proteína", "Wen", "Gym, running o deporte; cocinan por rendimiento y preparan comida para la semana", ["Sopraval", "Super Pollo"]],
  ["Almuerzo para llevar", "Wen", "Llevan comida al trabajo o la universidad; piensan en porciones y en lo que aguanta", ["Sopraval", "Super Pollo"]],
  ["Comer consciente", "Zhao", "Bienestar, lectura de etiquetas, comida liviana y equilibrada", ["Sopraval"]],
  ["Foodies exploradores", "Zhao", "Prueban recetas nuevas, cortes distintos y tendencias de cocina", ["Super Cerdo", "La Crianza"]],
  ["Picoteo y previas", "Zhao", "Juntas con amigos, tablas, previas y partidos", ["La Crianza", "Super Cerdo"]],
  ["Antojos y comfort", "Zhao", "Comida rica sin culpa: series, noches de sofá y antojos caseros", ["La Crianza", "Super Pollo"]],
  ["Air fryer y cocina práctica", "Zhao", "Cocinan con gadgets y atajos; les gusta mostrar el truco", ["Super Pollo", "Super Cerdo", "La Crianza"]],
  ["Asado de fin de semana", "Wogh", "La parrilla como ritual con familia o amigos", ["Super Cerdo", "La Crianza"]],
  ["Almuerzo familiar del domingo", "Wogh", "La mesa larga, la receta de la casa y la familia reunida", ["Super Cerdo", "Super Pollo"]],
  ["Celebraciones y fechas", "Wogh", "Cumpleaños, Fiestas Patrias, Navidad y fiestas en casa", ["Super Cerdo", "La Crianza"]],
  ["Sabores de raíz", "Wogh", "Cocina chilena, recetas heredadas y sabores de región", ["Super Cerdo", "La Crianza", "Super Pollo"]],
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
