# Solución: Generación de Noticias con Perplexity

> **Nota:** Los endpoints de generación/scraping de noticias fueron movidos a un servicio externo (Render) y ya no existen en este repo. El código extraído está en `news-creation-service.md`. El resto de este documento queda como referencia histórica.

## Problema Identificado

El endpoint `/api/news/generate` tenía procesamiento en segundo plano (`processArticlesInBackground`) que **nunca se completaba** porque:

1. Vercel responde inmediatamente al cliente
2. Vercel mata el proceso del serverless function después de 60 segundos
3. El procesamiento en background se interrumpe antes de guardar los artículos en la base de datos

**Resultado**: Las noticias se buscaban con Perplexity pero nunca se guardaban en Supabase.

## Solución Implementada

Aplicamos la misma arquitectura que funciona para Riot News Scraper: **separar en dos endpoints** y usar **GitHub Actions para orquestar**.

### Arquitectura Nueva

```
GitHub Actions (sin timeout)
    ↓
1. GET /api/news/generate/list
   - Busca noticias con Perplexity (rápido, <10s)
   - Devuelve JSON con lista de artículos
   - NO procesa contenido pesado
    ↓
2. Loop por cada artículo
    ↓
   POST /api/news/generate/process
   - Scrapea contenido real del source URL
   - Mejora con DeepSeek AI
   - Guarda en Supabase
   - Máximo 60s por artículo (dentro del límite)
```

### Archivos Creados

#### 1. `/app/api/news/generate/list/route.ts`
**Propósito**: Endpoint rápido que solo usa Perplexity para buscar noticias

**Características**:
- Timeout: 30 segundos (suficiente para 4 queries a Perplexity)
- Busca en 4 categorías: riot, esports, streamers, patches
- 2 artículos por categoría = ~8 artículos totales
- Devuelve JSON con metadatos (title, summary, content, sourceUrl)
- **NO** scrapea ni mejora contenido

#### 2. `/app/api/news/generate/process/route.ts`
**Propósito**: Procesar un artículo individual con scraping + IA + guardado

**Características**:
- Timeout: 60 segundos (máximo de Vercel)
- Recibe JSON con un artículo de Perplexity
- Intenta scrapear contenido real del sourceUrl
- Si scraping exitoso (>100 chars):
  - Mejora con DeepSeek AI (blogger profesional)
  - Usa imagen scrapeada si existe
- Si scraping falla:
  - Usa contenido original de Perplexity
- Guarda en Supabase con slug único
- Logging detallado para debugging

#### 3. `/app/api/news/cleanup/route.ts`
**Propósito**: Eliminar noticias antiguas (>30 días)

**Características**:
- Timeout: 10 segundos
- DELETE endpoint separado
- Se ejecuta una vez por día antes de procesar nuevos artículos
- Evita acumulación infinita en la base de datos

### Workflow Actualizado

**Archivo**: `.github/workflows/news-cron.yml`

**Cambios**:
```yaml
# ANTES: Un solo POST que fallaba
curl -X POST /api/news/generate

# AHORA: Tres pasos separados
1. GET /api/news/generate/list → articles.json
2. DELETE /api/news/cleanup
3. Loop: POST /api/news/generate/process (por cada artículo)
```

**Flujo completo**:
1. Busca noticias con Perplexity
2. Guarda respuesta en `articles.json`
3. Cuenta cuántos artículos encontró
4. Limpia noticias antiguas
5. Loop por cada artículo:
   - Extrae con `jq`
   - POST a `/process`
   - Espera 2 segundos entre artículos
6. Reporta éxito/fallo

## Comparación con Sistema Anterior

| Aspecto | ANTES (Roto) | AHORA (Funcional) |
|---------|--------------|-------------------|
| **Arquitectura** | Un endpoint monolítico | Separado: list + process |
| **Orquestación** | Vercel (60s timeout) | GitHub Actions (sin límite) |
| **Procesamiento** | Background (se interrumpe) | Secuencial con esperas |
| **Fallback** | ❌ Sin fallback | ✅ Usa contenido Perplexity si falla scraping |
| **Logging** | Básico | Detallado con emojis y estadísticas |
| **Guardar artículos** | ❌ Se interrumpía | ✅ Uno por uno, garantizado |

## Beneficios de la Nueva Arquitectura

### ✅ Ventajas

1. **Funcionamiento garantizado**: GitHub Actions no tiene timeout
2. **Debugging fácil**: Logs claros en cada paso
3. **Resiliente**: Si falla un artículo, continúa con el siguiente
4. **Escalable**: Fácil agregar más categorías o artículos
5. **Control fino**: Delay entre artículos evita rate limits
6. **Fallback robusto**: Siempre guarda algo (Perplexity o scrapeado)

### ⚠️ Consideraciones

1. **Tiempo total**: ~8 artículos × 30s = ~4 minutos por ejecución
2. **GitHub Actions**: 2000 minutos gratis/mes (suficiente para crons diarios)
3. **Rate limits**: Delay de 2s entre artículos protege APIs

## Migración del Sistema Antiguo

El endpoint original `/api/news/generate` **sigue existiendo** pero ya no se usa. 

**No se eliminó por**:
- Compatibilidad con posibles integraciones externas
- Referencia del código original
- Posible uso manual/debugging

**Para eliminarlo** (opcional):
```bash
rm app/api/news/generate/route.ts
```

## Testing

### Manual desde GitHub Actions
1. Ve a: https://github.com/Zedieee/timer-riot-games/actions
2. Selecciona: "Generate Daily News"
3. Click: "Run workflow" → "Run workflow"
4. Espera ~4 minutos
5. Verifica: https://timer-riot-games.vercel.app/news

### Manual desde local
```bash
# 1. Buscar artículos
curl -X GET "https://timer-riot-games.vercel.app/api/news/generate/list" \
  -H "Authorization: Bearer YOUR_CRON_SECRET" \
  | jq . > articles.json

# 2. Procesar primer artículo
curl -X POST "https://timer-riot-games.vercel.app/api/news/generate/process" \
  -H "Authorization: Bearer YOUR_CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d @article_payload.json

# 3. Limpiar antiguas
curl -X DELETE "https://timer-riot-games.vercel.app/api/news/cleanup" \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

## Monitoreo

**Logs en Vercel**:
- https://vercel.com/zedieees-projects/timer-riot-games/logs

**Buscar en logs**:
- `🔍` = Inicio de búsqueda
- `📰` = Artículos encontrados
- `🔄` = Procesando artículo
- `✅` = Éxito
- `❌` = Error

## Próximos Pasos

1. ✅ Commit y push de los cambios
2. ✅ Ejecutar workflow manualmente para probar
3. ✅ Verificar artículos en /news
4. ⏳ Esperar cron automático mañana a las 8 AM CST
5. ⏳ Monitorear calidad de blogs generados

## Resumen

**El problema**: Background processing en Vercel no funciona por el timeout de 60s.

**La solución**: Separar en list (rápido) + process (individual) + orquestar con GitHub Actions (sin timeout).

**El resultado**: Sistema robusto que garantiza generación y guardado de noticias diarias.
