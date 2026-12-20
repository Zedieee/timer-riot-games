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
- Página principal y rutas: `app/(site)/page.tsx`, `app/(site)/layout.tsx`, `app/layout.tsx`, `app/api/*`.
- Componentes reutilizables: `app/components/`.
- Lógica de scraping y utilidades: `lib/` (p. ej. `riot-news-scraper.ts`, `scraper.ts`).
- Configuración y scripts: `package.json`, `next.config.ts`, `eslint.config.mjs`.

Guardas y secrets
- No comitees `.env.local`. Usa `.env.example` como plantilla.
- Variables importantes: `PERPLEXITY_API_KEY`, `UPDATE_API_KEY`, `CRON_SECRET`, `NEXT_PUBLIC_BASE_URL`, `KV_REST_API_TOKEN`, `NEXT_API_RIOT_API_KEY`, `NEXT_API_RIOT_API_KEY_TFT`.

Comportamiento recomendado del agente
- Para cambios grandes: abrir un PR y describir riesgos/impacto.
- Para modificaciones de producción (cron, keys, KV): pedir confirmación humana.
- Mantener las PRs pequeñas y enfocadas; cuando sea posible, añadir tests o pasos de verificación.

Enlaces rápidos
- Documentación general del proyecto: [README.md](README.md)

¿Siguiente? Puedo generar un archivo de instrucciones más detallado en `.github/copilot-instructions.md` o crear skills específicas para tareas comunes (tests, despliegue, scrapers). Dime qué prefieres.

## Cursor Cloud specific instructions

Stack: Next.js 16 (App Router + Turbopack), React 19, TypeScript, Tailwind 4. Package manager is **npm** (`package-lock.json` present). `.npmrc` sets `legacy-peer-deps=true`, so `npm install` must be run from the repo root for peer-dep resolution to succeed.

Commands (already documented above and in `package.json` `scripts`): `npm run dev`, `npm run build`, `npm run lint`, `npm run test`.

Non-obvious notes:
- **Repo root:** open `D:\Proyectos\timer-riot-games` in Cursor — never a nested `timer-riot-games/` folder inside it.
- **Riot keys:** `NEXT_API_RIOT_API_KEY` (LoL) and `NEXT_API_RIOT_API_KEY_TFT` (TFT APIs) — separate dev portal products.
- **No env vars are required to boot the dev server.** The app degrades gracefully: with no Redis/KV env vars set, `app/api/lib/getSeasonData.ts` logs `🔧 Modo desarrollo: usando datos en memoria` and serves hardcoded in-memory season data. Sanity/Supabase/Cloudinary/Riot/Perplexity/etc. are all feature-gated and no-op or return "not configured" when their env vars are absent, so core pages (homepage countdown, `/tools/*` calculators, `/lol-decay-calculator`, `/lp-cutoff/*`) work with zero external services. To exercise those specific integrations you must supply their env vars (see the "Guardas y secrets" list plus Sanity/Supabase/Riot keys).
- There is **no `.env.example`** in the repo despite README references; all env vars are optional for local dev.
- The only service needed for end-to-end local dev is the Next.js dev server (`npm run dev`, port 3000).
- `npm run lint` currently reports pre-existing errors/warnings in the repo (e.g. `lib/tft-support-scraper.ts`); these are not environment problems.
- `npm run test` runs Vitest (`tests/**`) with the `@` → repo-root alias from `vitest.config.ts`; tests need no services or env vars.
