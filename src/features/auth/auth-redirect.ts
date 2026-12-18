const DEFAULT_AUTH_REDIRECT = "/dashboard";
const REDIRECT_ORIGIN = "https://portfolios.local";

export function sanitizeNextPath(value: unknown): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//")
  ) {
    return DEFAULT_AUTH_REDIRECT;
  }

  const destination = new URL(value, REDIRECT_ORIGIN);
  if (destination.origin !== REDIRECT_ORIGIN) {
    return DEFAULT_AUTH_REDIRECT;
  }

  return `${destination.pathname}${destination.search}${destination.hash}`;
}
