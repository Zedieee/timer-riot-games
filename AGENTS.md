# AGENTS — Instrucciones breves para agentes de código

Propósito: orientar a agentes/IA para ser productivos rápidamente en este repositorio.

Principios rápidos
- Minimizar: enlaza a la documentación existente en lugar de copiarla. Ver [README.md](README.md).
- Seguro: no toques archivos de configuración fuera del alcance sin preguntar.
- Pregunta si algo no está claro antes de grandes cambios.

Comandos útiles
- Desarrollo: `npm run dev`
- Build: `npm run build`
- Start (producción): `npm run start`
- Linter: `npm run lint`

Stack y convenciones clave
- Framework: Next.js 16 (App Router, Edge Runtime). Muchas rutas serverless están en `app/api/*`.
- Lenguaje: TypeScript. Config en `tsconfig.json`.
- Estilos: Tailwind CSS 4 (`tailwind.config` / `postcss.config.mjs`).
- Almacenamiento: Vercel KV / Upstash (ver dependencias en `package.json`), y también integración con Supabase (`lib/supabase.ts`).
- Redis helper: `app/api/lib/redis.ts`.
- Cron jobs & despliegue: revisa `vercel.json` y las rutas en `app/api/cron`.

Dónde mirar primero
- Página principal y rutas: `app/page.tsx`, `app/layout.tsx`, `app/api/*`.
- Componentes reutilizables: `app/components/`.
- Lógica de scraping y utilidades: `lib/` (p. ej. `riot-news-scraper.ts`, `scraper.ts`).
- Configuración y scripts: `package.json`, `next.config.ts`, `eslint.config.mjs`.

Guardas y secrets
- No comitees `.env.local`. Usa `.env.example` como plantilla.
- Variables importantes: `PERPLEXITY_API_KEY`, `UPDATE_API_KEY`, `CRON_SECRET`, `NEXT_PUBLIC_BASE_URL`, `KV_REST_API_TOKEN`.

Comportamiento recomendado del agente
- Para cambios grandes: abrir un PR y describir riesgos/impacto.
- Para modificaciones de producción (cron, keys, KV): pedir confirmación humana.
- Mantener las PRs pequeñas y enfocadas; cuando sea posible, añadir tests o pasos de verificación.

Enlaces rápidos
- Documentación general del proyecto: [README.md](README.md)

¿Siguiente? Puedo generar un archivo de instrucciones más detallado en `.github/copilot-instructions.md` o crear skills específicas para tareas comunes (tests, despliegue, scrapers). Dime qué prefieres.
