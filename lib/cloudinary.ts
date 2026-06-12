import axios from 'axios';
import { v2 as cloudinary } from 'cloudinary';

// Configurar Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Descarga una imagen desde una URL y la sube a Cloudinary
 * @param imageUrl - URL de la imagen original
 * @param folder - Carpeta en Cloudinary (ej: 'lol-news')
 * @param publicId - ID público opcional para la imagen
 * @returns URL de Cloudinary o null si falla
 */
export async function uploadImageToCloudinary(
  imageUrl: string,
  folder: string = 'lol-news',
  publicId?: string,
  overwrite = false
): Promise<string | null> {
  try {
    if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
      return null;
    }
    if (imageUrl.includes('data:image')) {
      return null;
    }

    // Verificar que Cloudinary esté configurado
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      console.log('⚠️ Cloudinary not configured, using original URL');
      return imageUrl;
    }

    console.log(`   📥 Downloading image from: ${imageUrl.substring(0, 80)}...`);

    // Descargar la imagen
    const response = await axios.get(imageUrl, {
      responseType: 'arraybuffer',
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    // Convertir a base64
    const base64Image = Buffer.from(response.data, 'binary').toString('base64');
    const dataUri = `data:${response.headers['content-type']};base64,${base64Image}`;

    console.log(`   ☁️ Uploading to Cloudinary...`);

    // Subir a Cloudinary
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const uploadOptions: any = {
      folder,
      resource_type: 'image',
      overwrite,
      invalidate: true,
    };

    if (publicId) {
      uploadOptions.public_id = publicId;
    }

    const result = await cloudinary.uploader.upload(dataUri, uploadOptions);

    console.log(`   ✅ Uploaded to Cloudinary: ${result.secure_url}`);
    console.log(`      Size: ${Math.round(result.bytes / 1024)}KB`);

    return result.secure_url;
  } catch (error) {
    console.error('   ❌ Failed to upload to Cloudinary:', error instanceof Error ? error.message : error);
    return null;
  }
}

/**
 * Genera un public_id único basado en el slug del artículo
 */
export function generateImagePublicId(slug: string): string {
  // Limpiar el slug y agregar timestamp para unicidad
  const cleanSlug = slug
    .replace(/[^a-z0-9-]/gi, '-')
    .replace(/-+/g, '-')
    .substring(0, 60);
  
  const timestamp = Date.now();
  return `${cleanSlug}-${timestamp}`;
}

/**
 * Verifica si Cloudinary está configurado
 */
export function isCloudinaryConfigured(): boolean {
  return !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}
