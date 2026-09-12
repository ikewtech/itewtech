import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailClient from "@/components/store/ProductDetailClient";
import { getProductBySlug, getRelatedProducts } from "@/lib/store-data";

// ISR: product detail + related items are prerendered and revalidated in the
// background every 30s — no client-side Supabase round-trip after first paint.
export const revalidate = 30;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const product = await getProductBySlug(slug);
    if (product) {
      const desc =
        product.description ||
        `${product.title} — disponible chez IKEWTECH à Kénitra. Livraison partout au Maroc.`;
      return {
        title: product.title,
        description: desc,
        openGraph: {
          type: "website",
          title: product.title,
          description: desc,
          images: product.images?.length
            ? product.images.map((img) => ({ url: img }))
            : undefined,
          siteName: "IKEWTECH",
        },
        alternates: {
          canonical: `/products/${product.slug}`,
        },
      };
    }
  } catch {
    // fall back below
  }
  return { title: "Produit" };
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  // Related items are fetched server-side (limited to 8) instead of dragging
  // the whole catalog to the client just to filter a "Produits similaires" tab.
  const related = product.category_id
    ? await getRelatedProducts(product, 8)
    : await getRelatedProducts({ id: product.id, category_id: null }, 8);
  return <ProductDetailClient product={product} related={related} />;
}