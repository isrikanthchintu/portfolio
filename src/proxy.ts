import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { adminCookieOptions, withAdminSessionLifetime } from "@/lib/server/authCookies";

const LOGIN_PATH = "/admin/login";

function withSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "same-origin");
  return response;
}

function redirectTo(request: NextRequest, pathname: string, carry: NextResponse): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  const redirect = NextResponse.redirect(url);
  for (const cookie of carry.cookies.getAll()) redirect.cookies.set(cookie);
  return withSecurityHeaders(redirect);
}

async function resolveAdmin(request: NextRequest, response: { current: NextResponse }): Promise<boolean> {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) return false;

  const supabase = createServerClient(url, anonKey, {
    cookieOptions: adminCookieOptions,
    auth: { detectSessionInUrl: false },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response.current = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.current.cookies.set(name, value, withAdminSessionLifetime(options));
        }
        for (const [key, value] of Object.entries(headers ?? {})) response.current.headers.set(key, value);
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  return !error && isAdmin === true;
}

export async function proxy(request: NextRequest) {
  const response = { current: NextResponse.next({ request }) };
  const isLoginPage = request.nextUrl.pathname === LOGIN_PATH;

  let isAdmin = false;
  try {
    isAdmin = await resolveAdmin(request, response);
  } catch (error) {
    console.error("[proxy] admin session check failed", error);
  }

  if (isLoginPage && isAdmin) return redirectTo(request, "/admin", response.current);
  if (!isLoginPage && !isAdmin) return redirectTo(request, LOGIN_PATH, response.current);

  return withSecurityHeaders(response.current);
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
