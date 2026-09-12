"use server";

import { revalidatePath } from "next/cache";
import { getServiceClient, requireAdminUser } from "@/lib/supabase-admin";
import type { BlogPost } from "@/types";

/**
 * All posts (drafts included). Admin read — the public RLS policy only
 * exposes published posts to the storefront.
 */
export async function fetchAdminPostsAction(): Promise<BlogPost[]> {
  await requireAdminUser();
  const { data, error } = await getServiceClient()
    .from("posts")
    .select("*")
    .order("published_at", { ascending: false });
  if (error) throw error;
  return data as BlogPost[];
}

export async function adminSavePostAction(input: {
  id?: string | null;
  title: string;
  slug: string;
  content: string;
  excerpt?: string | null;
  featured_image?: string | null;
  images?: string[];
  reading_time?: string | null;
  category?: string | null;
  tags?: string[];
  author?: string;
  published_at?: string;
  is_published?: boolean;
}) {
  await requireAdminUser();
  const payload = {
    title: input.title,
    slug: input.slug,
    content: input.content,
    excerpt: input.excerpt ?? null,
    featured_image: input.featured_image ?? null,
    images: input.images ?? [],
    reading_time: input.reading_time ?? null,
    category: input.category ?? null,
    tags: input.tags ?? [],
    author: input.author ?? "IKEWTECH",
    published_at: input.published_at || new Date().toISOString(),
    is_published: input.is_published ?? true,
  };
  const query = input.id
    ? getServiceClient().from("posts").update(payload).eq("id", input.id)
    : getServiceClient().from("posts").insert(payload);
  const { error } = await query;
  if (error) throw error;
  revalidatePath("/blog");
  revalidatePath("/", "layout");
  revalidatePath("/admin/blog");
}

export async function adminDeletePostAction(id: string) {
  await requireAdminUser();
  const { error } = await getServiceClient().from("posts").delete().eq("id", id);
  if (error) throw error;
  revalidatePath("/blog");
  revalidatePath("/", "layout");
  revalidatePath("/admin/blog");
}

export async function adminSaveBlogSettingsAction(input: {
  about_blog_title: string;
  about_blog_text: string;
}) {
  await requireAdminUser();
  const { error } = await getServiceClient().from("site_settings").upsert([
    { key: "about_blog_title", value: input.about_blog_title },
    { key: "about_blog_text", value: input.about_blog_text },
  ]);
  if (error) throw error;
  revalidatePath("/blog");
  revalidatePath("/admin/blog");
}