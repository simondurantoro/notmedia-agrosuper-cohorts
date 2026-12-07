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

// 14 cohorts de trabajo (de ejemplo hasta que Agrosuper defina los suyos).
// [nombre, descripción, marcas prioritarias]
export const COHORTS = [
  ["Rutinas escolares", "Hogares con hijos en edad escolar: almuerzos, colaciones y la semana organizada", ["Super Pollo", "La Crianza"]],
  ["Cocina exprés entre semana", "Trabajan todo el día y cocinan rápido y práctico", ["Super Pollo", "La Crianza"]],
  ["Primer hogar", "Jóvenes que viven solos o en pareja hace poco, aprendiendo a cocinar con presupuesto", ["Super Pollo", "Super Cerdo"]],
  ["Deporte y proteína", "Gym, running o deporte; cocinan por rendimiento y preparan comida para la semana", ["Sopraval", "Super Pollo"]],
  ["Almuerzo para llevar", "Llevan comida al trabajo o la universidad; piensan en porciones y en lo que aguanta", ["Sopraval", "Super Pollo"]],
  ["Comer consciente", "Bienestar, lectura de etiquetas, comida liviana y equilibrada", ["Sopraval"]],
  ["Foodies exploradores", "Prueban recetas nuevas, cortes distintos y tendencias de cocina", ["Super Cerdo", "La Crianza"]],
  ["Picoteo y previas", "Juntas con amigos, tablas, previas y partidos", ["La Crianza", "Super Cerdo"]],
  ["Antojos y comfort", "Comida rica sin culpa: series, noches de sofá y antojos caseros", ["La Crianza", "Super Pollo"]],
  ["Air fryer y cocina práctica", "Cocinan con gadgets y atajos; les gusta mostrar el truco", ["Super Pollo", "Super Cerdo", "La Crianza"]],
  ["Asado de fin de semana", "La parrilla como ritual con familia o amigos", ["Super Cerdo", "La Crianza"]],
  ["Almuerzo familiar del domingo", "La mesa larga, la receta de la casa y la familia reunida", ["Super Cerdo", "Super Pollo"]],
  ["Celebraciones y fechas", "Cumpleaños, Fiestas Patrias, Navidad y fiestas en casa", ["Super Cerdo", "La Crianza"]],
  ["Sabores de raíz", "Cocina chilena, recetas heredadas y sabores de región", ["Super Cerdo", "La Crianza", "Super Pollo"]],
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

// Activaciones mensuales esperadas por cohort (suman ~400). La reserva necesaria es 3 veces esto.
export const META = {
  "Rutinas escolares": 40, "Cocina exprés entre semana": 35, "Primer hogar": 25, "Deporte y proteína": 25,
  "Almuerzo para llevar": 20, "Comer consciente": 25, "Foodies exploradores": 30, "Picoteo y previas": 30,
  "Antojos y comfort": 25, "Air fryer y cocina práctica": 30, "Asado de fin de semana": 40,
  "Almuerzo familiar del domingo": 30, "Celebraciones y fechas": 25, "Sabores de raíz": 20,
};

// Radio para considerar que el creador puede comprar el producto en menos de 24 horas.
export const RADIO_24H = 2000;
const CADENAS = ["Líder", "Lider", "Jumbo", "Santa Isabel", "Unimarc", "Tottus", "Acuenta", "aCuenta", "Mayorista 10", "OK Market"];
const UA = { "user-agent": "notmedia-cohorts-demo/1.0 (https://notmedia-cohorts.netlify.app)" };

const dist = (a, b) => {
  const R = 6371000, r = (x) => (x * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
};

// Busca supermercados cerca de un punto con Photon (buscador de OpenStreetMap), consultando por cadena y por "supermercado".
const BUSCAR = ["Lider", "Jumbo", "Santa Isabel", "Unimarc", "Tottus", "Acuenta", "Mayorista 10", "OK Market", "supermercado", "supermarket"];
async function supermercados(p) {
  const res = await Promise.allSettled(BUSCAR.map(async (q) => {
    const u = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${p.lat}&lon=${p.lon}&limit=8&osm_tag=shop:supermarket`;
    const r = await fetch(u, { headers: { ...UA, accept: "application/json" }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error("photon " + r.status);
    return (await r.json()).features || [];
  }));
  const ok = res.filter((x) => x.status === "fulfilled");
  if (!ok.length) { console.error("photon", res.map((x) => x.reason?.message).join(" | ")); throw new Error("photon"); }
  const seen = new Set(), out = [];
  for (const f of ok.flatMap((x) => x.value)) {
    const key = `${f.properties?.osm_type}${f.properties?.osm_id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const [lon, lat] = f.geometry?.coordinates || [];
    if (lat == null) continue;
    out.push({ lat, lon, name: f.properties?.name, street: f.properties?.street });
  }
  return out;
}

// Consulta Overpass probando varios servidores públicos; el principal a veces rechaza o se satura.
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
async function overpass(query) {
  let last = "";
  for (const url of OVERPASS) {
    try {
      const r = await fetch(`${url}?data=${encodeURIComponent(query)}`, { headers: { ...UA, accept: "application/json" }, signal: AbortSignal.timeout(6000) });
      if (r.ok) return (await r.json()).elements || [];
      last = `${url} ${r.status}`;
    } catch (e) { last = `${url} ${e.name}`; }
    console.error("overpass", last);
  }
  throw new Error("overpass " + last);
}

// Busca la dirección (OpenStreetMap) y los supermercados cercanos. Devuelve el resultado de cobertura.
export async function cobertura(direccion, comuna) {
  const q = encodeURIComponent(`${direccion}, ${comuna}, Chile`);
  const g = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=cl&q=${q}`, { headers: UA });
  if (!g.ok) throw new Error("geo " + g.status);
  const [hit] = await g.json();
  if (!hit) return { estado: "sin_direccion", disponible: false, at: Date.now() };
  const p = { lat: Number(hit.lat), lon: Number(hit.lon) };
  const found = await supermercados(p);
  const sup = found
    .map((e) => {
      const name = e.name || "Supermercado";
      const cadena = CADENAS.find((k) => name.toLowerCase().includes(k.toLowerCase())) || "";
      return { nombre: name + (e.street ? `, ${e.street}` : ""), cadena: cadena.replace("Lider", "Líder").replace("aCuenta", "Acuenta"), distancia_m: dist(p, e) };
    })
    .sort((a, b) => a.distancia_m - b.distancia_m);
  const cerca = sup.filter((x) => x.distancia_m <= RADIO_24H);
  return {
    estado: "ok",
    disponible: cerca.length > 0,
    mas_cercano: sup[0] || null,
    en_radio: cerca.length,
    cadenas: [...new Set(cerca.map((x) => x.cadena).filter(Boolean))],
    cercanos: sup.slice(0, 3),
    lugar: hit.display_name?.split(",").slice(0, 3).join(",") || "",
    at: Date.now(),
  };
}
