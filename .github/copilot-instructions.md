# Instrucciones para agentes (Copilot / IA)

Breve: este archivo explica las expectativas mínimas cuando un agente o IA modifica este repositorio.

Principios generales
- Antes de cambiar: buscar `AGENTS.md` y `README.md` y enlazarlos en las propuestas.
- No comitees secretos ni archivos de configuración sensibles (`.env.local`, `.vercel`), y no incluyas valores reales en cambios.
- Para cambios que afectan producción (cron jobs, keys, KV, despliegues): crear un PR y pedir revisión humana explícita.

Comandos útiles (local)
- Desarrollo: `npm run dev`
- Build: `npm run build`
- Start: `npm run start`
- Lint: `npm run lint`

Áreas de responsabilidad del agente
- Cambios pequeños y seguros: correcciones tipográficas, documentación, refactorings no invasivos. Ejecutar `npm run lint` si se toca código.
- Cambios backend/edge: revisar `app/api/*` y asegurarse de que las variables de entorno necesarias estén documentadas en `README.md`.
- Scrapers y tareas programadas: preguntar antes de modificar `app/api/cron/*` o `lib/scraper.ts`.

Pull Requests y commits
- Commits: mensajes cortos y en inglés/español claros.
- PRs: describir el cambio, archivos tocados, impacto en runtime, pasos para probar localmente.
- Añadir pruebas o instrucciones de verificación cuando el cambio implique lógica del servidor o cron jobs.

Si no estás seguro
- Abre una issue o un PR con la etiqueta `agent:question` y pide revisión humana.

Enlaces rápidos
- AGENTS.md: [AGENTS.md](../AGENTS.md)
- Documentación principal: [README.md](../README.md)

Contacto humano
- Cuando el cambio sea crítico, añade un comentario mencionando al mantenedor y solicita aprobación antes del merge.
