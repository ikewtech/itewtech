"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createAdminServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase-server";
import { getServiceClient, requireAdminUser } from "@/lib/supabase-admin";

export async function adminLogoutAction() {
  if (isSupabaseConfigured) {
    const supabase = createAdminServerClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/admin/login");
}

export type UploadBucket = "products" | "banners" | "blog" | "brand" | "offers";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

/**
 * Admin image upload. The file bytes arrive via FormData (Next.js serializes
 * it), an admin session is required, and the write goes through the service
 * role so it bypasses the storage RLS (which now rejects anonymous writes).
 */
export async function adminUploadImageAction(
  bucket: UploadBucket,
  formData: FormData
): Promise<{ url: string }> {
  await requireAdminUser();

  const file = formData.get("file");
  if (!(file instanceof File)) {
    throw new Error("Aucun fichier fourni.");
  }
  if (!file.type.startsWith("image/")) {
    throw new Error("Seuls les fichiers image sont acceptés.");
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image invalide (taille maximale : 8 Mo).");
  }

  const safeName = file.name.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9._-]/g, "");
  const filePath = `admin/${Date.now()}-${safeName}`;

  const { error } = await getServiceClient()
    .storage.from(bucket)
    .upload(filePath, file, { upsert: true });
  if (error) throw error;

  const { data } = getServiceClient()
    .storage.from(bucket)
    .getPublicUrl(filePath);
  return { url: data.publicUrl };
}