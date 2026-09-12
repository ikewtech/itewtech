"use server";

import { revalidatePath } from "next/cache";
import { getServiceClient, requireAdminUser } from "@/lib/supabase-admin";
import type { BannerSlide } from "@/types";

/**
 * Invalidates the storefront caches that render the hero carousel so banner
 * changes made in /admin/banners are reflected immediately instead of waiting
 * for the 30s ISR revalidation window.
 */
export async function revalidateStorefrontBanners() {
  await requireAdminUser();
  revalidatePath("/", "page");
}

/**
 * All banners (including inactive ones) for the admin screen. Reads go
 * through the service role because the public RLS policy only exposes active
 * banners to the storefront.
 */
export async function fetchAdminBannersAction(): Promise<BannerSlide[]> {
  await requireAdminUser();
  const { data, error } = await getServiceClient()
    .from("banners")
    .select("*")
    .order("display_order", { ascending: true });
  if (error) throw error;
  return data as BannerSlide[];
}

export async function adminCreateBannerAction(input: {
  title: string;
  subtitle?: string | null;
  tag?: string | null;
  product_image?: string | null;
  cta_link?: string | null;
  display_order?: number;
  is_active?: boolean;
}) {
  await requireAdminUser();
  const { error } = await getServiceClient().from("banners").insert({
    title: input.title,
    subtitle: input.subtitle || null,
    tag: input.tag || null,
    product_image: input.product_image || null,
    cta_link: input.cta_link || null,
    display_order: input.display_order ?? 0,
    is_active: input.is_active ?? true,
  });
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/banners");
}

export async function adminUpdateBannerAction(
  id: string,
  input: Partial<{
    title: string;
    subtitle: string | null;
    tag: string | null;
    product_image: string | null;
    cta_link: string | null;
    display_order: number;
    is_active: boolean;
  }>
) {
  await requireAdminUser();
  const { error } = await getServiceClient()
    .from("banners")
    .update(input)
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/banners");
}

export async function adminDeleteBannerAction(id: string) {
  await requireAdminUser();
  const { error } = await getServiceClient()
    .from("banners")
    .delete()
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/banners");
}