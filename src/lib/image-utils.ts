const CONFIGURED_IMAGE_HOSTS = new Set(["images.unsplash.com"]);

export function isValidImageUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) {
    return trimmed.length > 1 && !trimmed.startsWith("//");
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isConfiguredImageHost(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) {
    return trimmed.length > 1 && !trimmed.startsWith("//");
  }

  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" &&
      CONFIGURED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

export function validateImageUrls(urls: string[]): {
  validUrls: string[];
  invalidUrls: string[];
} {
  const validUrls: string[] = [];
  const invalidUrls: string[] = [];

  for (const raw of urls) {
    const cleaned = raw.trim();
    if (!cleaned) continue;
    if (isValidImageUrl(cleaned)) {
      if (!validUrls.includes(cleaned)) {
        validUrls.push(cleaned);
      }
    } else {
      invalidUrls.push(cleaned);
    }
  }

  return { validUrls, invalidUrls };
}
