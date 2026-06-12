/** Accept only real remote image URLs — never data: URIs or lazy-load placeholders. */
export function isValidRemoteImageUrl(url: string | undefined | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return false;
  if (trimmed.includes('data:image')) return false;
  if (trimmed.length < 12) return false;
  return true;
}

export function resolveAbsoluteImageUrl(url: string, baseUrl: string): string | undefined {
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:')) return undefined;

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return isValidRemoteImageUrl(trimmed) ? trimmed : undefined;
  }

  try {
    const resolved = new URL(trimmed, baseUrl).toString();
    return isValidRemoteImageUrl(resolved) ? resolved : undefined;
  } catch {
    return undefined;
  }
}

export function pickImageFromSrcset(srcset: string | undefined): string | undefined {
  if (!srcset) return undefined;
  const first = srcset.split(',')[0]?.trim().split(/\s+/)[0];
  return first && isValidRemoteImageUrl(first) ? first : undefined;
}

export function pickBestImageAttr(attrs: {
  src?: string;
  dataSrc?: string;
  dataLazySrc?: string;
  srcset?: string;
}): string | undefined {
  const candidates = [
    attrs.src,
    attrs.dataSrc,
    attrs.dataLazySrc,
    pickImageFromSrcset(attrs.srcset),
  ];

  for (const candidate of candidates) {
    if (candidate && !candidate.startsWith('data:') && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }

  return undefined;
}
