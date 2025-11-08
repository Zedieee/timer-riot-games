# ✅ Checklist de Despliegue

## Antes de subir a Vercel

- [ ] El código está funcionando localmente
- [ ] Tienes una cuenta en [Vercel](https://vercel.com)
- [ ] Tienes una cuenta en [GitHub](https://github.com)
- [ ] Tienes tu API key de Perplexity: `PERPLEXITY_API_KEY`

## Paso 1: Preparar Git

```bash
# Inicializar repositorio (si no está inicializado)
git init

# Agregar todos los archivos
git add .

# Hacer commit
git commit -m "feat: League of Legends Season Timer with auto-update"

# Crear repositorio en GitHub y conectar
# Ve a github.com y crea un nuevo repositorio llamado: timer-riot-games
git remote add origin https://github.com/TU-USUARIO/timer-riot-games.git
git branch -M main
git push -u origin main
```

## Paso 2: Subir a Vercel

1. Ve a [vercel.com/new](https://vercel.com/new)
2. Click en "Import Git Repository"
3. Selecciona tu repositorio `timer-riot-games`
4. **NO clicks en Deploy todavía**

## Paso 3: Crear Base de Datos Redis

1. En la vista de configuración, antes de deployar, busca el botón **"Add Integration"** o **"Storage"**
2. Busca **"Upstash"** en el Marketplace
3. Click en **"Upstash"** → **"Continue"**
4. Te pedirá conectar con Upstash (es gratis)
5. Crea una base de datos Redis:
   - Nombre: `lol-timer-redis`
   - Región: Elige la más cercana (ej: US East)
6. Click en **"Create"**
7. Click en **"Connect to Project"** y selecciona tu proyecto

✅ Vercel añadirá automáticamente:
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

## Paso 4: Añadir Variables de Entorno

En la configuración del proyecto, añade estas variables:

### ⚠️ REQUERIDAS:

```
PERPLEXITY_API_KEY=pplx-tu-api-key-de-perplexity
UPDATE_API_KEY=jJgPLY527BNFbUxqvIQluAMnmeKkhptG
CRON_SECRET=tBYgyjrbTcaxk5K9UAMXVo4p3eNuWsPC
```

> 💡 **Tip**: Si perdiste las claves generadas, ejecuta `.\generate-secrets.ps1` nuevamente

### 📝 Opcional (se configura después del deploy):

```
NEXT_PUBLIC_BASE_URL=https://tu-proyecto.vercel.app
```

## Paso 5: Deploy!

1. Click en **"Deploy"**
2. Espera 1-2 minutos
3. ¡Listo! 🎉

## Paso 6: Configurar URL base

1. Copia tu URL de Vercel (ej: `https://timer-riot-games.vercel.app`)
2. Ve a **Settings → Environment Variables**
3. Añade/Edita:
   ```
   NEXT_PUBLIC_BASE_URL=https://tu-proyecto.vercel.app
   ```
4. Click en "Save"
5. Ve a la pestaña "Deployments"
6. Click en el botón "..." del deployment más reciente
7. Click en "Redeploy"

## Verificación Final

### ✅ Verifica que funcione:

1. **Timer funcionando**: 
   - Visita: `https://tu-proyecto.vercel.app`
   - Debe mostrar el countdown con fechas de Perplexity

2. **API funcionando**:
   - Visita: `https://tu-proyecto.vercel.app/api/season-end`
   - Debe devolver JSON con startDate, endDate, seasonName

### 3. **Upstash Redis (Base de Datos)**:
   - Ve a Vercel → Storage → Tu Redis
   - Pestaña "Data"
   - Deberías ver 3 keys: `lol_season_start_date`, `lol_season_end_date`, `lol_season_name`

4. **Cron Job configurado**:
   - Ve a Settings → Crons
   - Deberías ver: `/api/cron/update-season` - Daily at midnight

### 🔍 Si algo no funciona:

- **No muestra fechas**: Ve a Logs y busca errores
- **Error de Perplexity**: Verifica que `PERPLEXITY_API_KEY` esté bien configurada
- **Error de Redis**: Verifica que Upstash Redis esté conectado al proyecto
- **Cron no funciona**: Verifica que `CRON_SECRET` esté configurado

## 🎯 Flujo Automático

Una vez desplegado, el sistema funciona así:

1. **Primera visita**: 
   - Redis está vacío
   - Llama a Perplexity automáticamente
   - Guarda datos en Redis
   - Muestra el timer

2. **Siguientes visitas**:
   - Lee datos de Redis (cache)
   - Revalida cada 5 minutos

3. **Cada día a medianoche**:
   - Cron job verifica si la temporada terminó
   - Si terminó → llama a Perplexity
   - Actualiza Redis con nueva temporada

## 🎉 ¡Todo listo!

Tu timer está en producción y se actualizará automáticamente. 🚀

### Opcional: Configurar dominio personalizado

1. Ve a Settings → Domains
2. Añade tu dominio (ej: loltimer.com)
3. Configura los DNS según las instrucciones
4. Actualiza `NEXT_PUBLIC_BASE_URL` con tu nuevo dominio
