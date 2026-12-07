# App de prueba · Comunidad de creadores NotMedia × Agrosuper

Esta demo tiene dos partes:

- **`/` · Encuesta del creador:** 7 preguntas. La segunda se responde con un audio de 1 a 2 minutos que se graba en el mismo navegador.
- **`/dashboard.html` · Dashboard del equipo:** pide una clave. Muestra las respuestas, permite escuchar el audio y leer la transcripción, y tiene el botón «Analizar con IA», que asigna cohorts con Claude.

## Cómo funciona

1. Cada vez que el creador avanza, sus respuestas se guardan (`/api/save`). Así también quedan registradas las encuestas a medias.
2. El audio se guarda en Netlify Blobs y se transcribe con OpenAI (`/api/audio`).
3. Desde el dashboard, Claude analiza el relato y las respuestas, y devuelve cohorts con puntaje, afinidad con cada marca y las marcas que la persona menciona sin que se le pregunte (`/api/analyze`).

## Publicar en Netlify

1. Sube esta carpeta a un repositorio de GitHub y en Netlify elige «Add new site → Import from Git». También puedes publicar desde la terminal con `npx netlify-cli deploy --prod`.
2. En Netlify, entra a **Site configuration → Environment variables** y agrega:
   - `OPENAI_API_KEY`: para la transcripción.
   - `ANTHROPIC_API_KEY`: para el análisis.
   - `DASHBOARD_KEY`: la clave que pedirá el dashboard. Elige una larga.
   - Opcional: `ANTHROPIC_MODEL` (por defecto `claude-haiku-5-5`, que es rápido) y `OPENAI_TRANSCRIBE_MODEL` (por defecto `gpt-4o-mini-transcribe`).
3. Vuelve a publicar el sitio para que tome las variables.

No hace falta configurar nada más: Netlify Blobs se activa solo.

## Notas

- El micrófono solo funciona en sitios con `https`. Netlify ya lo trae.
- Los cohorts son de ejemplo y están en `netlify/lib/shared.mjs`. Cuando Agrosuper defina los suyos, se cambian ahí.
- Si alguna función se corta por tiempo (pasa con audios largos en el plan gratuito), usa un modelo más rápido o acorta el audio máximo.
- Es una demo: las respuestas contienen direcciones. No la compartas fuera del equipo y borra los datos después de la presentación desde la sección Blobs de Netlify.
