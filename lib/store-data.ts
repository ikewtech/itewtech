// ============================================================
// Server-side storefront data layer (React Server Components)
//
// All functions are wrapped in React `cache()` so a single request reuses one
// Supabase round-trip per dataset, and the pages that consume them are ISR'd
// (`revalidate`) so repeated visits are served from the Next.js data cache
// instead of re-hitting Supabase every time. The client components receive
// this pre-rendered data as props — no client-side `useEffect` fetch on first
// paint, which removes the 2–3s skeleton flash on page refresh.
// ============================================================

import { cache } from "react";
import {
  CATALOG_PAGE_SIZE,
  fetchActiveBanners,
  fetchActiveBrands,
  fetchBlogPostBySlug,
  fetchCatalogPage,
  fetchCategories,
  fetchNewProducts,
  fetchOfferBySlug,
  fetchOfferProductsByIds,
  fetchProductBySlug,
  fetchPromoProducts,
  fetchRecentPosts,
  fetchRelatedProducts,
  fetchSiteSettingsMap,
  fetchTopProducts,
  getSupabase,
  type CatalogSort,
} from "@/lib/supabase";
import type {
  BlogPost,
  Category,
  OfferItem,
  Product,
  SpecialOffer,
} from "@/types";

export interface HeroSlideData {
  id: string;
  title: string;
  subtitle: string | null;
  tag: string | null;
  product_image: string | null;
  cta_link: string | null;
}

export interface SpecialDealData {
  title: string;
  price: number;
  oldPrice: number;
  sold: number;
  total: number;
  endsAt: string;
  slug: string;
  image: string | null;
  /** Optional dedicated image stored on the offer itself (offers bucket). */
  offerImage: string | null;
}

export type FeaturedProductsData = Record<"new" | "top" | "promo", Product[]>;

export interface CatalogPageData {
  products?: Product[];
  totalCount: number;
  page: number;
  pageSize: number;
  pageCount: number;
  error: boolean;
}

export interface OfferDetailData {
  offer: SpecialOffer;
  items: OfferItem[];
  products: Product[];
}

function fulfilledValue<T>(r: PromiseSettledResult<T>, fallback: T): T {
  return r.status === "fulfilled" ? r.value : fallback;
}

// Default to `undefined` so consumers can distinguish "fetch failed" from a
// legitimately empty result and fall back to client-side fetching.
const EMPTY_PRODUCTS: Product[] = [];

export const getStoreCategories = cache(async () => fetchCategories());

export const getSidebarCategories = cache(async (): Promise<Category[]> => {
  try {
    return await getStoreCategories();
  } catch {
    // A category query failure must not take down the whole store — the
    // caller renders an empty/missing filter bar and carries on.
    return [];
  }
});

/**
 * Expand a parent category id into the id of every descendant (any depth),
 * so filtering `products.category_id IN (...) ` matches the whole subtree —
 * the same behavior the old client-side filter had for the pills.
 */
export function expandCategoryIds(
  categories: Category[],
  rootId: string
): string[] {
  const ids = new Set<string>([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of categories) {
      if (c.parent_id && ids.has(c.parent_id) && !ids.has(c.id)) {
        ids.add(c.id);
        grew = true;
      }
    }
  }
  return Array.from(ids);
}

export const getBannerSlides = cache(async (): Promise<HeroSlideData[]> => {
  const banners = await fetchActiveBanners();
  return banners.map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    tag: b.tag,
    product_image: b.product_image,
    cta_link: b.cta_link,
  }));
});

/**
 * Global site settings (announcement, contact, shipping thresholds, social
 * links, about copy and the brand marquee list). Wrapped in `cache()` so the
 * root layout can seed the client context once per request; `fetchSiteSettingsMap`
 * already falls back to `DEFAULT_SITE_SETTINGS` when Supabase is unreachable.
 */
export const getSiteSettingsMap = cache(async () => {
  return fetchSiteSettingsMap();
});

/** Active brands from the `brands` table (admin-managed), served to the store
    marquee. Cached so the root/store layouts share one round-trip. Never
    throws: the store layout renders an empty marquee rather than crashing the
    whole segment when the query fails. */
export const getActiveBrands = cache(async () => {
  try {
    return await fetchActiveBrands();
  } catch {
    return [] as Awaited<ReturnType<typeof fetchActiveBrands>>;
  }
});

/** Single product by slug with its full payload — deduped with `generateMetadata`. */
export const getProductBySlug = cache(async (slug: string) => {
  return fetchProductBySlug(slug);
});

/** Single published post by slug — deduped with `generateMetadata`. */
export const getBlogPostBySlug = cache(async (slug: string) => {
  return fetchBlogPostBySlug(slug);
});

/**
 * "Produits similaires" (server-side, bounded to 8) — replaces the old
 * client-side `fetchProducts()` of the whole catalog just to filter 8 items.
 */
