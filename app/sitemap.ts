import type { MetadataRoute } from "next";
import { absoluteUrl, detailPath, isCurrentOffer } from "@/lib/seo";
import { fetchSitemapProducts, fetchCategories, fetchActiveOffers, fetchBlogPosts } from "@/lib/supabase";

export const revalidate = 300;

// PostgREST caps each response. The fetchers use a stable order with a unique tie-breaker.
async function readAll<T>(fetchPage: (range: { from: number; to: number }) => Promise<T[]>) {
  const pageSize = 500;
  const rows: T[] = [];
  for (;;) {
    const batch = await fetchPage({ from: rows.length, to: rows.length + pageSize - 1 });
    if (batch.length === 0) return rows;
    rows.push(...batch);
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, offers, posts] = await Promise.all([
    readAll(fetchSitemapProducts),
    readAll(fetchCategories),
    readAll(fetchActiveOffers),
    readAll(fetchBlogPosts),
  ]);
  const pages = ["/", "/products", "/packs", "/blog", "/about", "/contact"];
  const now = Date.now();
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const path of pages) {
    const url = absoluteUrl(path);
    entries.set(url, { url });
  }

  function add(section: Parameters<typeof detailPath>[0], slug: string | null, publishedAt?: string) {
    if (!slug?.trim()) return;
    const url = absoluteUrl(detailPath(section, slug));
    const timestamp = publishedAt ? Date.parse(publishedAt) : NaN;
    entries.set(url, {
      url,
      lastModified: Number.isFinite(timestamp) && timestamp <= now ? new Date(timestamp) : undefined,
    });
  }

  for (const product of products) add("products", product.slug);
  for (const category of categories) add("categories", category.slug);
  for (const offer of offers) {
    if (isCurrentOffer(offer, now)) add("offers", offer.slug);
  }
  for (const post of posts) add("blog", post.slug, post.published_at);
  return [...entries.values()];
}
