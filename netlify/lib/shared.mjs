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
