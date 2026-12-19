# 🚀 Guía de Despliegue en Vercel

## Paso 1: Preparar el repositorio

```bash
# Inicializar git si no está inicializado
git init

# Agregar todos los archivos
git add .

# Hacer commit
git commit -m "Initial commit: LoL Season Timer with Perplexity AI"

# Crear repositorio en GitHub y pushear
git remote add origin https://github.com/tu-usuario/timer-riot-games.git
git branch -M main
git push -u origin main
```

## Paso 2: Desplegar en Vercel

1. **Ve a [vercel.com](https://vercel.com)** e inicia sesión
2. Click en **"Add New Project"**
3. **Importa tu repositorio** de GitHub
4. Vercel detectará automáticamente que es Next.js

## Paso 3: Crear Vercel KV Database

1. En tu proyecto de Vercel, ve a la pestaña **"Storage"**
2. Click en **"Create Database"**
3. Selecciona **"KV" (Redis)**
4. Dale un nombre: `lol-season-timer-kv`
5. Selecciona tu región preferida (ej: US East)
6. Click en **"Create"**

✅ Vercel automáticamente añadirá estas variables de entorno:
- `KV_REST_API_URL`
- `KV_REST_API_TOKEN`
- `KV_REST_API_READ_ONLY_TOKEN`

## Paso 4: Añadir Variables de Entorno

Ve a **Settings → Environment Variables** y añade:

### Variables requeridas:

```env
# Perplexity AI (obligatorio para actualización automática)
PERPLEXITY_API_KEY=pplx-tu-api-key-aqui

# Protección de endpoints
UPDATE_API_KEY=genera-una-clave-secreta-aqui
CRON_SECRET=genera-otra-clave-secreta-aqui

# URL de tu proyecto (reemplaza con tu dominio)
NEXT_PUBLIC_BASE_URL=https://tu-proyecto.vercel.app
```

### 🔑 Para generar claves secretas seguras:

**En Windows (PowerShell):**
```powershell
# Para UPDATE_API_KEY
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | % {[char]$_})

# Para CRON_SECRET
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | % {[char]$_})
```

**En Linux/Mac:**
```bash
openssl rand -base64 32
```

## Paso 5: Verificar el Cron Job

El archivo `vercel.json` ya está configurado:

```json
{
  "crons": [
    {
      "path": "/api/cron/update-season",
      "schedule": "0 0 * * *"
    }
  ]
}
```

Este cron job se ejecutará **diariamente a medianoche UTC** y:
1. Verificará si la temporada ya terminó
2. Si terminó, llamará a Perplexity AI para obtener las nuevas fechas
3. Actualizará automáticamente la base de datos KV

## Paso 6: Deploy!

1. Click en **"Deploy"**
2. Espera a que termine el build (1-2 minutos)
3. ¡Listo! Tu timer estará en línea 🎉

## 🧪 Verificar que funciona

### 1. Verificar el timer:
```
https://tu-proyecto.vercel.app
```

### 2. Verificar la API:
```
https://tu-proyecto.vercel.app/api/season-end
```

Deberías ver:
```json
{
  "startDate": "2025-01-09T00:00:00.000Z",
  "endDate": "2025-12-09T00:00:00.000Z",
  "seasonName": "Season 2025",
  "isDefault": false,
  "cached": false,
  "source": "Perplexity AI"
}
```

### 3. Probar actualización manual (opcional):
```bash
curl -X POST https://tu-proyecto.vercel.app/api/update-season \
  -H "Authorization: Bearer $UPDATE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "startDate": "2025-09-03T00:00:00Z",
    "endDate": "2025-12-09T23:59:59Z",
    "seasonName": "Season 2025 - Split 3"
  }'
```

### Credenciales de operaciones administrativas

| Operaciones | Credencial de entrada |
| --- | --- |
| `POST /api/update-season` y `POST /api/ai-update-season` | `UPDATE_API_KEY`. Las llamadas existentes pueden enviar el campo JSON `apiKey`. |
| `POST /api/newsletter/send-reminder` | `NEWSLETTER_SECRET`. Las llamadas existentes pueden enviar el campo JSON `secret`. |
| `POST /api/social/auto-share` y `GET /api/social/test` | `CRON_SECRET` en la cabecera `Authorization`. |

Usa `Authorization: Bearer <credencial>` para las llamadas nuevas. Cuando la cabecera está presente se valida esa credencial. Las solicitudes con configuración ausente o credencial incorrecta reciben `401` antes de ejecutar la operación.

Si una automatización de `/api/ai-update-season` enviaba la clave de Perplexity, actualízala para que use `UPDATE_API_KEY` antes de publicar. `PERPLEXITY_API_KEY`, `RESEND_API_KEY` y las claves de Twitter/X son credenciales de proveedor y se usan en el servidor.

## 📊 Monitorear

### Ver logs del Cron Job:
1. Ve a tu proyecto en Vercel
2. Pestaña **"Logs"**
3. Filtra por `/api/cron/update-season`

### Ver datos en KV:
1. Ve a **"Storage"** → Tu KV database
2. Pestaña **"Data"**
3. Deberías ver las keys:
   - `lol_season_start_date`
   - `lol_season_end_date`
   - `lol_season_name`

## 🎯 Flujo Automático en Producción

```
Usuario visita la página
    ↓
Next.js hace SSR
    ↓
Llama a /api/season-end
    ↓
API consulta Vercel KV
    ↓
Si no hay datos → llama a Perplexity AI automáticamente
    ↓
Guarda en KV
    ↓
Retorna datos al timer
    ↓
Página se renderiza con countdown

Cada día a medianoche UTC:
    ↓
Cron job verifica si terminó la temporada
    ↓
Si terminó → llama a Perplexity AI
    ↓
Actualiza KV con nueva temporada
    ↓
Siguiente visita muestra nueva temporada
```

## 🔧 Troubleshooting

### Versión de Node.js para Studio y noticias

Para compilar en local o en staging, usa una versión actualizada de Node.js 22 LTS. La instalación con el lockfile de F1-05 requiere al menos Node.js 22.22.2 dentro de esa versión mayor.

### Límites de las API públicas

En Vercel los límites usan la IP que proporciona la plataforma y la conexión Redis existente. Cada operación cuenta por separado. El contador de artículos comparte el cupo de lectura y escritura.

| Operación | Solicitudes por visitante | Ventana |
| --- | ---: | --- |
| Decay | 12 | 1 minuto |
| Suscripción a recordatorios | 5 | 10 minutos |
| Contador de páginas | 60 | 1 minuto |
| Contador de artículos | 120 | 1 minuto |
| Imágenes Open Graph | 120 | 1 minuto |

Las respuestas `429` incluyen `Retry-After`. Si Redis falla, decay y las altas responden `503` para proteger Riot y el servicio de correo. Los contadores y las imágenes mantienen su comportamiento normal en la medida en que sus propios servicios estén disponibles. En Vercel Logs se puede filtrar por `[rate-limit] Redis unavailable` o por los códigos HTTP para revisar la frecuencia por ruta. Las pruebas usan Redis simulado.

### Error: "PERPLEXITY_API_KEY not configured"
→ Añade la variable de entorno en Vercel Settings

### Error: "Failed to fetch season data"
→ Verifica que el KV store esté conectado

### El cron job no funciona
Confirma en Vercel que `CRON_SECRET` esté configurado en el entorno Production antes de publicar cambios a estas rutas. Vercel envía esa credencial como `Authorization: Bearer <CRON_SECRET>`. Las llamadas manuales requieren la misma cabecera. Si falta la configuración o la credencial es incorrecta, la ruta responde `401` antes de iniciar la tarea. [Autenticación de cron en Vercel](https://vercel.com/docs/cron-jobs/manage-cron-jobs#securing-cron-jobs)

Una vez publicado el cambio, revisa en Vercel el resultado de la siguiente ejecución programada de cada ruta en `vercel.json`. Ante respuestas `401`, verifica el entorno y corrige la configuración de la credencial antes de reintentar.

### Las fechas no se actualizan
→ Ve a Logs y busca errores en `/api/cron/update-season`

## 📝 Notas Importantes

- **Primera carga**: Si no hay datos en KV, automáticamente llamará a Perplexity
- **Cache**: La página se revalida cada 5 minutos (300 segundos)
- **Cron Job**: Se ejecuta automáticamente, no necesitas hacer nada
- **API de Perplexity**: Usa el modelo `sonar` con búsqueda web en tiempo real

## 🎉 ¡Todo listo!

Tu timer de League of Legends está ahora en producción y se actualizará automáticamente cuando termine cada temporada. 🚀
