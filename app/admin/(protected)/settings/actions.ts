"use server";

import { revalidatePath } from "next/cache";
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