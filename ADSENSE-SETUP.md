# 📊 Configuración de Google AdSense

## 🎯 Paso 1: Obtener tu código de AdSense

1. Ve a tu dashboard de Google AdSense: https://www.google.com/adsense
2. Copia el código que te mostraron (el del screenshot que compartiste):

```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
     crossorigin="anonymous"></script>
```

3. Extrae tu **Client ID**: `ca-pub-XXXXXXXXXXXXXXXX`

---

## 🔧 Paso 2: Configurar en Local

### Actualiza `.env.local`:
```bash
NEXT_PUBLIC_ADSENSE_CLIENT_ID="ca-pub-XXXXXXXXXXXXXXXX"
```

Reemplaza `ca-pub-XXXXXXXXXXXXXXXX` con tu ID real.

---

## ☁️ Paso 3: Configurar en Vercel

1. Ve a: https://vercel.com/zedieees-projects/timer-riot-games/settings/environment-variables
2. Agrega nueva variable:
   - **Name**: `NEXT_PUBLIC_ADSENSE_CLIENT_ID`
   - **Value**: `ca-pub-XXXXXXXXXXXXXXXX`
   - **Environment**: Production. Para pruebas, usa un entorno aislado con un valor ficticio y las solicitudes al proveedor simuladas.
3. Click **Save**
4. **Redeploy** tu proyecto

---

## 📍 Paso 4: Obtener Ad Slots

Después de verificar tu sitio en AdSense:

1. Ve a **Anuncios** → **Por unidad de anuncio**
2. Crea 2 anuncios nuevos:
   - **Nombre**: "Left Sidebar"
   - **Tipo**: Display vertical
   - Copia el `data-ad-slot` (ejemplo: `1234567890`)
   
3. Repite para "Right Sidebar"

4. Actualiza los IDs de las dos posiciones en `app/components/SideRailAds.tsx`. La carga del script toma el identificador de cliente en `app/components/PublicSiteLayout.tsx`.

---

## ✅ Paso 5: Verificar tu sitio en AdSense

1. En AdSense, ve a **Sitios**
2. Agrega tu dominio: `timer-riot-games.vercel.app`
3. Selecciona "Fragmento de código de AdSense" (Ya está implementado ✅)
4. Click en **Verificar**
5. Espera aprobación (puede tomar 1-2 días)

---

## 🎨 Diseño Implementado

- ✅ Banners verticales en los laterales (estilo Fortnite)
- ✅ Solo visibles con al menos 1.680 px de ancho y 640 px de alto
- ✅ Fondo semi-transparente con blur
- ✅ Centrados verticalmente
- ✅ No interfieren con el contenido principal

---

## 🔍 Verificar que funciona

1. Deploy a Vercel
2. Abre tu sitio en pantalla grande (>1280px)
3. Inspecciona la consola del navegador
4. No debe haber errores de AdSense
5. Los espacios de anuncios deben ser visibles

**Nota**: Los anuncios reales solo aparecerán después de:
- Sitio verificado en AdSense ✅
- Dominio aprobado ✅
- Traffic inicial registrado ✅

Mientras tanto, verás espacios vacíos donde irán los ads.

---

## 📝 Variables de Entorno Requeridas

```bash
# En .env.local y Vercel
NEXT_PUBLIC_ADSENSE_CLIENT_ID="ca-pub-XXXXXXXXXXXXXXXX"
```

## 🚀 Deploy

```bash
git add .
git commit -m "feat: Add Google AdSense integration with sidebar ads"
git push
```

¡Listo! 🎉
