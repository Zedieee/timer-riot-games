# ⏱️ League of Legends Season Timer# League of Legends Season Timer 🎮



Countdown timer inspirado en el diseño de Fortnite para la temporada actual de League of Legends.Un temporizador de cuenta regresiva para el final de la temporada actual de League of Legends, inspirado en el diseño de Fortnite.



![Next.js](https://img.shields.io/badge/Next.js-16-black)![League of Legends Timer](https://img.shields.io/badge/Next.js-16.0-black?style=for-the-badge&logo=next.js)

![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)

![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8)![Vercel](https://img.shields.io/badge/Vercel-Deploy-black?style=for-the-badge&logo=vercel)



## ✨ Características## 🚀 Características



- ⏳ **Countdown en tiempo real** - Actualización cada segundo- ⏰ **Temporizador en tiempo real** - Cuenta regresiva precisa hasta el final de la temporada

- 📊 **Barra de progreso** - Visual desde el inicio de la temporada- 🎨 **Diseño moderno** - Inspirado en el estilo visual de Fortnite pero con temática de LoL

- 🤖 **Actualización automática** - Usa Perplexity AI para buscar nuevas fechas cuando expira la temporada- 📊 **Barra de progreso** - Visualiza el avance de la temporada actual

- 🎨 **Diseño moderno** - Inspirado en Fortnite con gradientes vibrantes- 🔄 **Actualización automática** - Sistema para actualizar la fecha cuando termina la temporada

- ⚡ **Edge Runtime** - Respuesta ultra rápida- 🤖 **Integración con DeepSeek AI** - Obtiene fechas reales automáticamente

- 💾 **Vercel KV** - Base de datos Redis para persistencia- 💾 **Base de datos en la nube** - Usa Vercel KV (Redis) para almacenar la fecha

- 🌐 **Server-Side Rendering** - Optimizado con Next.js 16

## 🚀 Instalación

## 🛠️ Tecnologías

```bash

# Clonar el repositorio- **Next.js 16** - Framework React con App Router

git clone <tu-repo>- **TypeScript** - Tipado estático

cd timer-riot-games- **Tailwind CSS 4** - Estilos modernos

- **Vercel KV** - Base de datos Redis en la nube

# Instalar dependencias- **DeepSeek AI** - IA para obtener fechas de temporadas

npm install- **date-fns** - Manejo de fechas



# Configurar variables de entorno## 📦 Instalación

cp .env.example .env.local

# Edita .env.local con tus claves1. Clona el repositorio:

```bash

# Ejecutar en desarrollogit clone <tu-repo>

npm run devcd timer-riot-games

``````



## 🔧 Variables de Entorno2. Instala las dependencias:

```bash

Crea un archivo `.env.local` con:npm install

```

```env

# Perplexity AI (para actualización automática)3. Configura las variables de entorno:

PERPLEXITY_API_KEY=your-key-here```bash

cp .env.example .env.local

# Vercel KV (producción)```

KV_REST_API_URL=your-kv-url

KV_REST_API_TOKEN=your-kv-token4. Configura Vercel KV:

   - Ve a [Vercel Dashboard](https://vercel.com/dashboard)

# Protección de endpoints   - Crea un nuevo KV store

UPDATE_API_KEY=your-secret-key   - Copia las credenciales a `.env.local`

CRON_SECRET=your-cron-secret

5. (Opcional) Configura DeepSeek para fechas automáticas:

# URL de producción (para cron jobs)   - Obtén tu API key en [DeepSeek Platform](https://platform.deepseek.com/)

NEXT_PUBLIC_BASE_URL=https://your-domain.vercel.app   - Añade `DEEPSEEK_API_KEY` a `.env.local`

# Stripe Buy Button (donaciones)
# Configura estos valores en Vercel (Environment Variables) y en tu `.env.local`.
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_********
NEXT_PUBLIC_STRIPE_BUY_BUTTON_ID_US=buy_btn_1TSsXJBMH2v3N3d2uDJfe6NB
NEXT_PUBLIC_STRIPE_BUY_BUTTON_ID_MX=buy_btn_1TSryJBMH2v3N3d2zWWbwK4F

# (Legacy) Si solo quieres un botón, aún funciona:
# NEXT_PUBLIC_STRIPE_BUY_BUTTON_ID=buy_btn_...

```   - Ver guía completa en `GUIA_DEEPSEEK.md`



## 🔄 Flujo Automático6. Ejecuta el proyecto en desarrollo:

```bash

1. **La página muestra el countdown** de la temporada actualnpm run dev

2. **Cuando expira la fecha**, el cron job de Vercel se ejecuta diariamente```

3. **El cron detecta** que la temporada terminó

4. **Llama a Perplexity AI** para buscar la nueva fecha en internet## ⚙️ Configuración de Vercel KV

5. **Actualiza la base de datos** automáticamente

6. **El timer se actualiza** con la nueva temporada### Paso 1: Crear un KV Store



## 📦 Despliegue en Vercel1. Ve a tu [Vercel Dashboard](https://vercel.com/dashboard)

2. Selecciona tu proyecto o crea uno nuevo

1. **Push a GitHub**3. Ve a la pestaña **Storage**

   ```bash4. Click en **Create Database**

   git push origin main5. Selecciona **KV (Redis)**

   ```6. Dale un nombre (ej: `lol-season-timer`)

7. Selecciona la región más cercana a tus usuarios

2. **Importar en Vercel**

   - Ve a [vercel.com](https://vercel.com)### Paso 2: Obtener las credenciales

   - Importa tu repositorio

Una vez creado el KV store, Vercel te mostrará las siguientes variables:

3. **Crear Vercel KV**

   - En tu proyecto → Storage → Create Database```env

   - Selecciona "KV"KV_URL="redis://..."

   - Las variables de entorno se añaden automáticamenteKV_REST_API_URL="https://..."

KV_REST_API_TOKEN="..."

4. **Añadir variables de entorno**KV_REST_API_READ_ONLY_TOKEN="..."

   - Settings → Environment Variables```

   - Añade: `PERPLEXITY_API_KEY`, `UPDATE_API_KEY`, `CRON_SECRET`, `NEXT_PUBLIC_BASE_URL`

Copia estas variables a tu archivo `.env.local`.

5. **Deploy automático** ✅

### Paso 3: Variables de entorno adicionales

## 🛠️ Tecnologías

Añade también:

- **Next.js 16** - App Router + Edge Runtime

- **TypeScript** - Type safety```env

- **Tailwind CSS 4** - Estilos modernosUPDATE_API_KEY="tu-clave-secreta-aqui"

- **Vercel KV** - Redis databaseNEXT_PUBLIC_BASE_URL="http://localhost:3000"

- **Perplexity AI** - Web search en tiempo real```

- **date-fns** - Manipulación de fechas

> ⚠️ **Importante**: Genera una `UPDATE_API_KEY` segura. Puedes usar: `openssl rand -base64 32`

## 📝 Estructura del Proyecto

## 🌐 Deploy en Vercel

```

app/1. Push tu código a GitHub

├── api/

│   ├── season-end/          # GET endpoint para obtener fecha2. Importa el proyecto en Vercel:

│   ├── ai-update-season/    # POST endpoint para consultar Perplexity   - Ve a [Vercel Dashboard](https://vercel.com/new)

│   ├── update-season/       # POST endpoint para actualización manual   - Click en **Import Project**

│   └── cron/   - Selecciona tu repositorio

│       └── update-season/   # Cron job automático

├── components/3. Configura las variables de entorno:

│   └── CountdownTimer.tsx   # Componente del timer   - Las variables de KV se añaden automáticamente al conectar el store

├── page.tsx                 # Página principal   - Añade manualmente:

└── globals.css              # Estilos globales     - `UPDATE_API_KEY`

     - `DEEPSEEK_API_KEY` (opcional, para fechas automáticas)

vercel.json                  # Configuración del cron job     - `CRON_SECRET`

```     - `NEXT_PUBLIC_BASE_URL` (tu dominio de producción)



## 🎯 API Endpoints4. Deploy! 🚀



- `GET /api/season-end` - Obtiene la fecha actual## 📡 API Endpoints

- `POST /api/ai-update-season` - Consulta Perplexity AI

- `POST /api/update-season` - Actualización manual### GET `/api/season-end`

- `GET /api/cron/update-season` - Cron job (protegido)

Obtiene la fecha de finalización de la temporada actual.

## 📄 Licencia

**Respuesta:**

MIT```json

{
  "endDate": "2026-01-10T00:00:00Z",
  "seasonName": "Season 2025",
  "isDefault": false
}
```

### POST `/api/update-season`

Actualiza la fecha de finalización (protegido con API key).

**Request:**
```json
{
  "endDate": "2026-01-10T00:00:00Z",
  "apiKey": "tu-api-key-secreta"
}
```

**Respuesta:**
```json
{
  "success": true,
  "endDate": "2026-01-10T00:00:00Z",
  "message": "Season end date updated successfully"
}
```

### POST `/api/ai-update-season`

Consulta a Perplexity para obtener las fechas de temporada. Autentica la solicitud con `Authorization: Bearer <UPDATE_API_KEY>`. Las llamadas existentes pueden enviar `apiKey` en el cuerpo JSON con el valor de `UPDATE_API_KEY`. El servidor usa `PERPLEXITY_API_KEY` para consultar al proveedor.

**Cuerpo con autenticación por cabecera**
```json
{}
```

**Respuesta:**
```json
{
  "success": true,
  "endDate": "2026-01-10T23:59:59Z",
  "seasonName": "Season 2025",
  "source": "Perplexity AI (with web search)",
  "saved": true,
  "message": "Date fetched from AI and saved to database"
}
```

### Ejemplo con cURL:

```bash
# Actualización manual
curl -X POST https://tu-dominio.vercel.app/api/update-season \
  -H "Content-Type: application/json" \
  -d '{
    "endDate": "2026-01-10T00:00:00Z",
    "apiKey": "tu-api-key-secreta"
  }'

# Actualización asistida por Perplexity
curl -X POST https://tu-dominio.vercel.app/api/ai-update-season \
  -H "Authorization: Bearer $UPDATE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{}'
```

## 🤖 Integración con DeepSeek ✅ IMPLEMENTADO

El proyecto ahora incluye integración completa con DeepSeek AI para obtener automáticamente las fechas reales de las temporadas de League of Legends.

### Configuración Rápida:

1. **Obtén tu API key**: [DeepSeek Platform](https://platform.deepseek.com/)
2. **Añade a `.env.local`**:
   ```env
   DEEPSEEK_API_KEY="sk-tu-api-key-aqui"
   ```
3. **Prueba la integración**:
   ```powershell
   .\test-deepseek.ps1
   ```

### Características:

✅ **Consulta automática** - Obtiene fechas reales de temporadas  
✅ **Validación inteligente** - Verifica que las fechas sean válidas y futuras  
✅ **Cron job integrado** - Actualiza automáticamente cuando termina una temporada  
✅ **Fallback seguro** - Si falla, usa fecha por defecto  
✅ **Documentación completa** - Ver `GUIA_DEEPSEEK.md` para más detalles

### Ejemplo de uso:

```typescript
// El sistema consulta automáticamente a DeepSeek
async function updateSeasonFromAI() {
  const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      messages: [{
        role: 'user',
        content: '¿Cuándo termina la próxima temporada de League of Legends?'
      }]
    })
  });
  
  // Procesar respuesta y actualizar KV
}
```

## 📝 Estructura del Proyecto

```
timer-riot-games/
├── app/
│   ├── api/
│   │   ├── season-end/
│   │   │   └── route.ts          # GET fecha de temporada
│   │   └── update-season/
│   │       └── route.ts          # POST actualizar fecha
│   ├── components/
│   │   └── CountdownTimer.tsx    # Componente del temporizador
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                  # Página principal
├── public/
├── .env.example
├── .env.local                    # Variables de entorno (no commitear)
├── next.config.ts
├── package.json
└── README.md
```

## 🎨 Personalización

### Cambiar el diseño

Edita `app/components/CountdownTimer.tsx` para personalizar:
- Colores
- Fuentes
- Animaciones
- Formato de tiempo

### Cambiar el fondo

1. Añade una imagen a `public/lol-background.jpg`
2. O modifica las clases de Tailwind en `app/(site)/page.tsx`

## 🐛 Solución de problemas

### Error: "KV_URL is not defined"

- Asegúrate de haber creado el KV store en Vercel
- Verifica que las variables estén en `.env.local`
- Reinicia el servidor de desarrollo

### Error: "Failed to fetch season end date"

- Verifica que el KV store esté conectado
- Comprueba que la URL base sea correcta
- Revisa los logs de Vercel

### El temporizador no se actualiza

- Verifica que JavaScript esté habilitado en el navegador
- Comprueba la consola del navegador por errores
- Asegúrate de que la fecha en KV sea válida

## 📄 Licencia

MIT License - siéntete libre de usar este proyecto como quieras.

## 🤝 Contribuciones

Las contribuciones son bienvenidas! Si tienes ideas para mejorar el proyecto:

1. Fork el proyecto
2. Crea una rama (`git checkout -b feature/amazing-feature`)
3. Commit tus cambios (`git commit -m 'Add amazing feature'`)
4. Push a la rama (`git push origin feature/amazing-feature`)
5. Abre un Pull Request

## 📞 Contacto

¿Preguntas o sugerencias? Abre un issue en GitHub.

---

Hecho con ❤️ para la comunidad de League of Legends