export const getRelatedProducts = cache(
  async (
    product: Pick<Product, "id" | "category_id">,
    limit = 8
  ): Promise<Product[]> => {
    try {
      return await fetchRelatedProducts(
        product.id,
        product.category_id ?? null,
        limit
      );
    } catch {
      return [];
    }
  }
);

/** Recent published posts for the article sidebar (card columns only). */
export const getRecentPosts = cache(async (limit = 20): Promise<BlogPost[]> => {
  try {
    return await fetchRecentPosts(limit);
  } catch {
    return [];
  }
});

/** New / Top / Promo tabs for the homepage product grid (card columns only). */
export const getFeaturedProducts = cache(
  async (limit = 20): Promise<FeaturedProductsData> => {
    const [newR, topR, promoR] = await Promise.allSettled([
      fetchNewProducts(limit),
      fetchTopProducts(limit),
      fetchPromoProducts(limit),
    ]);
    return {
      new: fulfilledValue(newR, EMPTY_PRODUCTS),
      top: fulfilledValue(topR, EMPTY_PRODUCTS),
      promo: fulfilledValue(promoR, EMPTY_PRODUCTS).filter(
        (p) => p.old_price && p.old_price > p.price
      ),
    };
  }
);

/**
 * First live special offer/pack (active + within its window), ISR-cached.
 * Returns `null` when no offer is running or when Supabase is unreachable.
 */
export const getSpecialDeal = cache(
  async (): Promise<SpecialDealData | null> => {
    let offer: SpecialOffer | null = null;
    try {
      const { data, error } = await getSupabase()
        .from("special_offers")
        .select("*")
        .eq("is_active", true)
        .gte("end_time", new Date().toISOString())
        .order("end_time", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (!error) offer = (data as SpecialOffer | null) ?? null;
    } catch {
      return null;
    }
    if (!offer) return null;

    const items = offer.items?.length
      ? offer.items
      : offer.product_id
        ? [{ product_id: offer.product_id, quantity: 1 }]
        : [];
    let products: Product[] = [];
    if (items.length) {
      try {
        products = await fetchOfferProductsByIds(items.map((i) => i.product_id));
      } catch {
        products = [];
      }
    }
    const first = products[0] ?? null;
    return {
      title: offer.title || first?.title || "Offre spéciale",
      price: Number(offer.bundle_price ?? offer.discount_price),
      oldPrice: Number(
        offer.original_price ??
          (first?.old_price && first.old_price > 0
            ? first.old_price
            : first?.price ?? offer.bundle_price)
      ),
      sold: offer.sold_count,
      total: offer.total_stock,
      endsAt: offer.end_time,
      slug: offer.slug || first?.slug || "",
      image: first?.images?.[0] ?? null,
      offerImage: offer.banner_url ?? offer.image_url ?? null,
    };
  }
);

/**
 * Full offer/pack for the dedicated /offers/[slug] detail page: the offer
 * row plus every included product (with its specs). Deduped with
 * `generateMetadata` via React `cache()`. Returns `null` when the slug does
 * not exist so the page can `notFound()`.
 */
export const getOfferBySlug = cache(
  async (slug: string): Promise<OfferDetailData | null> => {
    let offer: SpecialOffer | null = null;
    try {
      offer = await fetchOfferBySlug(slug);
    } catch {
      return null;
    }
    if (!offer) return null;

    const items: OfferItem[] = offer.items?.length
      ? offer.items
      : offer.product_id
        ? [{ product_id: offer.product_id, quantity: 1 }]
        : [];
    let products: Product[] = [];
    if (items.length) {
      try {
        products = await fetchOfferProductsByIds(items.map((i) => i.product_id));
      } catch {
        products = [];
      }
    }
    return { offer: { ...offer, items }, items, products };
  }
);

/**
 * One page of the catalog for /products and /categories/[slug]: the `.range()`
 * slice for the requested page + the exact total, ISR/deduplicated via
 * `cache()`. Filtering (category ids) and sorting happen in Postgres so the
 * page number, filters and sort all survive a reload / share via the URL.
 * Never throws: a failed query yields `error: true` and `products: undefined`
 * so the client can offer a "Retry" instead of blanking the page.
 */
export const getCatalogPage = cache(
  async (opts: {
    page?: number;
    sort?: CatalogSort;
    categoryIds?: string[] | null;
  } = {}): Promise<CatalogPageData> => {
    let res: Awaited<ReturnType<typeof fetchCatalogPage>> | null;
    try {
      res = await fetchCatalogPage(opts);
    } catch {
      res = null;
    }
    if (!res) {
      return {
        products: undefined,
        totalCount: 0,
        page: 1,
        pageSize: CATALOG_PAGE_SIZE,
        pageCount: 1,
        error: true,
      };
    }
    return {
      products: res.products,
      totalCount: res.totalCount,
      page: res.page,
      pageSize: res.pageSize,
      pageCount: res.pageCount,
      error: false,
    };
  }
);
