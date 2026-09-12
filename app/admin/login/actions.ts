"use server";

import { revalidatePath } from "next/cache";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export interface LoginActionState {
  error: string | null;
  success?: boolean;
}

export async function adminLoginAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  // Demo mode: when Supabase is not configured and we are NOT in production,
  // skip auth entirely (matching the middleware). In production a missing
  // configuration must fail closed.
  if (!isSupabaseConfigured) {
    if (process.env.NODE_ENV === "production") {
      return {
        error: "Configuration Supabase manquante. Contactez l'administrateur.",
      };
    }
    revalidatePath("/admin", "layout");
    return { success: true, error: null };
  }

  // Standardized @supabase/ssr client: signInWithPassword persists the session
  // cookies through the next/headers cookie store, which is the exact same
  // store the middleware reads on the very next request.
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  // Session cookies are now committed on this response. Do NOT call
  // redirect() here — the browser would treat it as a fetch-level 307 and may
  // drop the Set-Cookie before navigating. Return success instead and let the
  // client perform a full hard navigation with the cookie already stored.
  revalidatePath("/admin", "layout");
  return { success: true, error: null };
}