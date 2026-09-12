"use server";

import { revalidatePath } from "next/cache";
import { getServiceClient, requireAdminUser } from "@/lib/supabase-admin";
import type { OfferItem } from "@/types";

export interface AdminOfferPayload {
  title: string;
  slug: string;
  description: string | null;
  items: OfferItem[];
  bundle_price: number;
  original_price: number;
  total_stock: number;
  sold_count: number;
  end_time: string;
  is_active: boolean;
  banner_url: string | null;
}

async function upsertOffer(id: string | null, input: AdminOfferPayload) {
  await requireAdminUser();

  const slug = input.slug?.trim();
  if (!slug) {
    throw new Error("Un slug est requis pour l'offre.");
  }

  // Legacy compatibility fields so the old single-product read paths (homepage
  // deal, direct product join) keep working: product_id points at the first
  // bundle item and discount_price mirrors the bundle price.
  const firstProduct = input.items[0]?.product_id ?? null;
  const row = {
    title: input.title?.trim() || null,
    slug,
    description: input.description?.trim() || null,
    items: input.items,
    product_id: firstProduct,
    bundle_price: input.bundle_price,
    original_price: input.original_price,
    discount_price: input.bundle_price,
    total_stock: input.total_stock,
    sold_count: input.sold_count,
    end_time: input.end_time,
    is_active: input.is_active,
    banner_url: input.banner_url || null,
    image_url: input.banner_url || null,
  };

  const { error } = id
    ? await getServiceClient().from("special_offers").update(row).eq("id", id)
    : await getServiceClient().from("special_offers").insert(row);
  if (error) throw error;

  revalidatePath("/", "layout");
  revalidatePath("/admin/deals");
  revalidatePath("/offers");
  revalidatePath("/offers/[slug]");
}

export async function adminCreateOfferAction(input: AdminOfferPayload) {
  await upsertOffer(null, input);
}

export async function adminUpdateOfferAction(
  id: string,
  input: AdminOfferPayload
) {
  await upsertOffer(id, input);
}

export async function adminDeleteOfferAction(id: string) {
  await requireAdminUser();
  const { error } = await getServiceClient()
    .from("special_offers")
    .delete()
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/deals");
  revalidatePath("/offers");
}