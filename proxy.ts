import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const isSupabaseConfigured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  /^https?:\/\//.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");

/**
 * Supabase stores the session in a `sb-<project-ref>-auth-token` cookie.
 * Matches any project ref.
 */
const AUTH_COOKIE_RE = /^sb-.+-auth-token(?:\.\d+)?$/;

/**
 * Case-insensitive check against the ADMIN_EMAILS allowlist (comma-separated).
 * Mirrors lib/supabase-admin.ts so middleware and server actions enforce the
 * same rule. Empty/unset list => no one is allowed (fail closed).
 */
const isAllowedAdminEmail = (email: string | null | undefined): boolean => {
  if (!email) return false;
  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length === 0) return false;
  return allowed.includes(email.trim().toLowerCase());
};

/**
 * `@supabase/ssr` may write refreshed auth cookies onto `supabaseResponse`
 * while `getUser()` runs (access-token refresh). Those must survive on ANY
 * response we return — including redirects. Copy them onto the target
 * response so a bounced request keeps its (refreshed) session.
 */
function copyCookies(target: NextResponse, source: NextResponse) {
  for (const c of source.cookies.getAll()) {
    target.cookies.set(c.name, c.value, {
      path: c.path,
      domain: c.domain,
      maxAge: c.maxAge,
      expires: c.expires,
      httpOnly: c.httpOnly,
      secure: c.secure,
      sameSite: c.sameSite,
      partitioned: c.partitioned,
    });
  }
  return target;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminRoute = pathname.startsWith("/admin");
  const isLoginRoute = pathname === "/admin/login";

  if (!isAdminRoute) {
    return NextResponse.next();
  }

  // Local/demo mode: when Supabase is not configured, allow access so the
  // admin dashboard remains usable in development. Fail CLOSED in production
  // builds — a missing configuration must never open the admin.
  if (!isSupabaseConfigured) {
    if (process.env.NODE_ENV === "production" && !isLoginRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/admin/login";
      loginUrl.search = "";
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // Canonical @supabase/ssr pattern: rebuild the response inside `setAll` so
  // every cookie written during session refresh lands on the final response
  // this middleware returns (both the "next()" pass-through AND redirects).
  let supabaseResponse = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set({ name, value })
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Fast path: no session cookie at all => definitely not authenticated.
  // Redirect to login straight away (carrying any refreshed cookies).
  const hasAuthCookie = request.cookies.getAll().some((c) =>
    AUTH_COOKIE_RE.test(c.name)
  );
  if (!hasAuthCookie) {
    if (isLoginRoute) {
      return supabaseResponse;
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("redirect", pathname);
    return copyCookies(NextResponse.redirect(loginUrl), supabaseResponse);
  }

  // A session cookie exists: refresh/validate it and let @supabase/ssr write
  // the refreshed tokens back to the request AND response.
  const {
    data: { user },
    error: getUserError,
  } = await supabase.auth.getUser();
  const allowed = isAllowedAdminEmail(user?.email);

  // The request presented a session cookie but `getUser()` could not resolve
  // a user from it — the refresh token was rejected or the token is invalid
  // (stale cookie, expired session, Supabase project reset, corrupted cookie,
  // invalid JWT). A transient network failure is the only exception: the
  // session may still be valid, so we don't destroy it here (the protected
  // layout re-validates server-side and bounces to login if truly dead).
  const isRetryable =
    typeof getUserError === "object" &&
    getUserError !== null &&
    "name" in getUserError &&
    (getUserError as { name?: string }).name === "AuthRetryableFetchError";
  const hasDeadSession = !user && hasAuthCookie && !isRetryable;

  // Drop the dead cookies on this response so the browser stops resending
  // them on every request.
  if (hasDeadSession) {
    for (const { name } of request.cookies.getAll()) {
      if (AUTH_COOKIE_RE.test(name)) {
        request.cookies.set({ name, value: "" });
        supabaseResponse.cookies.set(name, "", { path: "/", maxAge: 0 });
      }
    }
  }

  // Authenticated + allow-listed users landing on the login page skip it and
  // go straight to the dashboard (carrying any refreshed cookies).
  if (isLoginRoute) {
    if (user && allowed) {
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = "/admin/dashboard";
      dashboardUrl.search = "";
      return copyCookies(NextResponse.redirect(dashboardUrl), supabaseResponse);
    }
    // Non-allow-listed (or a cookie whose user cannot be resolved on this
    // path) still sees the login form — no bounce back to the dashboard.
    return supabaseResponse;
  }

  // Protected admin route.
  if (user && !allowed) {
    // Authenticated but not on the allowlist: explicit authz failure. Flag it
    // so the login page can explain why the signed-in account is rejected
    // (otherwise it looks like the login silently failed).
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("redirect", pathname);
    loginUrl.searchParams.set("denied", "1");
    return copyCookies(NextResponse.redirect(loginUrl), supabaseResponse);
  }

  // A session cookie exists but could not be resolved to a user (dead session
  // above): redirect straight to login, carrying the cookie cleanup so the
  // very next request is clean.
  if (hasDeadSession) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("redirect", pathname);
    return copyCookies(NextResponse.redirect(loginUrl), supabaseResponse);
  }

  // Valid session but not on this request's fast path. If `getUser()` failed
  // transiently (isRetryable), the protected layout re-validates server-side
  // (requireAdminUser); a genuinely dead session is redirected to /admin/login
  // there — never an infinite redirect loop.
  return supabaseResponse;
}

export const config = {
  matcher: ["/admin/:path*"],
};
