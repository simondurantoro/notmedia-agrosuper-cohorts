import { store, json, isTeam, COHORTS, BRANDS } from "../lib/shared.mjs";

// Crea o borra respuestas de ejemplo (ids "demo-…") para ver el dashboard con volumen. Solo para el equipo.
const NOMBRES = ["Camila", "Javiera", "Fernanda", "Catalina", "Valentina", "Daniela", "Constanza", "Francisca", "Antonia", "Paula", "Macarena", "Josefa", "Martina", "Sofía", "Isidora", "Matías", "Benjamín", "Vicente", "Tomás", "Diego", "Felipe", "Joaquín", "Nicolás", "Sebastián", "Cristóbal", "Ignacio", "Gonzalo", "Rodrigo", "Andrés", "Pablo"];
const APELLIDOS = ["González", "Muñoz", "Rojas", "Díaz", "Pérez", "Soto", "Contreras", "Silva", "Martínez", "Sepúlveda", "Morales", "Rodríguez", "López", "Fuentes", "Hernández", "Torres", "Araya", "Flores", "Espinoza", "Valenzuela"];
const COMUNAS = ["Maipú", "Puente Alto", "La Florida", "Las Condes", "Ñuñoa", "Providencia", "Santiago", "Peñalolén", "San Bernardo", "Quilicura", "Viña del Mar", "Valparaíso", "Concepción", "La Serena", "Temuco", "Rancagua", "Antofagasta", "Puerto Montt"];
const CALLES = ["Los Aromos", "Pedro de Valdivia", "Gran Avenida", "Los Pajaritos", "Vicuña Mackenna", "Irarrázaval", "Tobalaba", "Las Rejas", "Av. Matta", "Los Carrera"];
const COMPRAS = ["Líder", "Jumbo", "Santa Isabel", "Unimarc", "Tottus", "Feria o carnicería", "Almacén de barrio"];
const COMPETENCIA = ["Ariztía", "PF", "San Jorge"];
const CREAR = ["Recetas paso a paso", "Rutinas del día a día", "Desafíos y tendencias", "Reseñas de productos", "Contenido en familia"];

// Por cohort: con quién vive, temas en redes, estilo de vida y un relato breve de ejemplo.
const PERFIL = {
  "Rutinas escolares": [["Con hijos menores de 12", "En pareja"], ["Familia, hijos y crianza", "Cocina y recetas"], ["Organiza la semana", "Mamá o papá a tiempo completo"], "En la semana cocino yo; los niños llevan colación y el almuerzo tiene que estar listo a la una."],
  "Cocina exprés entre semana": [["En pareja"], ["Cocina y recetas", "Humor y entretención"], ["Trabaja de oficina", "Poco tiempo"], "Llego tarde de la pega, así que cocino en veinte minutos lo que haya: pollo, arroz y algo verde."],
  "Primer hogar": [["Solo o sola", "Con amigos"], ["Humor y entretención", "Hogar y decoración"], ["Recién independizado", "Cuida el presupuesto"], "Me fui a vivir solo hace poco y estoy aprendiendo; compro en el supermercado de la esquina."],
  "Deporte y proteína": [["Solo o sola", "En pareja"], ["Deporte y vida sana"], ["Entrena 5 veces por semana", "Hace meal prep"], "El domingo cocino para toda la semana: pechuga, pavo y harta proteína para después del gym."],
  "Almuerzo para llevar": [["Con mis padres", "En pareja"], ["Cocina y recetas", "Tecnología y gaming"], ["Universitario o trabajador", "Lleva lunch box"], "Todos los días llevo almuerzo a la universidad, así que pienso en cosas que aguanten frías."],
  "Comer consciente": [["En pareja", "Solo o sola"], ["Deporte y vida sana", "Moda y belleza"], ["Lee etiquetas", "Yoga y bienestar"], "Trato de comer liviano: mucha verdura, pavo o pollo, y fijarme en lo que compro."],
  "Foodies exploradores": [["En pareja", "Con amigos"], ["Cocina y recetas", "Viajes y panoramas"], ["Prueba restaurantes", "Viaja"], "Me encanta probar recetas nuevas que veo en redes y cortes distintos de cerdo."],
  "Picoteo y previas": [["Con amigos", "Solo o sola"], ["Humor y entretención", "Música y cultura"], ["Panorama de viernes", "Ve fútbol con amigos"], "Los viernes siempre hay junta en la casa: tabla, cecinas y algo para picar mientras vemos el partido."],
  "Antojos y comfort": [["En pareja", "Con mis padres"], ["Humor y entretención", "Tecnología y gaming"], ["Maratonea series", "Gamer"], "En la noche lo mío es algo rico para ver series: nuggets, salchichas o algo al horno."],
  "Air fryer y cocina práctica": [["En pareja", "Con hijos menores de 12"], ["Cocina y recetas", "Tecnología y gaming"], ["Fan de los gadgets", "Le gustan los trucos"], "Todo lo hago en la air fryer: el pollo, las papas y hasta los apanados."],
  "Asado de fin de semana": [["En pareja", "Con hijos adolescentes"], ["Deporte y vida sana", "Humor y entretención"], ["Parrillero", "Fútbol los domingos"], "El sábado es sagrado: prendo la parrilla, longanizas primero y después costillar."],
  "Almuerzo familiar del domingo": [["Con mis padres", "Con hijos menores de 12"], ["Familia, hijos y crianza", "Cocina y recetas"], ["Familia grande", "Tradición de domingo"], "Los domingos almorzamos todos donde mi mamá; ella hace el pernil y nosotros llevamos el postre."],
  "Celebraciones y fechas": [["Con hijos adolescentes", "En pareja"], ["Familia, hijos y crianza", "Hogar y decoración"], ["Organiza los cumpleaños", "Anfitriona"], "En mi casa se celebra todo: cumpleaños, el dieciocho y Navidad, siempre con mesa grande."],
  "Sabores de raíz": [["Con mis padres", "En pareja"], ["Cocina y recetas", "Viajes y panoramas"], ["Vive en región", "Recetas de la abuela"], "Cocino lo que aprendí de mi abuela en el sur: cazuela, porotos con longaniza y pollo arvejado."],
};

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const pick = (a, n) => [...a].sort(() => Math.random() - 0.5).slice(0, n);
const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

