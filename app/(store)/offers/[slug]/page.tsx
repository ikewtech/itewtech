import type { Metadata } from "next";
import { breadcrumbs, detailPath, isCurrentOffer, noIndex, pageMetadata, seoText } from "@/lib/seo";
import JsonLd from "@/components/store/JsonLd";
import { notFound } from "next/navigation";
import OfferDetailClient from "@/components/store/OfferDetailClient";
import { getOfferBySlug } from "@/lib/store-data";

// ISR: offer detail pages are prerendered and revalidated in the background
// every 30s — no client-side Supabase round-trip after first paint.
export const revalidate = 30;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getOfferBySlug(slug);
  if (!data?.offer.is_active) notFound();
  const { offer, items, products } = data;
  const title = offer.title || "Offre spéciale";
  const metadata = pageMetadata({
    path: detailPath("offers", offer.slug ?? slug),
    title,
    description: seoText(offer.description)?.slice(0, 160) ?? `${title} chez IKEWTECH au Maroc.`,
    image: offer.banner_url ?? offer.image_url ?? products.find((product) => product.id === items[0]?.product_id)?.images?.[0],
  });
  return isCurrentOffer(offer) ? metadata : { ...metadata, robots: noIndex };
}

export default async function OfferDetailPage({ params }: Props) {
  const { slug } = await params;
  const data = await getOfferBySlug(slug);
  if (!data || !data.offer.is_active) notFound();
  const path = detailPath("offers", data.offer.slug ?? slug);
  return (
    <>
      <JsonLd nodes={[breadcrumbs([
        { name: "Offres", path: "/offers" },
        { name: data.offer.title || "Offre spéciale", path },
      ])]} />
      <OfferDetailClient offer={data.offer} items={data.items} products={data.products} />
    </>
  );
}
