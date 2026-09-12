import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export const isSupabaseConfigured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  /^https?:\/\//.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");

export function createAdminServerClient() {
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
              // Removal entries from the library arrive as value "" with
              // `maxAge: 0` in `options` — passing options through is what
              // actually deletes a rejected/invalid session cookie (e.g. after
              // a refresh_token_not_found) instead of leaving an empty one the
              // browser keeps resending. When called from a passive Server
              // Component this throws and is ignored; the middleware clears the
              // cookie on the /admin/login redirect instead.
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