function fake(c) {
  const [vive, temas, estilo, relato] = PERFIL[c[0]];
  const nombre = `${rnd(NOMBRES)} ${rnd(APELLIDOS)}`;
  const handle = "@" + nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, ".") + int(1, 99);
  // Distribución de avance: la mayoría termina, algunos quedan a medias.
  const r = Math.random();
  const paso = r < 0.55 ? 7 : r < 0.7 ? int(4, 6) : r < 0.9 ? int(2, 3) : 1;
  const brands = c[2];
  const compra = Math.random() < 0.2 ? [rnd(COMPETENCIA), rnd(brands)] : pick(brands, int(1, brands.length));
  const d = {
    demo: true, nombre, cuenta: handle, comuna: rnd(COMUNAS), direccion: `${rnd(CALLES)} ${int(100, 9999)}`,
    audio_texto: paso >= 2 ? relato : "", audio_seg: paso >= 2 ? int(35, 120) : 0, transcripcion: paso >= 2 ? "ok" : "",
    vive: paso >= 3 ? vive : [], compras: paso >= 4 ? pick(COMPRAS, 2) : [], marcas: paso >= 5 ? compra : [],
    temas: paso >= 6 ? temas : [], crear: paso >= 7 ? pick(CREAR, 2) : [],
    cobertura: (() => { const dm = Math.random() < 0.8 ? int(150, 1900) : int(2100, 6000); const cad = rnd(["Líder", "Jumbo", "Santa Isabel", "Unimarc", "Tottus"]); return { estado: "ok", disponible: dm <= 2000, mas_cercano: { nombre: cad + " " + rnd(CALLES), cadena: cad, distancia_m: dm }, en_radio: dm <= 2000 ? int(1, 5) : 0, cadenas: dm <= 2000 ? [cad] : [], demo: true, at: Date.now() }; })(),
    paso, completo: paso === 7, creado: Date.now() - Math.floor(20 * Math.random() ** 1.3 * 86400000) - int(0, 3600000), actualizado: Date.now() - int(0, 72) * 3600000,
  };
  let a = null;
  if (paso >= 2 && Math.random() < 0.85) {
    const otros = pick(COHORTS.filter((x) => x[0] !== c[0]), 2);
    const p1 = int(78, 96);
    const afin = Object.fromEntries(BRANDS.map((b) => [b, brands.includes(b) ? int(65, 95) : int(20, 60)]));
    a = {
      demo: true,
      resumen: `Perfil de ejemplo del cohort ${c[0]}. ${relato}`,
      etiquetas: estilo, estilo_de_vida: estilo, temas_contenido: temas,
      marcas_espontaneas: Math.random() < 0.4 ? [brands[0]] : [],
      cohorts: [{ nombre: c[0], puntaje: p1, razon: c[1] }, ...otros.map((o, k) => ({ nombre: o[0], puntaje: p1 - int(12, 30) - k * 8, razon: o[1] }))],
      afinidad: afin,
      marcas_recomendadas: brands.slice(0, 2).map((m) => ({ marca: m, razon: `Marca prioritaria del cohort ${c[0]}` })),
      calidad_relato: int(45, 95),
      siguiente_paso: paso === 7 ? "Activar en la próxima campaña del cohort" : "Hacer seguimiento para completar la encuesta",
      at: Date.now(),
    };
  }
  return { d, a };
}

// Los ejemplos se guardan en un archivo por cohort (demo/<n>) para que el dashboard cargue rápido con miles de perfiles.
export default async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!isTeam(req)) return json({ error: "Clave incorrecta" }, 401);
  const { action, cohort, n = 50 } = await req.json().catch(() => ({}));
  const s = store();
  if (action === "borrar") {
    const keys = [];
    for (const p of ["demo/", "resp/demo-", "ana/demo-"]) keys.push(...(await s.list({ prefix: p })).blobs.map((b) => b.key));
    for (let i = 0; i < keys.length; i += 25) await Promise.all(keys.slice(i, i + 25).map((k) => s.delete(k)));
    return json({ ok: true, borrados: keys.length });
  }
  const idx = COHORTS.findIndex((c) => c[0] === cohort);
  if (idx < 0) return json({ error: "cohort" }, 400);
  const total = Math.min(Math.max(Number(n) || 0, 1), 400);
  const prev = (await s.get(`demo/${idx}`, { type: "json" })) || [];
  const nuevos = Array.from({ length: total }, () => ({ id: "demo-" + Math.random().toString(36).slice(2, 10), ...fake(COHORTS[idx]) }));
  await s.setJSON(`demo/${idx}`, prev.concat(nuevos));
  return json({ ok: true, creados: total });
};

export const config = { path: "/api/seed" };
