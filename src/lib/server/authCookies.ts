export const ADMIN_SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export const adminCookieOptions = {
  name: "pf-admin",
  path: "/",
  sameSite: "lax" as const,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};

export function withAdminSessionLifetime<T extends { maxAge?: number }>(options: T): T {
  return options.maxAge === 0 ? options : { ...options, maxAge: ADMIN_SESSION_MAX_AGE_SECONDS };
}
