import { isValidEmail, sanitizeSingleLine } from "@/lib/contact/validation";
import { enforceRateLimit, handleRouteError, rejectCrossOrigin, requireAdmin } from "@/lib/server/guards";
import { jsonError, jsonOk, PayloadError, payloadErrorResponse, readJsonBody } from "@/lib/server/http";
import { RATE_LIMITS } from "@/lib/server/rateLimit";
import { createSessionClient } from "@/lib/server/supabase";

const MAX_BODY_BYTES = 2 * 1024;
const INVALID_CREDENTIALS = "Incorrect email or password.";

function parseCredentials(body: unknown): { email: string; password: string } | null {
  if (!body || typeof body !== "object") return null;
  const { email, password } = body as Record<string, unknown>;
  const cleanEmail = sanitizeSingleLine(email).toLowerCase();
  if (!isValidEmail(cleanEmail)) return null;
  if (typeof password !== "string" || password.length < 6 || password.length > 256) return null;
  return { email: cleanEmail, password };
}

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (admin instanceof Response) return admin;
    return jsonOk({ session: { email: admin.user.email ?? "" } });
  } catch (error) {
    return handleRouteError(error, "admin-session");
  }
}

export async function POST(request: Request) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;

  try {
    const limited = await enforceRateLimit(request, RATE_LIMITS.adminLogin);
    if (limited) return limited;

    const credentials = parseCredentials(await readJsonBody(request, MAX_BODY_BYTES));
    if (!credentials) return jsonError(401, "invalid_credentials", INVALID_CREDENTIALS);

    const supabase = await createSessionClient();
    const { data, error } = await supabase.auth.signInWithPassword(credentials);
    if (error || !data.user) return jsonError(401, "invalid_credentials", INVALID_CREDENTIALS);

    const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
    if (adminError) throw adminError;

    if (isAdmin !== true) {
      await supabase.auth.signOut({ scope: "local" });
      return jsonError(401, "invalid_credentials", INVALID_CREDENTIALS);
    }

    return jsonOk({ session: { email: data.user.email ?? credentials.email } });
  } catch (error) {
    if (error instanceof PayloadError) return payloadErrorResponse(error);
    return handleRouteError(error, "admin-login");
  }
}

export async function DELETE(request: Request) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;

  try {
    const supabase = await createSessionClient();
    await supabase.auth.signOut({ scope: "local" });
    return jsonOk({});
  } catch (error) {
    return handleRouteError(error, "admin-logout");
  }
}
