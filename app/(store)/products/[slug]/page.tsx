import type { Metadata } from "next";
import { Suspense } from "react";
import { absoluteUrl, breadcrumbs, detailPath, pageMetadata, seoImage, seoText } from "@/lib/seo";
import JsonLd from "@/components/store/JsonLd";
import { notFound } from "next/navigation";
import ProductDetailClient from "@/components/store/ProductDetailClient";
import ProductDetailLoading from "@/components/store/ProductDetailLoading";
import { getProductBySlug, getRelatedProducts } from "@/lib/store-data";
import type { Product } from "@/types";

// ISR: product detail + related items are prerendered and revalidated in the
// background every 30s — no client-side Supabase round-trip after first paint.
export const revalidate = 30;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  return pageMetadata({
    path: detailPath("products", product.slug),
    title: product.title,
    description: seoText(product.description)?.slice(0, 160) ?? `${product.title} chez IKEWTECH au Maroc.`,
    image: product.images?.[0],
  });
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const path = detailPath("products", product.slug);
  const url = absoluteUrl(path);
  const images = product.images?.map(seoImage).filter(Boolean) ?? [];
  return (
    <>
      <JsonLd nodes={[
        breadcrumbs([{ name: "Boutique", path: "/products" }, { name: product.title, path }]),
        {
          "@type": "Product",
          "@id": `${url}#product`,
          name: product.title,
          description: seoText(product.description),
          image: images.length ? images : undefined,
          sku: product.sku || undefined,
          offers: {
            "@type": "Offer",
            url,
            price: product.price,
            priceCurrency: "MAD",
            availability: product.is_in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
        },
      ]} />
      <Suspense fallback={<ProductDetailLoading />}>
        <ProductWithRelated product={product} />
      </Suspense>
    </>
  );
}

async function ProductWithRelated({ product }: { product: Product }) {
  const related = await getRelatedProducts(product);
  return <ProductDetailClient product={product} related={related} />;
}
