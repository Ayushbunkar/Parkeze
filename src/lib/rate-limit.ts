const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit({
  key,
  limit = 30,
  windowMs = 60_000,
  now = Date.now(),
}: {
  key: string;
  limit?: number;
  windowMs?: number;
  now?: number;
}): { allowed: boolean; remaining: number; resetAt: number } {
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: limit - 1, resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: limit - existing.count,
    resetAt: existing.resetAt,
  };
}
