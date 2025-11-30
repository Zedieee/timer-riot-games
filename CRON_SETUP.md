# Configuración de Cron Job Gratuito

Como Vercel Cron requiere un plan de pago, usaremos **cron-job.org** (100% gratis).

## Pasos para configurar cron-job.org:

1. **Ve a https://console.cron-job.org/signup**
   - Crea una cuenta gratuita

2. **Crear un nuevo Cron Job:**
   - Haz clic en "Create cronjob"
   
3. **Configuración:**
   - **Title:** `League News Generator`
   - **URL:** `https://timer-riot-games.vercel.app/api/news/generate`
   - **Schedule:** 
     - Execution: `Every day at 8:00 AM` (tu zona horaria)
     - O en formato cron: `0 8 * * *`
   
4. **Headers (importante):**
   - Haz clic en "Request headers"
   - Añade:
     ```
     Authorization: Bearer tBYgyjrbTcaxk5K9UAMXVo4p3eNuWsPC
     ```

5. **Configuración adicional:**
   - Request method: `POST`
   - Timeout: `60 seconds`
   - Enable monitoring: ✅

6. **Guardar y activar**

## Alternativas gratuitas:

### EasyCron (https://www.easycron.com)
- 100 ejecuciones/mes gratis
- Muy fácil de configurar

### GitHub Actions (dentro de tu repo)
Crea `.github/workflows/news-cron.yml`:

```yaml
name: Generate News Daily

on:
  schedule:
    - cron: '0 14 * * *'  # 8 AM CST (UTC-6)
  workflow_dispatch:  # Permite ejecución manual

jobs:
  generate-news:
    runs-on: ubuntu-latest
    steps:
      - name: Call API
        run: |
          curl -X POST https://timer-riot-games.vercel.app/api/news/generate \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}"
```

**Configura el secret:**
1. Ve a tu repo → Settings → Secrets and variables → Actions
2. Añade: `CRON_SECRET` = `tBYgyjrbTcaxk5K9UAMXVo4p3eNuWsPC`

## Verificar que funciona:

Después de configurar, espera a la hora programada o haz una prueba manual en la plataforma elegida.

Verifica en tu página: https://timer-riot-games.vercel.app/news

## Plan Pro de Vercel:

Si prefieres usar Vercel Cron (más profesional):
- Costo: $20/mes
- Los crons en `vercel.json` funcionarán automáticamente
- Sin configuración externa necesaria
