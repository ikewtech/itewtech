// ============================================================
// IKEWTECH — TypeScript Interfaces
// Mirrors the Supabase schema in /supabase/schema.sql
// ============================================================

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  parent_id: string | null;
  display_order: number;
  created_at: string;
}

export interface ProductSpecs {
  [key: string]: string | number | boolean;
}

export type ProductType = "standard" | "pack";

export interface Product {
  id: string;
  title: string;
  slug: string;
  sku: string | null;
  category_id: string | null;
  featured_image?: string | null;
  image_url?: string | null;
  images: string[];
  price: number;
  old_price: number | null;
  stock_quantity: number;
  is_in_stock: boolean;
  type: ProductType;
  description: string;
  created_at: string;
  specs: ProductSpecs;
  reference?: string | null;
  stock_status?: string | null;
  datasheet_url?: string | null;
  technical_specs?: ProductSpecs;
  features_list?: string[] | null;
}

/** One product inside an offer/pack bundle, with its quantity. */
export interface OfferItem {
  product_id: string;
  quantity: number;
}

export interface SpecialOffer {
  id: string;
  /** Legacy single-product offers keep this; bundle offers leave it NULL. */
  product_id: string | null;
  title: string | null;
  slug: string | null;
  description: string | null;
  /** Bundle contents: [{ product_id, quantity }]. */
  items: OfferItem[];
  /** Bundle price paid by the customer. */
  bundle_price: number;
  /** Sum of the individual items' normal prices (for the savings display). */
  original_price: number;
  /** Legacy alias kept for migration compatibility. */
  discount_price: number;
  total_stock: number;
  sold_count: number;
  start_time: string | null;
  end_time: string;
  is_active: boolean;
  /** Dedicated offer banner (offers bucket). */
  banner_url: string | null;
  /** Legacy single-offer image alias. */
  image_url: string | null;
  created_at: string;
  /** Single-product join kept for legacy reads. */
  product?: Product | null;
}

export interface BannerSlide {
  id: string;
  title: string;
  subtitle: string | null;
  tag: string | null;
  product_image: string | null;
  cta_link: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Brand {
  id: string;
  name: string;
  logo_url: string | null;
  link_url: string | null;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "cod";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_title: string;
  quantity: number;
  unit_price: number;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  city: string;
  address: string;
  email: string | null;
  ice: string | null;
  total_amount: number;
  shipping_fee: number;
  status: OrderStatus;
  payment_method: PaymentMethod;
  created_at: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  featured_image: string | null;
  images: string[] | null;
  reading_time: string | null;
  category: string | null;
  tags: string[];
  author: string | null;
  published_at: string;
  is_published: boolean;
  created_at: string;
  cover_image?: string | null;
}

export interface SiteSettings {
  key: string;
  value: string | Record<string, unknown>;
}

export interface SiteSettingsMap {
  store_name: string;
  whatsapp: string;
  phone: string;
  email: string;
  address: string;
  announcement_text: string;
  announcement_phone: string;
  announcement_is_active: boolean;
  free_shipping_enabled: boolean;
  free_shipping_threshold: number;
  site_logo_url: string;
  favicon_url: string;
  watermark_url: string;
  hero_image_url: string;
  brand_tagline: string;
  facebook_url: string;
  instagram_url: string;
  linkedin_url: string;
  twitter_url: string;
  youtube_url: string;
  site_description: string;
  site_keywords: string;
  about_title: string;
  about_subtitle: string;
  about_content: string;
  about_image: string;
  about_images: string[];
  about_stats: AboutStat[];
  about_vision: string;
  about_blog_title: string;
  about_blog_text: string;
  brands: SiteBrand[];
}

export interface AboutStat {
  value: string;
  label: string;
}

export interface SiteBrand {
  name: string;
  logo: string;
  link?: string | null;
}
