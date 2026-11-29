import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AboutStat,
  BannerSlide,
  BlogPost,
  Brand,
  Category,
  Product,
  SiteSettings,
  SiteSettingsMap,
  SiteBrand,
  SpecialOffer,
} from "@/types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const isConfigured =
  !!supabaseUrl &&
  !!supabaseAnonKey &&
  /^https?:\/\//.test(supabaseUrl);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!isConfigured) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      // This client performs anonymous reads only — the storefront never signs
      // a user in (no password flow, no session). Disabling the session side
      // machinery stops GoTrue from creating per-instance storage listeners /
      // token refreshers, which is what produces the "Multiple GoTrueClient
      // instances created in the same browser context" warning in dev (where
      // fast-refresh re-evaluates modules) and avoids pointless localStorage
      // writes on the storefront.
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

export function getPublicUrl(
  bucket: "products" | "banners" | "blog" | "brand" | "offers",
  path: string
): string {
  if (!isConfigured) {
    return path;
  }
  const { data } = getSupabase().storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

// ──────────────────────────────────────────────
// Categories
// ──────────────────────────────────────────────

const CATEGORY_COLUMNS =
  "id, name, slug, icon, parent_id, display_order, created_at";

type QueryRange = { from: number; to: number };

export async function fetchCategories(range?: QueryRange): Promise<Category[]> {
  const query = getSupabase()
    .from("categories")
    .select(CATEGORY_COLUMNS)
    .order("display_order", { ascending: true });
  if (range) query.order("id").range(range.from, range.to);
  const { data, error } = await query;
  if (error) throw error;
  return data as Category[];
}

// ──────────────────────────────────────────────
// Products
// ──────────────────────────────────────────────

// Storefront list/card pages only ever render these fields — never pull the
// heavy `description`/`specs`/`technical_specs` JSON payloads over the wire.
// `as const` keeps it a literal so Supabase's type-level query parser accepts it.
export const PRODUCT_CARD_COLUMNS =
  "id, title, slug, sku, category_id, images, price, old_price, stock_quantity, is_in_stock, type, created_at" as const;

/**
 * Default page size for catalog fetches. Catalog pages pre-render a bounded,
 * newest-first window (ISR) instead of dragging the whole `products` table to
 * the client — the filtering/sorting stays client-side, the payload is capped.
 */
export const CATALOG_PAGE_LIMIT = 200;

/** Search index cap — enough to cover the active catalog without an unbounded
    SELECT of every product + image array on every page load. */
export const SEARCH_CATALOG_LIMIT = 400;

/** Grid page size for the server-driven catalog pagination (`?page=N`). */
export const CATALOG_PAGE_SIZE = 24;

/** Sort values accepted by the catalog page URL (`?sort=...`). */
export type CatalogSort = "new" | "price_asc" | "price_desc";

export const CATALOG_SORTS: readonly CatalogSort[] = [
  "new",
  "price_asc",
  "price_desc",
];

/** Result of a paginated catalog fetch: the page slice + total for the
    pagination UI. `products` is a `Product[]` (card columns only). */
export interface CatalogPageResult {
  products: Product[];
  totalCount: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await getSupabase().from("products").select("*");
  if (error) throw error;
  return data as Product[];
}

export async function fetchProductCards(
  limit: number = CATALOG_PAGE_LIMIT
): Promise<Product[]> {
  let query = getSupabase()
    .from("products")
    .select(PRODUCT_CARD_COLUMNS)
    .order("created_at", { ascending: false });
  if (limit > 0) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw error;
  return data as Product[];
}

/**
 * Server-driven catalog page (`/products` and `/categories/[slug]`): asks
 * Postgres for one `.range()` slice plus the exact total, so every product is
 * reachable — nothing is silently dropped when the catalog outgrows a single
 * bounded fetch. Filtering (`categoryIds`) and sorting run server-side so a
 * page transition never loses the active filters.
 *
 * The total is resolved with a HEAD count first so the requested page can be
 * clamped before issuing the range query — PostgREST answers 416 "Range Not
 * Satisfiable" when the range starts beyond the last row (e.g. `?page=5` on a
 * 2-page catalog), which would otherwise surface as a thrown error.
 */
export async function fetchCatalogPage(options?: {
  page?: number;
  pageSize?: number;
  sort?: CatalogSort;
  /** Category ids to include. `null`/undefined = no filter; `[]` = no match. */
  categoryIds?: string[] | null;
}): Promise<CatalogPageResult> {
  const pageSize = options?.pageSize ?? CATALOG_PAGE_SIZE;
  const page = options?.page ?? 1;
  const sort = options?.sort ?? "new";
  const categoryIds = options?.categoryIds;

  if (categoryIds && categoryIds.length === 0) {
    return { products: [], totalCount: 0, page: 1, pageSize, pageCount: 1 };
  }

  const build = <C extends string>(cols: C, head = false) => {
    let q = getSupabase()
      .from("products")
      .select(cols, head ? { count: "exact", head } : undefined);
    if (categoryIds) q = q.in("category_id", categoryIds);
    return q;
  };

  const { count, error: countError } = await build("id", true);
  if (countError) throw countError;
  const totalCount = count ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);

  let query = build(PRODUCT_CARD_COLUMNS);
  switch (sort) {
    case "price_asc":
      query = query.order("price", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price", { ascending: false });
      break;
    case "new":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }
  const start = (safePage - 1) * pageSize;
  query = query.range(start, start + pageSize - 1);

  const { data, error } = await query;
  if (error) throw error;

  return {
    products: data as Product[],
    totalCount,
    page: safePage,
    pageSize,
    pageCount,
  };
}

/**
 * Related products for the product detail "Produits similaires" tab. When the
 * product belongs to a category, only same-category products are considered;
 * otherwise it falls back to the newest products. Always bounded (`limit`).
 */
export async function fetchRelatedProducts(
  productId: string,
  categoryId: string | null,
  limit = 8
): Promise<Product[]> {
  let query = getSupabase()
    .from("products")
    .select(PRODUCT_CARD_COLUMNS)
    .neq("id", productId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (categoryId) query = query.eq("category_id", categoryId);
  const { data, error } = await query;
  if (error) throw error;
  return data as Product[];
}

export async function fetchProductBySlug(
  slug: string
): Promise<Product | null> {
  const { data, error } = await getSupabase()
    .from("products")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data as Product | null;
}

export async function fetchProductById(
  id: string
): Promise<Product | null> {
  const { data, error } = await getSupabase()
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as Product | null;
}

export async function fetchNewProducts(limit = 20): Promise<Product[]> {
  const { data, error } = await getSupabase()
    .from("products")
    .select(PRODUCT_CARD_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as Product[];
}

export async function fetchTopProducts(limit = 20): Promise<Product[]> {
  const { data, error } = await getSupabase()
    .from("products")
    .select(PRODUCT_CARD_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as Product[];
}

export async function fetchPromoProducts(limit = 20): Promise<Product[]> {
  const { data, error } = await getSupabase()
    .from("products")
    .select(PRODUCT_CARD_COLUMNS)
    .not("old_price", "is", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as Product[];
}

export async function fetchPacks(): Promise<Product[]> {
  const { data, error } = await getSupabase()
    .from("products")
    .select("*")
    .eq("type", "pack");
  if (error) throw error;
  return data as Product[];
}

// ──────────────────────────────────────────────
// Special Offers / Packs
// ──────────────────────────────────────────────

/** Fields rendered on the offer detail page item grid — includes the specs
    and features that the individual product cards of a pack display. */
export const OFFER_ITEM_COLUMNS =
  "id, title, slug, sku, reference, category_id, images, price, old_price, stock_quantity, is_in_stock, technical_specs, features_list, created_at" as const;

export async function fetchActiveOffers(range?: QueryRange): Promise<SpecialOffer[]> {
  const query = getSupabase()
    .from("special_offers")
    .select("*")
    .eq("is_active", true)
    .order("end_time", { ascending: true });
  if (range) query.order("id").range(range.from, range.to);
  const { data, error } = await query;
  if (error) throw error;
  return data as SpecialOffer[];
}

export async function fetchOfferBySlug(
  slug: string
): Promise<SpecialOffer | null> {
  const { data, error } = await getSupabase()
    .from("special_offers")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data as SpecialOffer | null;
}

/** Resolve the products referenced by an offer's `items`. */
export async function fetchOfferProductsByIds(
  ids: string[]
): Promise<Product[]> {
  if (ids.length === 0) return [];
  const { data, error } = await getSupabase()
    .from("products")
    .select(OFFER_ITEM_COLUMNS)
    .in("id", ids);
  if (error) throw error;
  return data as Product[];
}

// ──────────────────────────────────────────────
// Banners
// ──────────────────────────────────────────────

export async function fetchActiveBanners(): Promise<BannerSlide[]> {
  const { data, error } = await getSupabase()
    .from("banners")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  if (error) throw error;
  return data as BannerSlide[];
}

// ──────────────────────────────────────────────
// Brands
// ──────────────────────────────────────────────

export async function fetchActiveBrands(): Promise<Brand[]> {
  const { data, error } = await getSupabase()
    .from("brands")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  if (error) throw error;
  return data as Brand[];
}

export async function fetchAllBrands(): Promise<Brand[]> {
  const { data, error } = await getSupabase()
    .from("brands")
    .select("*")
    .order("display_order", { ascending: true });
  if (error) throw error;
  return data as Brand[];
}

// ──────────────────────────────────────────────
// Admin product list (public catalog rows only)
// ──────────────────────────────────────────────
// Order creation/read/update no longer happens through this anon-key client:
// it moved to the server-side `place_order` RPC (storefront) and the service
// role (admin) — see lib/supabase-admin.ts and supabase/014_security_fixes.sql.

export const ADMIN_PRODUCT_COLUMNS =
  "id, title, slug, sku, reference, type, category_id, images, price, old_price, stock_quantity, is_in_stock, created_at" as const;

export async function fetchAdminProductList(): Promise<Product[]> {
  const { data, error } = await getSupabase()
    .from("products")
    .select(ADMIN_PRODUCT_COLUMNS);
  if (error) throw error;
  return data as Product[];
}

// ──────────────────────────────────────────────
// Blog
// ──────────────────────────────────────────────

/** Fields the blog index/sidebar cards render — excludes the heavy `content`
    HTML so list views never pull entire article bodies over the wire. */
export const BLOG_CARD_COLUMNS =
  "id, title, slug, excerpt, featured_image, images, category, tags, reading_time, author, published_at, created_at" as const;

export async function fetchBlogPosts(range?: QueryRange): Promise<BlogPost[]> {
  const query = getSupabase()
    .from("posts")
    .select(BLOG_CARD_COLUMNS)
    .eq("is_published", true)
    .order("published_at", { ascending: false });
  if (range) query.order("id").range(range.from, range.to);
  const { data, error } = await query;
  if (error) throw error;
  return data as BlogPost[];
}

export async function fetchSitemapProducts(range: QueryRange) {
  const { data, error } = await getSupabase()
    .from("products")
    .select("slug")
    .order("id")
    .range(range.from, range.to);
  if (error) throw error;
  return data;
}

/** Recent published posts for the sidebar/across lists — card columns only. */
export async function fetchRecentPosts(
  limit = 20
): Promise<BlogPost[]> {
  const { data, error } = await getSupabase()
    .from("posts")
    .select(BLOG_CARD_COLUMNS)
    .eq("is_published", true)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as BlogPost[];
}

export async function fetchBlogPostBySlug(
  slug: string
): Promise<BlogPost | null> {
  const { data, error } = await getSupabase()
    .from("posts")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw error;
  return data as BlogPost | null;
}

// ──────────────────────────────────────────────
// Site Settings
// ──────────────────────────────────────────────

export async function fetchSiteSettings(): Promise<SiteSettings[]> {
  const { data, error } = await getSupabase().from("site_settings").select("*");
  if (error) throw error;
  return data as SiteSettings[];
}

function makeBrandBadge(label: string, bg: string, fg = "#ffffff") {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="96" viewBox="0 0 240 96" fill="none">
    <rect width="240" height="96" rx="18" fill="${bg}"/>
    <text x="120" y="57" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="700" fill="${fg}">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsMap = {
  store_name: "IKEWTECH",
  whatsapp: "212600000000",
  phone: "+212 6 00 00 00 00",
  email: "contact@ikewtech.ma",
  address: "Kénitra, Maroc",
  announcement_text:
    "Livraison rapide partout au Maroc — Paiement à la livraison",
  announcement_phone: "+212 6 00 00 00 00",
  announcement_is_active: true,
  free_shipping_enabled: true,
  free_shipping_threshold: 500,
  site_logo_url: "",
  favicon_url: "",
  watermark_url: "",
  hero_image_url: "",
  brand_tagline: "Electronics & Robotics",
  facebook_url: "",
  instagram_url: "",
  linkedin_url: "",
  twitter_url: "",
  youtube_url: "",
  site_description: "",
  site_keywords: "",
  about_title: "À propos d'IKEWTECH",
  about_subtitle:
    "Votre partenaire en composants électroniques, robotique et impression 3D au Maroc.",
  about_content:
    "IKEWTECH est un magasin spécialisé en composants électroniques, cartes de développement, capteurs, moteurs et impression 3D. Situé à Kénitra au Maroc, nous offrons une large gamme de produits pour les makers, étudiants et professionnels. Notre mission est de rendre l'électronique et la robotique accessibles à tous.",
  about_image: "",
  about_images: [],
  about_stats: [
    { value: "10k+", label: "Commandes livrées" },
    { value: "500+", label: "Makers actifs" },
    { value: "30+", label: "Catégories de produits" },
    { value: "24-48h", label: "Livraison partout au Maroc" },
  ],
  about_vision: "",
  about_blog_title: "À propos du blog",
  about_blog_text:
    "IKEWTECH vous partage guides techniques, tutoriels Arduino / ESP32, robotique et impression 3D — des ressources pour apprendre l'électronique et monter vos projets.",
  brands: [
    {
      name: "Arduino",
      logo: makeBrandBadge("Arduino", "#00979d"),
      link: "https://www.arduino.cc/",
    },
    {
      name: "ESP32",
      logo: makeBrandBadge("ESP32", "#0f172a"),
      link: "https://www.espressif.com/",
    },
    {
      name: "Raspberry Pi",
      logo: makeBrandBadge("Raspberry Pi", "#c51a4a"),
      link: "https://www.raspberrypi.com/",
    },
    {
      name: "STMicro",
      logo: makeBrandBadge("STMicro", "#1d4ed8"),
      link: "https://www.st.com/",
    },
  ],
};

export async function fetchSiteSettingsMap(): Promise<SiteSettingsMap> {
  let rows: SiteSettings[] = [];
  try {
    rows = await fetchSiteSettings();
  } catch {
    // fall through to defaults when unconfigured/unreachable
  }
  const map = { ...DEFAULT_SITE_SETTINGS };
  const parseArray = (raw: unknown): unknown[] => {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  };
  const parseBrands = (raw: unknown): SiteBrand[] =>
    parseArray(raw).reduce<SiteBrand[]>((acc, entry) => {
      if (!entry || typeof entry !== "object") return acc;
      const item = entry as Record<string, unknown>;
      const name = String(item.name ?? "").trim();
      const logo = String(item.logo ?? item.logo_url ?? "").trim();
      const link = String(item.link ?? item.link_url ?? "").trim();
      if (!name) return acc;
      acc.push({
        name,
        logo,
        ...(link ? { link } : {}),
      });
      return acc;
    }, []);
  for (const row of rows) {
    // Backward compatibility: old `announcement` key now maps to
    // `announcement_text`.
    const key =
      row.key === "announcement" ? "announcement_text" : row.key;
    const k = key as keyof SiteSettingsMap;
    if (k in map) {
      const v = row.value as unknown;
      if (k === "announcement_is_active" || k === "free_shipping_enabled") {
        map[k] = v === true || v === "true" || v === 1;
      } else if (k === "free_shipping_threshold") {
        const num =
          typeof v === "number" ? v : Number(parseFloat(String(v ?? "")) || 0);
        map[k] = Number.isFinite(num) ? num : 0;
      } else if (k === "about_images") {
        map[k] = parseArray(v) as string[];
      } else if (k === "about_stats") {
        map[k] = parseArray(v) as AboutStat[];
      } else if (k === "brands") {
        const parsed = parseBrands(v);
        if (parsed.length > 0) {
          map[k] = parsed;
        }
      } else {
        map[k] =
          typeof v === "string" ? v : String(v ?? "");
      }
    }
  }
  return map;
}

export async function fetchAllOffers(): Promise<SpecialOffer[]> {
  const { data, error } = await getSupabase()
    .from("special_offers")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as SpecialOffer[];
}

