export function generateSlug(title: string, uniqueId?: string): string {
  const baseSlug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .replace(/[^a-z0-9\s-]/g, '') // Remove special chars
    .trim()
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Remove consecutive hyphens
    .substring(0, 80); // Limit length for base slug
  
  // Agregar ID único al final para evitar duplicados
  if (uniqueId) {
    return `${baseSlug}-${uniqueId}`;
  }
  
  return baseSlug;
}
