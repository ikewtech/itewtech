import { cookies } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createAdminServerClient, isSupabaseConfigured } from "@/lib/supabase-server";

/**
 * Supabase stores the session in a `sb-<project-ref>-auth-token` cookie.
 * Matches any project ref (mirrors middleware.ts).
 */
const AUTH_COOKIE_RE = /^sb-.+-auth-token(?:\.\d+)?$/;

/**
 * Clears any Supabase session cookies from the response. Writes are only
 * permitted inside a Server Action or Route Handler; in a passive Server
 * Component render the dead cookie is instead cleared by the middleware when
 * the admin is redirected to /admin/login.
 */
async function clearAuthCookies() {
  try {
    const store = await cookies();
    for (const { name } of store.getAll()) {
      if (AUTH_COOKIE_RE.test(name)) {
        store.set(name, "", { path: "/", maxAge: 0 });
      }
    }
  } catch {
    // `cookies()` can only be modified in a Server Action or Route Handler.
    // Ignore writes outside that scope.
  }
}

/**
 * Whether the server-only service-role client is configured. Must be set in a
 * server environment (.env.local / deployment). Never expose this key with a
 * NEXT_PUBLIC_ prefix — it can bypass every RLS policy.
 */
let cachedClient: SupabaseClient | null = null;

/**
 * Service-role Supabase client for admin operations. Used exclusively inside
 * server actions / route handlers: it bypasses RLS, so callers must also
 * verify the request comes from a signed-in admin (see requireAdminUser).
 */
export function getServiceClient(): SupabaseClient {
  if (cachedClient) return cachedClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase service-role client is not configured. Add SUPABASE_SERVICE_ROLE_KEY to your server environment."
    );
  }
  cachedClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  return cachedClient;
}

/**
 * Demo mode: Supabase env vars absent AND not a production build. Only in this
 * case are admin pages accessible without authentication (local development).
 * In production the middleware and actions fail closed instead.
 */
export function isDemoMode(): boolean {
  return !isSupabaseConfigured && process.env.NODE_ENV !== "production";
}

/**
 * Admin allowlist. Any authenticated Supabase user possesses the anon key, so
 * possession of a session alone is NOT sufficient to grant admin power — the
 * user's email must appear in the ADMIN_EMAILS env var (comma-separated).
 *
 * When ADMIN_EMAILS is unset, admin access is denied entirely (fail closed):
 * set this variable on the deployment platform to restore access.
 */
export function isAllowedAdminEmail(
  email: string | null | undefined
): boolean {
  if (!email) return false;
  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length === 0) return false;
  return allowed.includes(email.trim().toLowerCase());
}

/**
 * Returns the signed-in admin user from the cookie session. All admin server
 * actions must call `requireAdminUser()` before mutating anything so that the
 * service-role client can never be invoked by an anonymous request.
 */
export async function getAdminUser() {
  if (!isSupabaseConfigured) return null;
  const supabase = createAdminServerClient();
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error) {
      // A stale/invalid session cookie (expired session, a previous Supabase
      // project reset, or corrupted cookie state) makes the session refresh
      // fail with an AuthApiError — e.g. code "refresh_token_not_found".
      // Treat it the same as "not logged in": drop the dead cookie and return
      // null instead of letting the error bubble up as a 500.
      await clearAuthCookies();
      return null;
    }
    return user ?? null;
  } catch {
    // Same story for auth/network errors surfaced as thrown exceptions rather
    // than in the result object.
    await clearAuthCookies();
    return null;
  }
}

/**
 * Verifies that the requester is an authenticated, allow-listed admin before
 * any service-role write. Never use the service-role client without first
 * calling this.
 */
export async function requireAdminUser() {
  if (isDemoMode()) return null;

  if (!isSupabaseConfigured) {
    throw new Error(
      "Unauthorized: Supabase is not configured in this environment."
    );
  }

  const user = await getAdminUser();
  if (!user) {
    throw new Error("Unauthorized: a signed-in admin session is required.");
  }
  if (!isAllowedAdminEmail(user.email)) {
    throw new Error(
      "Unauthorized: this account is not allowed to administrate the store."
    );
  }
  return user;
}
