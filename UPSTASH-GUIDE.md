# 🚀 Instrucciones para Vercel + Upstash Redis

## ✅ Paso a Paso Completo

### 1. Sube tu código a GitHub

```bash
git init
git add .
git commit -m "feat: LoL Season Timer with Perplexity AI"
git remote add origin https://github.com/TU-USUARIO/timer-riot-games.git
git push -u origin main
```

### 2. Ve a Vercel

1. Abre [vercel.com/new](https://vercel.com/new)
2. Click en **"Import Git Repository"**
3. Selecciona tu repositorio `timer-riot-games`
4. **¡NO hagas click en Deploy todavía!**

### 3. Añade Upstash Redis desde el Marketplace

1. En la página de configuración del proyecto, busca la sección **"Add Integrations"** o **"Marketplace"**
2. Busca **"Upstash"** (icono verde con "U")
3. Click en **"Add"** o **"Continue"**
4. Te redirigirá a Upstash:
   - Si no tienes cuenta, créala (es gratis)
   - Si ya tienes cuenta, inicia sesión
5. Click en **"Create Database"**:
   - **Name**: `lol-timer-redis`
   - **Type**: Redis
   - **Region**: Elige la más cercana (ej: `us-east-1`)
   - **Plan**: Free (256MB)
6. Click en **"Create"**
7. Después de crear, te mostrará una pantalla de confirmación
8. Click en **"Connect to Vercel Project"**
9. Selecciona tu proyecto `timer-riot-games`
10. Click en **"Add Integration"**

✅ **Listo!** Vercel añadirá automáticamente estas variables:
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

### 4. Añade las Variables de Entorno Restantes

En la misma página de configuración, ve a **"Environment Variables"** y añade:

```
PERPLEXITY_API_KEY=pplx-tu-api-key-aqui
UPDATE_API_KEY=jJgPLY527BNFbUxqvIQluAMnmeKkhptG
CRON_SECRET=tBYgyjrbTcaxk5K9UAMXVo4p3eNuWsPC
```

> 💡 Si perdiste las claves generadas, ejecuta `.\generate-secrets.ps1` nuevamente

### 5. Deploy!

1. Ahora sí, click en **"Deploy"**
2. Espera 1-2 minutos mientras Vercel hace el build
3. ¡Listo! 🎉

### 6. Configura la URL Base (después del deploy)

1. Copia tu URL de Vercel (ej: `https://timer-riot-games.vercel.app`)
2. Ve a **Settings → Environment Variables**
3. Click en **"Add New"**
4. Añade:
   ```
   Name: NEXT_PUBLIC_BASE_URL
   Value: https://tu-proyecto.vercel.app
   ```
5. Click en **"Save"**
6. Ve a la pestaña **"Deployments"**
7. Click en el botón **"..."** del deployment más reciente
8. Click en **"Redeploy"**

## ✅ Verificar que Todo Funciona

### 1. Visita tu sitio
```
https://tu-proyecto.vercel.app
```

Deberías ver el timer funcionando con el countdown.

### 2. Verifica la API
```
https://tu-proyecto.vercel.app/api/season-end
```

Deberías ver JSON con:
```json
{
  "startDate": "2025-01-09T00:00:00.000Z",
  "endDate": "2025-12-09T00:00:00.000Z",
  "seasonName": "Season 2025",
  "isDefault": false,
  "source": "Perplexity AI"
}
```

### 3. Verifica Upstash Redis

1. Ve a [console.upstash.com](https://console.upstash.com)
2. Click en tu database `lol-timer-redis`
3. Ve a la pestaña **"Data Browser"**
4. Deberías ver 3 keys:
   - `lol_season_start_date`
   - `lol_season_end_date`
   - `lol_season_name`

### 4. Verifica el Cron Job

1. Ve a tu proyecto en Vercel
2. Settings → Crons
3. Deberías ver: `/api/cron/update-season` - Daily at midnight UTC

## 🔧 Troubleshooting

### "No Redis configuration found"
→ Verifica que Upstash esté conectado y que las variables `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` existan

### "Failed to fetch season data from AI"
→ Verifica que `PERPLEXITY_API_KEY` esté configurada correctamente

### Las fechas no se muestran
→ Ve a Vercel → Logs y busca errores

### El cron job no funciona
→ Verifica que `CRON_SECRET` esté configurado

## 📊 Costos

Todo es **100% GRATIS**:
- ✅ Vercel: Hobby plan (gratis)
- ✅ Upstash Redis: Free tier (256MB, 10K requests/día)
- ✅ Perplexity API: Free tier (5 requests/minuto)

## 🎉 ¡Listo!

Tu timer está ahora en producción y se actualizará automáticamente cada día. El flujo completo:

1. Primera visita → Perplexity obtiene fechas → Guarda en Redis
2. Siguientes visitas → Lee de Redis (cache)
3. Cada día a medianoche → Verifica si expiró → Actualiza automáticamente

🚀 **Todo funciona automáticamente!**
