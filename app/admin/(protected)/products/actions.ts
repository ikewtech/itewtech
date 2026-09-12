"use server";

import { revalidatePath } from "next/cache";
import { getServiceClient, requireAdminUser } from "@/lib/supabase-admin";

export async function adminCreateProductAction(input: {
  title: string;
  slug: string;
  sku?: string | null;
  reference?: string | null;
  description?: string;
  price: number;
  old_price?: number | null;
  stock_quantity?: number;
  is_in_stock?: boolean;
  stock_status?: string | null;
  type?: "standard" | "pack";
  category_id?: string | null;
  images?: string[];
  specs?: Record<string, unknown>;
  technical_specs?: Record<string, unknown>;
  features_list?: string[];
  datasheet_url?: string | null;
}) {
  await requireAdminUser();
  const technicalSpecs = input.technical_specs ?? input.specs ?? {};
  const { error } = await getServiceClient().from("products").insert({
    title: input.title,
    slug: input.slug,
    sku: input.sku || null,
    reference: input.reference ?? null,
    description: input.description || "",
    price: input.price,
    old_price: input.old_price || null,
    stock_quantity: input.stock_quantity ?? 0,
    is_in_stock: input.is_in_stock ?? true,
    stock_status: input.stock_status ?? null,
    type: input.type || "standard",
    category_id: input.category_id || null,
    images: input.images || [],
    specs: technicalSpecs,
    technical_specs: technicalSpecs,
    features_list: input.features_list || [],
    datasheet_url: input.datasheet_url || null,
  });
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/products");
}

export async function adminUpdateProductAction(
  id: string,
  input: Partial<{
    title: string;
    slug: string;
    sku: string | null;
    reference: string | null;
    description: string;
    price: number;
    old_price: number | null;
    stock_quantity: number;
    is_in_stock: boolean;
    stock_status: string | null;
    type: "standard" | "pack";
    category_id: string | null;
    images: string[];
    specs: Record<string, unknown>;
    technical_specs: Record<string, unknown>;
    features_list: string[];
    datasheet_url: string | null;
  }>
) {
  await requireAdminUser();
  const payload = { ...input };
  if (input.technical_specs || input.specs) {
    const merged = {
      ...(input.specs || {}),
      ...(input.technical_specs || {}),
    };
    payload.specs = merged;
    payload.technical_specs = merged;
  }
  const { error } = await getServiceClient()
    .from("products")
    .update(payload)
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/products");
}

export async function adminDeleteProductAction(id: string) {
  await requireAdminUser();
  const { error } = await getServiceClient()
    .from("products")
    .delete()
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  revalidatePath("/admin/products");
}