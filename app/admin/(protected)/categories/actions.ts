"use server";

import { revalidatePath } from "next/cache";
import { getServiceClient, requireAdminUser } from "@/lib/supabase-admin";

export async function adminCreateCategoryAction(input: {
  name: string;
  slug: string;
  icon?: string | null;
  parent_id?: string | null;
  display_order?: number;
}) {
  await requireAdminUser();
  const { error } = await getServiceClient().from("categories").insert({
    name: input.name,
    slug: input.slug,
    icon: input.icon || null,
    parent_id: input.parent_id || null,
    display_order: input.display_order ?? 0,
  });
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/categories");
}

export async function adminUpdateCategoryAction(
  id: string,
  input: Partial<{
    name: string;
    slug: string;
    icon: string | null;
    parent_id: string | null;
    display_order: number;
  }>
) {
  await requireAdminUser();
  const { error } = await getServiceClient()
    .from("categories")
    .update(input)
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/categories");
}

export async function adminDeleteCategoryAction(id: string) {
  await requireAdminUser();
  const { error } = await getServiceClient()
    .from("categories")
    .delete()
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/categories");
}