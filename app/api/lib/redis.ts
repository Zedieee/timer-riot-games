// Helper para manejar tanto Vercel KV como Upstash Redis
// Ambos son compatibles y usan la misma interfaz

export async function getRedisClient() {
  // Detectar si estamos usando Vercel KV o Upstash directo
  const hasVercelKV = process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN;
  const hasUpstash = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN;

  if (hasVercelKV) {
    // Usar Vercel KV (wrapper de Upstash)
    const { kv } = await import('@vercel/kv');
    return kv;
  } else if (hasUpstash) {
    // Usar Upstash Redis directamente
    const { Redis } = await import('@upstash/redis');
    return Redis.fromEnv();
  } else {
    throw new Error('No Redis configuration found. Please configure either Vercel KV or Upstash Redis.');
  }
}
