export function normalizeSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9/_-]+/g, "-")
    .replace(/\/+/g, "/")
    .replace(/^-+|-+$/g, "");
  if (!cleaned) return "/";
  return cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
}

export function sanitizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^\s*javascript\s*:/i.test(trimmed) || /^\s*data\s*:/i.test(trimmed)) {
    throw new Error("Unsafe URL scheme is not allowed.");
  }
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("mailto:")
  ) {
    return trimmed;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  throw new Error("URL must be a relative path (/...), https:// URL, or mailto: link.");
}

export async function withTimeout<T>(
  promiseOrBuilder: PromiseLike<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s.`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([Promise.resolve(promiseOrBuilder), timeoutPromise]);
  } finally {
    if (timerId !== undefined) clearTimeout(timerId);
  }
}

export async function getSessionWith8sTimeout(
  getSessionFn: () => PromiseLike<{ data: { session: unknown }; error: unknown }>,
  clearStaleSessionFn: () => Promise<void>
) {
  try {
    return await withTimeout(getSessionFn(), 8000, "Session check");
  } catch {
    await clearStaleSessionFn().catch(() => {});
    return { data: { session: null }, error: null };
  }
}
