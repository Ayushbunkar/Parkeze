const failedAttempts = new Map<
  string,
  { count: number; firstAttemptAt: number; lockedUntil?: number }
>();

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_MS = 15 * 60 * 1000;

export function checkLoginAllowed(
  key: string,
  now = Date.now()
): { allowed: boolean; retryAfterSeconds?: number } {
  const rec = failedAttempts.get(key);
  if (!rec) return { allowed: true };

  if (rec.lockedUntil && rec.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((rec.lockedUntil - now) / 1000),
    };
  }

  if (now - rec.firstAttemptAt > WINDOW_MS) {
    failedAttempts.delete(key);
    return { allowed: true };
  }

  return { allowed: true };
}

export function recordFailedLogin(
  key: string,
  now = Date.now()
): { locked: boolean; attemptsRemaining: number } {
  const existing = failedAttempts.get(key);
  if (!existing || now - existing.firstAttemptAt > WINDOW_MS) {
    failedAttempts.set(key, { count: 1, firstAttemptAt: now });
    return { locked: false, attemptsRemaining: MAX_FAILED_ATTEMPTS - 1 };
  }

  const nextCount = existing.count + 1;
  if (nextCount >= MAX_FAILED_ATTEMPTS) {
    failedAttempts.set(key, {
      count: nextCount,
      firstAttemptAt: existing.firstAttemptAt,
      lockedUntil: now + LOCKOUT_MS,
    });
    return { locked: true, attemptsRemaining: 0 };
  }

  failedAttempts.set(key, {
    count: nextCount,
    firstAttemptAt: existing.firstAttemptAt,
  });
  return { locked: false, attemptsRemaining: MAX_FAILED_ATTEMPTS - nextCount };
}

export function clearLoginFailures(key: string): void {
  failedAttempts.delete(key);
}
