# Configuración de Cloudinary para Imágenes

## 🎯 Problema Resuelto

**Antes**: Las imágenes se enlazaban directamente desde fuentes externas (Riot Games, otras webs)
- ❌ Si la imagen se borra, el enlace se rompe
- ❌ Imágenes detrás de CDN pueden no cargar
- ❌ Sin control sobre las imágenes

**Ahora**: Las imágenes se descargan y suben automáticamente a Cloudinary
- ✅ Control total sobre las imágenes
- ✅ Nunca se pierden las imágenes
- ✅ Optimización automática (compresión, formatos modernos)
- ✅ CDN global rápido de Cloudinary

---

## 📦 Configuración de Cloudinary

### 1. Crear Cuenta en Cloudinary

1. Ve a: https://cloudinary.com/users/register/free
2. Crea una cuenta gratuita
3. Accede al Dashboard

### 2. Obtener Credenciales

En el Dashboard de Cloudinary verás:

```
Cloud name: tu_cloud_name
API Key: 123456789012345
API Secret: abcdef1234567890ABCDEF
```

### 3. Agregar Variables de Entorno en Vercel

Ve a: https://vercel.com/zedieees-projects/timer-riot-games/settings/environment-variables

Añade estas 3 variables:

```bash
CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=abcdef1234567890ABCDEF
```

**Importante**: Marca las variables para:
- ✅ Production
- ✅ Preview
- ✅ Development

---

## 🚀 Cómo Funciona

### Flujo Automático

```
1. Scraper encuentra artículo con imagen
   ↓
2. URL original: https://cmsassets.rgpub.io/sanity/images/...
   ↓
3. Sistema descarga la imagen
   ↓
4. Convierte a base64
   ↓
5. Sube a Cloudinary (carpeta: lol-news/riot o lol-news/perplexity)
   ↓
6. Obtiene URL de Cloudinary: https://res.cloudinary.com/tu_cloud/...
   ↓
7. Guarda URL de Cloudinary en base de datos
```

### Organización en Cloudinary

```
lol-news/
├── riot/          # Imágenes de noticias de Riot Games
└── perplexity/    # Imágenes de noticias de Perplexity
```

### Naming de Imágenes

Cada imagen se nombra basándose en el slug del artículo + timestamp:
```
unlock-runeterras-history-new-lore-1733270400000
```

---

## ⚙️ Características Implementadas

### 1. Descarga Inteligente
- Timeout de 10 segundos
- User-Agent para evitar bloqueos
- Manejo de errores robusto

### 2. Fallback Automático
Si falla la subida a Cloudinary:
- ✅ Usa URL original
- ✅ No rompe el proceso
- ⚠️ Log de advertencia

### 3. Configuración Opcional
Si NO configuras Cloudinary:
- ✅ Sistema funciona igual
- ⚠️ Usa URLs originales
- 📝 Log: "Cloudinary not configured, using original URL"

### 4. Optimización de Cloudinary
Automáticamente:
- ✅ Compresión inteligente
- ✅ Conversión a WebP/AVIF (navegadores modernos)
- ✅ CDN global rápido
- ✅ Cache eficiente

---

## 📊 Plan Gratuito de Cloudinary

**Límites del plan gratis**:
- ✅ 25 créditos/mes
- ✅ ~500 transformaciones
- ✅ 25GB almacenamiento
- ✅ 25GB ancho de banda

**Estimación de uso**:
- ~5-10 artículos/día = ~150-300 imágenes/mes
- Bien dentro del límite gratuito ✅

---

## 🧪 Testing

### Verificar Configuración

Después de agregar las variables en Vercel, el próximo artículo procesado mostrará:

**Con Cloudinary configurado**:
```
📸 Processing image...
   📥 Downloading image from: https://cmsassets.rgpub.io/...
   ☁️ Uploading to Cloudinary...
   ✅ Uploaded to Cloudinary: https://res.cloudinary.com/...
      Size: 245KB
```

**Sin Cloudinary configurado**:
```
⚠️ Cloudinary not configured, using original URL
```

### Ver Imágenes en Cloudinary

1. Ve a: https://cloudinary.com/console/media_library
2. Busca la carpeta `lol-news`
3. Verás todas tus imágenes organizadas

---

## 🔧 Troubleshooting

### Error: "Cloudinary not configured"
- Verifica que las 3 variables estén en Vercel
- Asegúrate de que no tengan espacios extra
- Redeploy después de agregar variables

### Error: "Failed to upload to Cloudinary"
- Verifica que las credenciales sean correctas
- Revisa el log de Vercel para detalles
- Sistema usará URL original como fallback

### Imagen no carga
- Verifica en Cloudinary Media Library que se subió
- Revisa la URL en la base de datos
- Puede ser temporal si la imagen original falló

---

## 💡 Ventajas Adicionales

### SEO Mejorado
- ✅ Imágenes siempre disponibles
- ✅ Carga más rápida (CDN global)
- ✅ Formatos modernos automáticos

### Performance
- ✅ Lazy loading optimizado
- ✅ Responsive images automáticas
- ✅ Menor peso de imágenes

### Seguridad
- ✅ No enlaces directos a fuentes externas
- ✅ Control de acceso
- ✅ Transformaciones seguras

---

## 📝 Próximos Pasos

1. ✅ Crear cuenta en Cloudinary (gratis)
2. ✅ Copiar credenciales del Dashboard
3. ✅ Agregar 3 variables en Vercel
4. ✅ Commit y push de los cambios
5. ✅ Esperar deploy de Vercel
6. ✅ Ejecutar workflow de scraping
7. ✅ Verificar imágenes en Cloudinary Media Library

---

**¿Todo listo?** Después del deploy, el próximo artículo tendrá su imagen alojada en Cloudinary automáticamente 🎉
