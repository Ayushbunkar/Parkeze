const SENSITIVE_PREFIXES = [
  "/api/",
  "/admin",
  "/provider",
  "/attendant",
  "/customer/account",
  "/bookings",
  "/payments",
];

const SENSITIVE_EXACT = new Set(["/login", "/register"]);

export function isSensitiveApiOrSessionPath(pathname: string): boolean {
  if (SENSITIVE_EXACT.has(pathname)) return true;
  return SENSITIVE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function isCacheableStaticPath(pathname: string): boolean {
  if (isSensitiveApiOrSessionPath(pathname)) return false;
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/manifest.json" ||
    pathname === "/offline"
  );
}
