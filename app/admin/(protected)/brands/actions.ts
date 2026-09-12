"use server";

import { revalidatePath } from "next/cache";
import { getServiceClient, requireAdminUser } from "@/lib/supabase-admin";

export async function adminCreateBrandAction(input: {
  name: string;
  logo_url?: string | null;
  link_url?: string | null;
  display_order?: number;
  is_active?: boolean;
}) {
  await requireAdminUser();
  const { error } = await getServiceClient().from("brands").insert({
    name: input.name,
    logo_url: input.logo_url || null,
    link_url: input.link_url || null,
    display_order: input.display_order ?? 0,
    is_active: input.is_active ?? true,
  });
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/brands");
}

export async function adminUpdateBrandAction(
  id: string,
  input: Partial<{
    name: string;
    logo_url: string | null;
    link_url: string | null;
    display_order: number;
    is_active: boolean;
  }>
) {
  await requireAdminUser();
  const { error } = await getServiceClient()
    .from("brands")
    .update(input)
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/brands");
}

export async function adminDeleteBrandAction(id: string) {
  await requireAdminUser();
  const { error } = await getServiceClient()
    .from("brands")
    .delete()
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/brands");
}