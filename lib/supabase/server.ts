import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export const isSupabaseConfigured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  /^https?:\/\//.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");

/**
 * Standard @supabase/ssr Server Action / Server Component client. Cookie
 * writes go through the `next/headers` cookie store, so sessions created here
 * (login) or read here (layouts, actions) are always the same cookies the
 * middleware sees — no separate storage or manual syncing.
 */
export function createClient() {
  const cookieStore = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        async getAll() {
          return (await cookieStore).getAll();
        },
        async setAll(cookiesToSet) {
          try {
            const store = await cookieStore;
            for (const { name, value, options } of cookiesToSet) {
              store.set(name, value, options);
            }
          } catch {
            // `cookies()` can only be modified in a Server Action or Route
            // Handler. Ignore writes outside that scope.
          }
        },
      },
    }
  );
}