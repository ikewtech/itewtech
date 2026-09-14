"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createAdminServerClient } from "@/lib/supabase-server";
import { getServiceClient, requireAdminUser } from "@/lib/supabase-admin";

export async function adminSaveSettingsAction(
  entries: { key: string; value: unknown }[]
) {
  await requireAdminUser();
  if (entries.length === 0) return;
  const { error } = await getServiceClient()
    .from("site_settings")
    .upsert(entries.map((e) => ({ key: e.key, value: e.value })));
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
}

export interface ChangePasswordActionState {
  error: string | null;
  success: boolean;
}

/**
 * Changes the current admin's password. The current password is verified FIRST
 * with signInWithPassword (Supabase's updateUser() alone does not require the
 * current password and would let anyone with a stolen session change it). Only
 * after that succeeds is updateUser() called against the real user session.
 */
export async function adminChangePasswordAction(
  currentPassword: string,
  newPassword: string
): Promise<ChangePasswordActionState> {
  let user: User | null = null;
  try {
    user = await requireAdminUser();
  } catch {
    // Dead/unauthorized session mid-action: bounce to login cleanly instead of
    // surfacing an error. redirect() throws internally, so execution never
    // continues below.
    redirect("/admin/login");
  }

  if (!user?.email) {
    return {
      error: "Session invalide. Reconnectez-vous.",
      success: false,
    };
  }

  if (newPassword.length < 8) {
    return {
      error: "Le nouveau mot de passe doit contenir au moins 8 caractères.",
      success: false,
    };
  }

  // Cookie-based client (NOT the service-role one): every call below operates
  // on the real admin session so updateUser() changes the actual user's
  // password.
  const supabase = createAdminServerClient();

  // Step 1 — prove knowledge of the current password before allowing a change.
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });
  if (signInError) {
    return { error: "Mot de passe incorrect", success: false };
  }

  // Step 2 — update the password with the freshly refreshed session.
  const { error: updateError } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (updateError) {
    return { error: updateError.message, success: false };
  }

  revalidatePath("/admin", "layout");
  return { error: null, success: true };
}